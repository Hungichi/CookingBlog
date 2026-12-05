const Post = require('../models/Post');
const mongoose = require('mongoose');

require('../models/User');
require('../models/Category');

const AUTHOR_FIELDS = 'username avatar bio';
const CATEGORY_FIELDS = 'name imageUrl';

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

function canModify(user, post) {
  return user.role === 'admin' || String(post.author) === String(user._id);
}

function notFoundResponse(res) {
  return res.status(404).json({ success: false, message: 'Không tìm thấy bài viết' });
}

exports.list = async (req, res, next) => {
  try {
    //Thêm bộ lọc author
    const { type, sort, featured, limit = 12, page = 1, search, categoryId, author } = req.query;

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
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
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

exports.getById = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id)
      .populate('author', 'username avatar bio followers')
      .populate('category', 'name');

    if (!post || post.status !== 'published') {
      return res.status(404).json({ success: false, message: 'Bài viết không tồn tại' });
    }

    await Post.findByIdAndUpdate(req.params.id, { $inc: { views: 1 } });

    res.json({ success: true, data: post });
  } catch (err) {
    next(err);
  }
};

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

exports.getPostById = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id)
      .populate('author', AUTHOR_FIELDS)
      .populate('category', CATEGORY_FIELDS);

    if (!post) return notFoundResponse(res);

    res.json({ success: true, data: post });
  } catch (err) {
    next(err);
  }
};

exports.createPost = async (req, res, next) => {
  try {
    const post = await Post.create({ ...pickEditable(req.body), author: req.user._id });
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

    post.set(pickEditable(req.body));
    await post.save();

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
