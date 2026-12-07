// Emit a real-time notification event via Socket.IO
function emitNotification(req, recipientId, notification) {
  const io = req.app.get('io');
  if (!io) return;
  io.to(`user:${recipientId}`).emit('new_notification', {
    _id: notification._id,
    type: notification.type,
    sender: {
      _id: req.user._id,
      username: req.user.username,
      avatar: req.user.avatar,
    },
    post: notification.post || null,
    comment: notification.comment || null,
    read: false,
    createdAt: notification.createdAt,
  });
}

module.exports = emitNotification;
