const mongoose = require('mongoose');
const Report = require('../models/Report');
const AdminLog = require('../models/AdminLog');
const Comment = require('../models/Comment');
const Post = require('../models/Post');
const { REPORT_TARGETS, REPORT_STATUSES } = require('../models/Report');

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// POST /api/reports — user reports a Post/Comment/User with a reason (duplicate = 409)
exports.createReport = async (req, res, next) => {
  try {
    const { targetType, targetId, reason } = req.body;

    if (!REPORT_TARGETS.includes(targetType)) {
      return res.status(400).json({ success: false, message: 'Loại nội dung không hợp lệ' });
    }
    if (!isValidId(targetId)) {
      return res.status(400).json({ success: false, message: 'ID nội dung không hợp lệ' });
    }
    if (!reason || !reason.trim()) {
      return res.status(400).json({ success: false, message: 'Vui lòng nhập lý do' });
    }

    const report = await Report.create({
      reporter: req.user._id,
      targetType,
      targetId,
      reason,
    });

    res.status(201).json({ success: true, data: report });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ success: false, message: 'Bạn đã báo cáo nội dung này rồi' });
    }
    if (err.name === 'ValidationError') {
      return res.status(400).json({ success: false, message: Object.values(err.errors)[0].message });
    }
    next(err);
  }
};

// GET /api/reports — admin lists all reports, filterable by status (paginated)
exports.listReports = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (status && REPORT_STATUSES.includes(status)) filter.status = status;

    const pageNum = Math.max(parseInt(page) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit) || 20, 1), 100);

    const [reports, total] = await Promise.all([
      Report.find(filter)
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .populate('reporter', 'username avatar')
        .lean(),
      Report.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: reports,
      pagination: { page: pageNum, limit: limitNum, total, pages: Math.ceil(total / limitNum) },
    });
  } catch (err) {
    next(err);
  }
};

// PUT /api/reports/:id — admin resolves/dismisses a report; if resolved, deletes the reported content
exports.updateReport = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, adminNote } = req.body;

    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: 'ID không hợp lệ' });
    }
    if (!REPORT_STATUSES.includes(status)) {
      return res.status(400).json({ success: false, message: 'Trạng thái không hợp lệ' });
    }

    const update = { status };
    if (typeof adminNote === 'string') update.adminNote = adminNote;

    const report = await Report.findByIdAndUpdate(id, update, { returnDocument: 'after', runValidators: true });
    if (!report) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy báo cáo' });
    }

    let contentRemoved = false;

    if (status === 'resolved') {
      if (report.targetType === 'Comment') {
        const comment = await Comment.findById(report.targetId);
        if (comment) {
          const replyIds = await Comment.find({ parent: comment._id }).distinct('_id');
          const allIds = [comment._id, ...replyIds];
          await Comment.deleteMany({ _id: { $in: allIds } });
          await Post.findByIdAndUpdate(comment.post, { $inc: { commentsCount: -allIds.length } });
          await Report.updateMany(
            { targetType: 'Comment', targetId: { $in: allIds }, status: 'pending', _id: { $ne: report._id } },
            { status: 'resolved', adminNote: 'Admin đã xóa bình luận' }
          );
          contentRemoved = true;
        }
      } else if (report.targetType === 'Post') {
        const post = await Post.findByIdAndDelete(report.targetId);
        if (post) {
          await Comment.deleteMany({ post: post._id });
          await Report.updateMany(
            { targetType: 'Post', targetId: post._id, status: 'pending', _id: { $ne: report._id } },
            { status: 'resolved', adminNote: 'Admin đã xóa bài viết' }
          );
          contentRemoved = true;
        }
      }
    }

    await AdminLog.create({
      admin: req.user._id,
      action: `report.${status}`,
      targetType: 'Report',
      targetId: report._id,
      details: adminNote || '',
    });

    res.json({ success: true, data: report, contentRemoved });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/reports/:id — admin permanently deletes a report record
exports.deleteReport = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: 'ID không hợp lệ' });
    }

    const report = await Report.findByIdAndDelete(id);
    if (!report) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy báo cáo' });
    }

    await AdminLog.create({
      admin: req.user._id,
      action: 'report.delete',
      targetType: 'Report',
      targetId: report._id,
    });

    res.json({ success: true, message: 'Đã xóa báo cáo' });
  } catch (err) {
    next(err);
  }
};