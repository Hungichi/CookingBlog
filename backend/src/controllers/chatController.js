const mongoose = require('mongoose');
const Message = require('../models/Message');
const User = require('../models/User');

// GET /api/chat/conversations — list users the current user has chatted with + last message
exports.getConversations = async (req, res, next) => {
  try {
    const userId = req.user._id;

    const conversations = await Message.aggregate([
      { $match: { $or: [{ sender: userId }, { recipient: userId }] } },
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id: {
            $cond: [{ $eq: ['$sender', userId] }, '$recipient', '$sender'],
          },
          lastMessage: { $first: '$$ROOT' },
          unreadCount: {
            $sum: {
              $cond: [
                { $and: [{ $eq: ['$recipient', userId] }, { $eq: ['$read', false] }] },
                1,
                0,
              ],
            },
          },
        },
      },
      { $sort: { 'lastMessage.createdAt': -1 } },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'user',
        },
      },
      { $unwind: '$user' },
      {
        $project: {
          _id: 0,
          userId: '$_id',
          username: '$user.username',
          firstName: '$user.firstName',
          lastName: '$user.lastName',
          avatar: '$user.avatar',
          lastMessage: {
            content: '$lastMessage.content',
            createdAt: '$lastMessage.createdAt',
            sender: '$lastMessage.sender',
          },
          unreadCount: 1,
        },
      },
    ]);

    res.json({ success: true, data: conversations });
  } catch (err) {
    next(err);
  }
};

// GET /api/chat/contacts — list users the current user follows (available to chat)
exports.getContacts = async (req, res, next) => {
  try {
    const me = await User.findById(req.user._id)
      .populate('following', 'username firstName lastName avatar')
      .lean();

    const contacts = (me?.following || []).map((u) => ({
      userId: u._id,
      username: u.username,
      firstName: u.firstName,
      lastName: u.lastName,
      avatar: u.avatar,
    }));

    res.json({ success: true, data: contacts });
  } catch (err) {
    next(err);
  }
};

// GET /api/chat/:userId — get messages between current user and another user
exports.getMessages = async (req, res, next) => {
  try {
    const { userId } = req.params;
    if (!mongoose.isValidObjectId(userId)) {
      return res.status(400).json({ success: false, message: 'ID không hợp lệ' });
    }

    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 30));
    const skip = (page - 1) * limit;

    const filter = {
      $or: [
        { sender: req.user._id, recipient: userId },
        { sender: userId, recipient: req.user._id },
      ],
    };

    const [messages, total] = await Promise.all([
      Message.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Message.countDocuments(filter),
    ]);

    // Mark received messages as read
    await Message.updateMany(
      { sender: userId, recipient: req.user._id, read: false },
      { $set: { read: true } }
    );

    res.json({
      success: true,
      data: messages.reverse(),
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/chat/:userId — send a message
exports.sendMessage = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { content } = req.body;

    if (!mongoose.isValidObjectId(userId)) {
      return res.status(400).json({ success: false, message: 'ID không hợp lệ' });
    }
    if (!content || !content.trim()) {
      return res.status(400).json({ success: false, message: 'Nội dung không được trống' });
    }
    if (userId === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: 'Không thể nhắn cho chính mình' });
    }

    const target = await User.findById(userId).select('_id');
    if (!target) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy người dùng' });
    }

    // Luu tin nhan vao MongoDB
    const message = await Message.create({
      sender: req.user._id,
      recipient: userId,
      content: content.trim(),
    });

    // ==================== EMIT TIN NHAN QUA SOCKET.IO ====================
    // Sau khi luu tin nhan vao DB, gui event "new_message" real-time toi nguoi nhan.
    // Luong: User A gui tin → luu DB → io.to("user:<B>").emit("new_message", data)
    //   → Frontend User B (ChatWidget.jsx) lang nghe event "new_message"
    //   → Neu dang mo chat voi A: hien tin nhan ngay + mark read
    //   → Neu khong mo chat: badge +1, cap nhat conversation list
    // senderInfo chua username + avatar de frontend hien thi ma khong can goi API them.
    const io = req.app.get('io');
    if (io) {
      const populatedMsg = {
        _id: message._id,
        sender: req.user._id,
        recipient: message.recipient,
        content: message.content,
        read: message.read,
        createdAt: message.createdAt,
        senderInfo: {
          username: req.user.username,
          avatar: req.user.avatar,
        },
      };
      io.to(`user:${userId}`).emit('new_message', populatedMsg);
    }

    res.status(201).json({ success: true, data: message });
  } catch (err) {
    next(err);
  }
};

// PUT /api/chat/:userId/read — mark all messages from a user as read
exports.markRead = async (req, res, next) => {
  try {
    const { userId } = req.params;
    if (!mongoose.isValidObjectId(userId)) {
      return res.status(400).json({ success: false, message: 'ID không hợp lệ' });
    }

    await Message.updateMany(
      { sender: userId, recipient: req.user._id, read: false },
      { $set: { read: true } }
    );

    res.json({ success: true, message: 'Đã đánh dấu đã đọc' });
  } catch (err) {
    next(err);
  }
};

// GET /api/chat/unread-count — total unread message count
exports.unreadCount = async (req, res, next) => {
  try {
    const count = await Message.countDocuments({
      recipient: req.user._id,
      read: false,
    });
    res.json({ success: true, count });
  } catch (err) {
    next(err);
  }
};
