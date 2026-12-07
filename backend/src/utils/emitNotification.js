// ==================== EMIT NOTIFICATION QUA SOCKET.IO ====================
// Ham nay duoc goi tu cac controller (likeController, commentController, userController)
// sau khi tao Notification trong MongoDB, de gui thong bao real-time toi nguoi nhan.
//
// Luong: User A like bai cua User B
//   → likeController tao Notification trong DB
//   → goi emitNotification(req, userB_id, notif)
//   → io.to("user:<userB_id>").emit("new_notification", data)
//   → Frontend cua User B (Navbar.jsx) lang nghe event "new_notification"
//   → Badge thong bao +1 tuc thi, khong can reload trang
//
// Cac event types: post_liked, post_commented, comment_reply, new_follower, new_post
function emitNotification(req, recipientId, notification) {
  // Lay Socket.IO instance da luu trong server.js bang app.set('io', io)
  const io = req.app.get('io');
  if (!io) return;

  // Gui event "new_notification" vao room cua nguoi nhan.
  // Chi nguoi nhan moi nhan duoc, nguoi khac khong thay.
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
