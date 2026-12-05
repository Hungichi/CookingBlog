const jwt = require('jsonwebtoken');
const User = require('../models/User');

const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'Bạn chưa đăng nhập' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });

    const user = await User.findById(decoded.id).select('+tokenVersion');
    if (!user || user.tokenVersion !== decoded.tv) {
      return res.status(401).json({ success: false, message: 'Phiên đăng nhập không còn hiệu lực' });
    }

    if (user.status === 'suspended') {
      return res.status(403).json({ success: false, message: 'Tài khoản đã bị khóa' });
    }

    req.user = user; 
    return next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: 'Phiên đăng nhập đã hết hạn' });
    }
    if (err.name === 'JsonWebTokenError') {
      return res.status(401).json({ success: false, message: 'Token không hợp lệ' });
    }
    return next(err);
  }
};

const onlySelf = (req, res, next) => {
  if (req.user._id.toString() !== req.params.id) {
    return res.status(403).json({ success: false, message: 'Bạn không có quyền thực hiện thao tác này' });
  }
  return next();
};

const optionalAuth = async (req, res, next) => {
  try {
    const h = req.headers.authorization;
    if (h && h.startsWith('Bearer ')) {
      const decoded = jwt.verify(h.split(' ')[1], process.env.JWT_SECRET, { algorithms: ['HS256'] });
      const user = await User.findById(decoded.id).select('+tokenVersion');
      if (user && user.tokenVersion === decoded.tv && user.status !== 'suspended') req.user = user;
    }
  } catch {
    // token sai hoặc hết hạn: coi như khách
  }
  return next();
};

module.exports = { protect, onlySelf, optionalAuth };
