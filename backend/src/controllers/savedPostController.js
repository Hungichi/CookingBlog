const SavedPost = require('../models/SavedPost');
const Post = require('../models/Post');

// POST /api/posts/:postId/save — toggle bookmark on a post
exports.toggle = async (req, res, next) => {
  try {
    const { postId } = req.params;
    const userId = req.user._id;

    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({ success: false, message: 'Bài viết không tồn tại' });
    }

    const existing = await SavedPost.findOne({ user: userId, post: postId });

    if (existing) {
      await existing.deleteOne();
      return res.json({ success: true, saved: false });
    }

    await SavedPost.create({ user: userId, post: postId });
    res.json({ success: true, saved: true });
  } catch (err) {
    next(err);
  }
};

// GET /api/posts/:postId/save — check if current user saved this post
exports.status = async (req, res, next) => {
  try {
    const { postId } = req.params;
    const userId = req.user._id;

    const existing = await SavedPost.findOne({ user: userId, post: postId });
    res.json({ success: true, saved: !!existing });
  } catch (err) {
    next(err);
  }
};

// GET /api/posts/saved — list all bookmarked posts for current user (paginated)
exports.list = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 20));
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      SavedPost.find({ user: userId })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate({
          path: 'post',
          populate: { path: 'author', select: 'username avatar' },
        }),
      SavedPost.countDocuments({ user: userId }),
    ]);

    const data = items
      .filter((item) => item.post)
      .map((item) => item.post);

    res.json({
      success: true,
      data,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
};
