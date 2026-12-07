const Comment = require('../models/Comment');
const Post = require('../models/Post');
const Notification = require('../models/Notification');
const emitNotification = require('../utils/emitNotification');

// POST /api/posts/:postId/comments — create comment or reply, notifies post author or parent comment author
exports.create = async (req, res, next) => {
  try {
    const { postId } = req.params;
    const { content, parentId } = req.body;

    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({ success: false, message: 'Bài viết không tồn tại' });
    }

    if (parentId) {
      const parent = await Comment.findOne({ _id: parentId, post: postId });
      if (!parent) {
        return res.status(404).json({ success: false, message: 'Bình luận gốc không tồn tại' });
      }
    }

    const comment = await Comment.create({
      post: postId,
      author: req.user._id,
      content,
      parent: parentId || null,
    });

    await Post.findByIdAndUpdate(postId, { $inc: { commentsCount: 1 } });

    const populated = await comment.populate('author', 'username avatar');

    if (parentId) {
      const parentComment = await Comment.findById(parentId);
      if (parentComment && parentComment.author.toString() !== req.user._id.toString()) {
        const notif = await Notification.create({
          recipient: parentComment.author,
          sender: req.user._id,
          type: 'comment_reply',
          post: postId,
          comment: comment._id,
        });
        emitNotification(req, parentComment.author, notif);
      }
    } else if (post.author.toString() !== req.user._id.toString()) {
      const notif = await Notification.create({
        recipient: post.author,
        sender: req.user._id,
        type: 'post_commented',
        post: postId,
        comment: comment._id,
      });
      emitNotification(req, post.author, notif);
    }

    res.status(201).json({ success: true, data: populated });
  } catch (err) {
    next(err);
  }
};

// GET /api/posts/:postId/comments — list top-level comments with their replies (paginated)
exports.list = async (req, res, next) => {
  try {
    const { postId } = req.params;
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 20));
    const skip = (page - 1) * limit;

    const filter = { post: postId, parent: null };
    const [comments, total] = await Promise.all([
      Comment.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('author', 'username avatar'),
      Comment.countDocuments(filter),
    ]);

    const commentIds = comments.map((c) => c._id);
    const replies = await Comment.find({ parent: { $in: commentIds } })
      .sort({ createdAt: 1 })
      .populate('author', 'username avatar');

    const replyMap = {};
    replies.forEach((r) => {
      const key = r.parent.toString();
      if (!replyMap[key]) replyMap[key] = [];
      replyMap[key].push(r);
    });

    const data = comments.map((c) => ({
      ...c.toObject(),
      replies: replyMap[c._id.toString()] || [],
    }));

    res.json({
      success: true,
      data,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
};

// PUT /api/posts/comments/:commentId — edit comment content (owner only)
exports.update = async (req, res, next) => {
  try {
    const { commentId } = req.params;
    const { content } = req.body;

    const comment = await Comment.findById(commentId);
    if (!comment) {
      return res.status(404).json({ success: false, message: 'Bình luận không tồn tại' });
    }

    if (comment.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Bạn không có quyền sửa bình luận này' });
    }

    comment.content = content;
    await comment.save();

    const populated = await comment.populate('author', 'username avatar');
    res.json({ success: true, data: populated });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/posts/comments/:commentId — delete comment + its replies, updates commentsCount
exports.remove = async (req, res, next) => {
  try {
    const { commentId } = req.params;

    const comment = await Comment.findById(commentId);
    if (!comment) {
      return res.status(404).json({ success: false, message: 'Bình luận không tồn tại' });
    }

    if (comment.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Bạn không có quyền xoá bình luận này' });
    }

    const replyCount = await Comment.countDocuments({ parent: commentId });
    await Comment.deleteMany({ parent: commentId });
    await comment.deleteOne();

    await Post.findByIdAndUpdate(comment.post, {
      $inc: { commentsCount: -(1 + replyCount) },
    });

    res.json({ success: true, message: 'Đã xoá bình luận' });
  } catch (err) {
    next(err);
  }
};
