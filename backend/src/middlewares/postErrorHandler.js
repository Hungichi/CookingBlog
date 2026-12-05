const multer = require('multer');
const { MAX_FILE_SIZE, MAX_FILES } = require('./uploadMiddleware');

const MULTER_MESSAGES = {
  LIMIT_FILE_SIZE: `Mỗi ảnh tối đa ${MAX_FILE_SIZE / 1024 / 1024}MB`,
  LIMIT_FILE_COUNT: `Tối đa ${MAX_FILES} ảnh mỗi lần tải lên`,
  LIMIT_UNEXPECTED_FILE: `Ảnh phải gửi qua trường "images" và tối đa ${MAX_FILES} ảnh`,
};

function postErrorHandler(err, req, res, next) {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({
      success: false,
      message: MULTER_MESSAGES[err.code] || 'Tải ảnh lên thất bại',
    });
  }

  if (err.statusCode >= 400 && err.statusCode < 500) {
    return res.status(err.statusCode).json({ success: false, message: err.message });
  }

  if (err.name === 'ValidationError') {
    const errors = {};
    Object.values(err.errors).forEach((e) => {
      errors[e.path] = e.message;
    });
    return res.status(400).json({ success: false, message: 'Dữ liệu không hợp lệ', errors });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: `Giá trị không hợp lệ cho trường "${err.path}"`,
    });
  }

  return next(err);
}

module.exports = postErrorHandler;
