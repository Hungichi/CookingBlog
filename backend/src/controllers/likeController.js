const Like = require('../models/Like');
const Post = require('../models/Post');
const Notification = require('../models/Notification');
const emitNotification = require('../utils/emitNotification');

// POST /api/posts/:postId/like — toggle like on a post, creates notification for author
exports.toggle = async (req, res, next) => {
  try {
    const { postId } = req.params;
    const userId = req.user._id;

    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({ success: false, message: 'Bài viết không tồn tại' });
    }

    const existing = await Like.findOne({ user: userId, post: postId });

    if (existing) {
      await existing.deleteOne();
      await Post.findByIdAndUpdate(postId, { $inc: { likesCount: -1 } });
      return res.json({ success: true, liked: false, likesCount: post.likesCount - 1 });
    }

    await Like.create({ user: userId, post: postId });
    await Post.findByIdAndUpdate(postId, { $inc: { likesCount: 1 } });

    if (post.author.toString() !== userId.toString()) {
      const notif = await Notification.create({
        recipient: post.author,
        sender: userId,
        type: 'post_liked',
        post: postId,
      });
      emitNotification(req, post.author, notif);
    }

    res.json({ success: true, liked: true, likesCount: post.likesCount + 1 });
  } catch (err) {
    next(err);
  }
};

// GET /api/posts/:postId/like — check if current user liked this post
exports.status = async (req, res, next) => {
  try {
    const { postId } = req.params;
    const userId = req.user._id;

    const existing = await Like.findOne({ user: userId, post: postId });
    res.json({ success: true, liked: !!existing });
  } catch (err) {
    next(err);
  }
};
