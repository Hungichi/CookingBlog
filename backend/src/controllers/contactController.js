const ContactMessage = require('../models/ContactMessage');

// POST /api/contact  (khong can dang nhap)
exports.createContact = async (req, res, next) => {
  try {
    const { name, email, subject, message } = req.body;

    if (!name || !email || !message) {
      return res
        .status(400)
        .json({ success: false, message: 'Vui lòng nhập đủ tên, email và nội dung' });
    }

    const contact = await ContactMessage.create({ name, email, subject, message });

    res.status(201).json({
      success: true,
      message: 'Đã gửi liên hệ, chúng tôi sẽ phản hồi sớm!',
      data: { id: contact._id },
    });
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({ success: false, message: Object.values(err.errors)[0].message });
    }
    next(err);
  }
};