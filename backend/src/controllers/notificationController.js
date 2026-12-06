const Notification = require('../models/Notification');

// GET /api/notifications — list notifications for current user with unread count (paginated)
exports.list = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 20));
    const skip = (page - 1) * limit;

    const [notifications, total, unreadCount] = await Promise.all([
      Notification.find({ recipient: userId })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('sender', 'username avatar')
        .populate('post', 'title coverImage type')
        .populate('comment', '_id'),
      Notification.countDocuments({ recipient: userId }),
      Notification.countDocuments({ recipient: userId, read: false }),
    ]);

    res.json({
      success: true,
      data: notifications,
      unreadCount,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
};

// PUT /api/notifications/:notificationId/read — mark a single notification as read
exports.markRead = async (req, res, next) => {
  try {
    const { notificationId } = req.params;
    const notification = await Notification.findOne({
      _id: notificationId,
      recipient: req.user._id,
    });

    if (!notification) {
      return res.status(404).json({ success: false, message: 'Thông báo không tồn tại' });
    }

    notification.read = true;
    await notification.save();

    res.json({ success: true, data: notification });
  } catch (err) {
    next(err);
  }
};

// PUT /api/notifications/read-all — mark all notifications as read
exports.markAllRead = async (req, res, next) => {
  try {
    await Notification.updateMany(
      { recipient: req.user._id, read: false },
      { $set: { read: true } }
    );

    res.json({ success: true, message: 'Đã đọc tất cả thông báo' });
  } catch (err) {
    next(err);
  }
};

// GET /api/notifications/unread-count — get number of unread notifications
exports.unreadCount = async (req, res, next) => {
  try {
    const count = await Notification.countDocuments({
      recipient: req.user._id,
      read: false,
    });

    res.json({ success: true, count });
  } catch (err) {
    next(err);
  }
};
