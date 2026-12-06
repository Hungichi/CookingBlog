const mongoose = require('mongoose');
const User = require('../models/User');
const Post = require('../models/Post');
const Report = require('../models/Report');
const AdminLog = require('../models/AdminLog');
const { POST_STATUSES, POST_TYPES } = require('../models/Post');

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

const percentChange = (now, before) => {
  if (before === 0) return now > 0 ? 100 : 0;
  return Math.round(((now - before) / before) * 1000) / 10;
};

// ================= DASHBOARD =================

// GET /api/admin/dashboard
exports.getDashboard = async (req, res, next) => {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const beforeThisMonth = { createdAt: { $lt: startOfMonth } };

    const [
      totalUsers, usersBefore,
      totalPosts, postsBefore,
      published, publishedBefore,
      pendingReports, pendingBefore,
      latestUsers, latestPosts, latestReports,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments(beforeThisMonth),
      Post.countDocuments(),
      Post.countDocuments(beforeThisMonth),
      Post.countDocuments({ status: 'published' }),
      Post.countDocuments({ status: 'published', ...beforeThisMonth }),
      Report.countDocuments({ status: 'pending' }),
      Report.countDocuments({ status: 'pending', ...beforeThisMonth }),
      User.find().sort({ createdAt: -1 }).limit(5).select('username email avatar createdAt').lean(),
      Post.find().sort({ createdAt: -1 }).limit(5).select('title type status author createdAt')
        .populate('author', 'username avatar').lean(),
      Report.find().sort({ createdAt: -1 }).limit(5).select('targetType reason reporter createdAt')
        .populate('reporter', 'username avatar').lean(),
    ]);

    const activities = [
      ...latestUsers.map((u) => ({
        id: `user-${u._id}`,
        actor: u.username,
        avatar: u.avatar || null,
        action: 'registered a new account',
        target: '',
        createdAt: u.createdAt,
      })),
      ...latestPosts.map((p) => ({
        id: `post-${p._id}`,
        actor: p.author?.username || 'Unknown',
        avatar: p.author?.avatar || null,
        action: p.status === 'published' ? `published a new ${p.type}` : `created a ${p.status} ${p.type}`,
        target: p.title,
        createdAt: p.createdAt,
      })),
      ...latestReports.map((r) => ({
        id: `report-${r._id}`,
        actor: r.reporter?.username || 'Unknown',
        avatar: r.reporter?.avatar || null,
        action: `reported a ${r.targetType.toLowerCase()}:`,
        target: r.reason,
        createdAt: r.createdAt,
      })),
    ]
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 5);

    res.json({
      success: true,
      data: {
        stats: {
          totalUsers: { value: totalUsers, change: percentChange(totalUsers, usersBefore) },
          totalPosts: { value: totalPosts, change: percentChange(totalPosts, postsBefore) },
          published: { value: published, change: percentChange(published, publishedBefore) },
          pendingReports: { value: pendingReports, change: percentChange(pendingReports, pendingBefore) },
        },
        activities,
      },
    });
  } catch (err) {
    next(err);
  }
};

// ================= POSTS =================

exports.listPosts = async (req, res, next) => {
  try {
    const { status, type, category, search, page = 1, limit = 20 } = req.query;

    const filter = {};
    if (status && POST_STATUSES.includes(status)) filter.status = status;
    if (type && POST_TYPES.includes(type)) filter.type = type;
    if (category && isValidId(category)) filter.category = category;
    if (search) filter.title = { $regex: search.trim(), $options: 'i' };

    const pageNum = Math.max(parseInt(page) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit) || 20, 1), 100);

    const [posts, total] = await Promise.all([
      Post.find(filter)
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .select('title type status featured author category createdAt')
        .populate('author', 'username')
        .populate('category', 'name')
        .lean(),
      Post.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: posts,
      pagination: { page: pageNum, limit: limitNum, total, pages: Math.ceil(total / limitNum) },
    });
  } catch (err) {
    next(err);
  }
};

exports.updatePost = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, featured } = req.body;

    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: 'ID không hợp lệ' });
    }

    const update = {};
    if (status !== undefined) {
      if (!POST_STATUSES.includes(status)) {
        return res.status(400).json({ success: false, message: 'Trạng thái không hợp lệ' });
      }
      update.status = status;
    }
    if (featured !== undefined) update.featured = Boolean(featured);

    if (Object.keys(update).length === 0) {
      return res.status(400).json({ success: false, message: 'Không có gì để cập nhật' });
    }

    const post = await Post.findByIdAndUpdate(id, update, { returnDocument: 'after' })
      .select('title type status featured author category createdAt')
      .populate('author', 'username')
      .populate('category', 'name');
    if (!post) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy bài viết' });
    }

    await AdminLog.create({
      admin: req.user._id,
      action: 'post.update',
      targetType: 'Post',
      targetId: post._id,
      details: JSON.stringify(update),
    });

    res.json({ success: true, data: post });
  } catch (err) {
    next(err);
  }
};

exports.deletePost = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: 'ID không hợp lệ' });
    }

    const post = await Post.findByIdAndDelete(id);
    if (!post) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy bài viết' });
    }

    await AdminLog.create({
      admin: req.user._id,
      action: 'post.delete',
      targetType: 'Post',
      targetId: post._id,
      details: post.title,
    });

    res.json({ success: true, message: 'Đã xóa bài viết' });
  } catch (err) {
    next(err);
  }
};


// ================= USERS =================
// Can model User co `role` ('user' | 'admin') va `status` ('active' | 'suspended')

const USER_ROLES = ['user', 'admin'];
const USER_STATUSES = ['active', 'suspended'];
const ORIGINAL_ADMIN_EMAIL = 'admin@thedailyplate.com';

// Tranh ky tu dac biet trong o tim kiem lam hong regex
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// GET /api/admin/users?search=kim&status=active&page=1&limit=20
exports.listUsers = async (req, res, next) => {
  try {
    const { search, status, role, page = 1, limit = 20 } = req.query;

    const filter = {};
    if (status && USER_STATUSES.includes(status)) filter.status = status;
    if (role && USER_ROLES.includes(role)) filter.role = role;
    if (search && search.trim()) {
      const kw = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [{ username: kw }, { email: kw }];
    }

    const pageNum = Math.max(parseInt(page) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit) || 20, 1), 100);

    const [users, total] = await Promise.all([
      User.find(filter)
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .select('username email avatar role status createdAt')
        .lean(),
      User.countDocuments(filter),
    ]);

    // Dem so bai viet cua tung user trong trang nay
    const counts = await Post.aggregate([
      { $match: { author: { $in: users.map((u) => u._id) } } },
      { $group: { _id: '$author', count: { $sum: 1 } } },
    ]);
    const countMap = Object.fromEntries(counts.map((c) => [String(c._id), c.count]));

    const data = users.map((u) => ({
      ...u,
      role: u.role || 'user',
      status: u.status || 'active',
      postsCount: countMap[String(u._id)] || 0,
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

// PUT /api/admin/users/:id   body: { status: 'active' | 'suspended', role: 'user' | 'admin' }
exports.updateUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, role } = req.body;

    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: 'ID không hợp lệ' });
    }
    if (String(req.user._id) === id) {
      return res.status(400).json({ success: false, message: 'Không thể tự khóa hoặc đổi quyền chính mình' });
    }

    const targetUser = await User.findById(id).select('email role').lean();
    if (!targetUser) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy người dùng' });
    }
    if (targetUser.email === ORIGINAL_ADMIN_EMAIL) {
      return res.status(403).json({ success: false, message: 'Không thể thay đổi tài khoản admin gốc' });
    }

    const update = {};
    if (status !== undefined) {
      if (!USER_STATUSES.includes(status)) {
        return res.status(400).json({ success: false, message: 'Trạng thái không hợp lệ' });
      }
      update.status = status;
    }
    if (role !== undefined) {
      if (!USER_ROLES.includes(role)) {
        return res.status(400).json({ success: false, message: 'Vai trò không hợp lệ' });
      }
      update.role = role;
    }
    if (Object.keys(update).length === 0) {
      return res.status(400).json({ success: false, message: 'Không có gì để cập nhật' });
    }

    const user = await User.findByIdAndUpdate(id, update, { returnDocument: 'after', runValidators: true })
      .select('username email avatar role status createdAt');
    if (!user) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy người dùng' });
    }

    await AdminLog.create({
      admin: req.user._id,
      action: 'user.update',
      targetType: 'User',
      targetId: user._id,
      details: JSON.stringify(update),
    });

    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/admin/users/:id
exports.deleteUser = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: 'ID không hợp lệ' });
    }
    if (String(req.user._id) === id) {
      return res.status(400).json({ success: false, message: 'Không thể tự xóa chính mình' });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy người dùng' });
    }
    if (user.email === ORIGINAL_ADMIN_EMAIL) {
      return res.status(403).json({ success: false, message: 'Không thể xóa tài khoản admin gốc' });
    }

    // Giong cach xoa tai khoan cua Viet: don id khoi followers/following cua nguoi khac
    await User.updateMany(
      { $or: [{ followers: user._id }, { following: user._id }] },
      { $pull: { followers: user._id, following: user._id } }
    );
    await User.deleteOne({ _id: user._id });

    await AdminLog.create({
      admin: req.user._id,
      action: 'user.delete',
      targetType: 'User',
      targetId: user._id,
      details: user.email,
    });

    res.json({ success: true, message: 'Đã xóa người dùng' });
  } catch (err) {
    next(err);
  }
};