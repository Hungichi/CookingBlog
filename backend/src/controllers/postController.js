const Post = require('../models/Post');
const User = require('../models/User');
const Notification = require('../models/Notification');
const mongoose = require('mongoose');

require('../models/Category');

const PROTECTED_FIELDS = [
  '_id',
  'author',
  'featured',
  'views',
  'likesCount',
  'commentsCount',
  'ratingAvg',
  'ratingCount',
  'createdAt',
  'updatedAt',
];

function pickEditable(body = {}) {
  const data = { ...body };
  PROTECTED_FIELDS.forEach((field) => delete data[field]);
  return data;
}

// Authors can only move their posts between draft and published.
const AUTHOR_STATUSES = ['draft', 'published'];

function isAdmin(user) {
  return user?.role === 'admin';
}

function isOwner(user, post) {
  const authorId = post.author?._id || post.author;
  return Boolean(user) && String(authorId) === String(user._id);
}

function canModify(user, post) {
  return isAdmin(user) || isOwner(user, post);
}

// Returns an error message when a non-admin tries to set a status they are not allowed to.
function checkStatusChange(user, nextStatus, currentStatus) {
  if (nextStatus === undefined || isAdmin(user) || nextStatus === currentStatus) return null;
  if (currentStatus === 'hidden') return 'Bài viết đã bị quản trị viên ẩn, bạn không thể đổi trạng thái';
  if (!AUTHOR_STATUSES.includes(nextStatus)) return 'Trạng thái bài viết không hợp lệ';
  return null;
}

function badRequest(res, message) {
  return res.status(400).json({ success: false, message });
}

function notFoundResponse(res) {
  return res.status(404).json({ success: false, message: 'Không tìm thấy bài viết' });
}

// GET /api/posts — list published posts with filters (type, search, category, difficulty, tag, author)
exports.list = async (req, res, next) => {
  try {
    //Thêm bộ lọc author
    const { type, sort, featured, limit = 12, page = 1, search, categoryId, author, difficulty, maxTime, tag } = req.query;

    const filter = { status: 'published' };
    if (type) filter.type = type;

    //Kiem tra bộ lọc author
    if (author) {
      if (!mongoose.isValidObjectId(author)) {
        return res.status(400).json({ success: false, message: 'ID tác giả không hợp lệ' });
      }
      filter.author = author;
    }

    if (featured === 'true') filter.featured = true;
    if (categoryId) filter.category = categoryId;
    if (difficulty && ['easy', 'medium', 'hard'].includes(difficulty)) filter.difficulty = difficulty;
    if (tag) filter.tags = tag.toLowerCase();
    if (maxTime) {
      const max = parseInt(maxTime);
      if (max > 0) {
        filter.$expr = { $lte: [{ $add: [{ $ifNull: ['$prepTime', 0] }, { $ifNull: ['$cookTime', 0] }] }, max] };
      }
    }
    if (search) {
      const matchingAuthors = await User.find(
        { username: { $regex: search, $options: 'i' } },
        '_id'
      ).lean();
      const authorIds = matchingAuthors.map((u) => u._id);

      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        ...(authorIds.length > 0 ? [{ author: { $in: authorIds } }] : []),
      ];
    }

    let sortOption = { createdAt: -1 };
    if (sort === 'popular') sortOption = { likesCount: -1, createdAt: -1 };
    if (sort === 'rating') sortOption = { ratingAvg: -1, createdAt: -1 };

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [posts, total] = await Promise.all([
      Post.find(filter)
        .sort(sortOption)
        .skip(skip)
        .limit(parseInt(limit))
        .populate('author', 'username avatar')
        .lean(),
      Post.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: posts,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/posts/:id — get single post, increments view count, hides drafts from non-owners
exports.getById = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id)
      .populate('author', 'username avatar bio followers')
      .populate('category', 'name');

    // Drafts and hidden posts are only visible to their author and admins.
    if (!post || (post.status !== 'published' && !canModify(req.user, post))) {
      return res.status(404).json({ success: false, message: 'Bài viết không tồn tại' });
    }

    if (post.status === 'published' && !isOwner(req.user, post)) {
      await Post.findByIdAndUpdate(req.params.id, { $inc: { views: 1 } });
    }

    res.json({ success: true, data: post });
  } catch (err) {
    next(err);
  }
};

// GET /api/posts/featured — get up to 4 featured posts for homepage hero section
exports.featured = async (req, res, next) => {
  try {
    const posts = await Post.find({ status: 'published', featured: true })
      .sort({ createdAt: -1 })
      .limit(4)
      .populate('author', 'username avatar')
      .lean();

    res.json({ success: true, data: posts });
  } catch (err) {
    next(err);
  }
};

async function notifyFollowers(authorId, post) {
  const author = await User.findById(authorId).select('followers').lean();
  if (!author?.followers?.length) return;
  const docs = author.followers.map((fid) => ({
    recipient: fid,
    sender: authorId,
    type: 'new_post',
    post: post._id,
  }));
  await Notification.insertMany(docs);
}

exports.createPost = async (req, res, next) => {
  try {
    const data = pickEditable(req.body);
    const statusError = checkStatusChange(req.user, data.status, undefined);
    if (statusError) return badRequest(res, statusError);

    const post = await Post.create({ ...data, author: req.user._id });

    if (post.status === 'published') {
      notifyFollowers(req.user._id, post).catch(() => {});
    }

    res.status(201).json({ success: true, data: post });
  } catch (err) {
    next(err);
  }
};

exports.updatePost = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return notFoundResponse(res);

    if (!canModify(req.user, post)) {
      return res.status(403).json({ success: false, message: 'Bạn không có quyền sửa bài viết này' });
    }

    const data = pickEditable(req.body);
    if (data.type !== undefined && data.type !== post.type) {
      return badRequest(res, 'Không thể đổi loại bài viết sau khi đã tạo');
    }
    const statusError = checkStatusChange(req.user, data.status, post.status);
    if (statusError) return badRequest(res, statusError);

    const wasDraft = post.status !== 'published';
    post.set(data);
    await post.save();

    if (wasDraft && post.status === 'published') {
      notifyFollowers(req.user._id, post).catch(() => {});
    }

    res.json({ success: true, data: post });
  } catch (err) {
    next(err);
  }
};

exports.deletePost = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return notFoundResponse(res);

    if (!canModify(req.user, post)) {
      return res.status(403).json({ success: false, message: 'Bạn không có quyền xoá bài viết này' });
    }

    await post.deleteOne();
    res.json({ success: true, message: 'Đã xoá bài viết', data: { _id: post._id } });
  } catch (err) {
    next(err);
  }
};
