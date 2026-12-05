const mongoose = require('mongoose');
const Comment = require('../models/Comment');
const Post = require('../models/Post');
const Report = require('../models/Report');
const AdminLog = require('../models/AdminLog');

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// GET /api/admin/comments?filter=reported&page=1&limit=20
// filter=reported: chi lay binh luan dang co bao cao chua xu ly
exports.listComments = async (req, res, next) => {
  try {
    const { filter, page = 1, limit = 20 } = req.query;
    const pageNum = Math.max(parseInt(page) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit) || 20, 1), 100);

    const query = {};
    if (filter === 'reported') {
      const reportedIds = await Report.distinct('targetId', {
        targetType: 'Comment',
        status: 'pending',
      });
      query._id = { $in: reportedIds };
    }

    const [comments, total] = await Promise.all([
      Comment.find(query)
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .populate('author', 'username avatar')
        .populate('post', 'title')
        .lean(),
      Comment.countDocuments(query),
    ]);

    // Gan so bao cao + ly do (chua xu ly) cho tung binh luan
    const reports = await Report.find({
      targetType: 'Comment',
      status: 'pending',
      targetId: { $in: comments.map((c) => c._id) },
    })
      .select('targetId reason')
      .lean();

    const reportMap = {};
    reports.forEach((r) => {
      const key = String(r.targetId);
      if (!reportMap[key]) reportMap[key] = [];
      reportMap[key].push(r.reason);
    });

    const data = comments.map((c) => ({
      ...c,
      reportCount: (reportMap[String(c._id)] || []).length,
      reportReasons: reportMap[String(c._id)] || [],
    }));

    res.json({
      success: true,
      data,
      pagination: { page: pageNum, limit: limitNum, total, pages: Math.ceil(total / limitNum) },
    });
  } catch (err) {
    next(err);
  }
};

// PUT /api/admin/comments/:id/approve
// Binh luan khong vi pham: bo qua (dismiss) cac bao cao dang cho
exports.approveComment = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: 'ID không hợp lệ' });
    }

    const comment = await Comment.findById(id).select('_id');
    if (!comment) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy bình luận' });
    }

    const result = await Report.updateMany(
      { targetType: 'Comment', targetId: comment._id, status: 'pending' },
      { status: 'dismissed', adminNote: 'Admin duyệt: bình luận không vi phạm' }
    );

    await AdminLog.create({
      admin: req.user._id,
      action: 'comment.approve',
      targetType: 'Comment',
      targetId: comment._id,
      details: `Dismissed ${result.modifiedCount} report(s)`,
    });

    res.json({ success: true, message: 'Đã duyệt bình luận', dismissed: result.modifiedCount });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/admin/comments/:id
// Xoa binh luan + cac tra loi cua no (giong commentController.remove), cap nhat commentsCount
exports.deleteComment = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: 'ID không hợp lệ' });
    }

    const comment = await Comment.findById(id);
    if (!comment) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy bình luận' });
    }

    const replyIds = await Comment.find({ parent: comment._id }).distinct('_id');
    const allIds = [comment._id, ...replyIds];

    await Comment.deleteMany({ _id: { $in: allIds } });
    await Post.findByIdAndUpdate(comment.post, { $inc: { commentsCount: -allIds.length } });

    // Bao cao ve cac binh luan nay coi nhu da xu ly
    await Report.updateMany(
      { targetType: 'Comment', targetId: { $in: allIds }, status: 'pending' },
      { status: 'resolved', adminNote: 'Admin đã xóa bình luận' }
    );

    await AdminLog.create({
      admin: req.user._id,
      action: 'comment.delete',
      targetType: 'Comment',
      targetId: comment._id,
      details: comment.content.slice(0, 200),
    });

    res.json({ success: true, message: 'Đã xóa bình luận' });
  } catch (err) {
    next(err);
  }
};