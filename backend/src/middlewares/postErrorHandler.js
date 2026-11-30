function postErrorHandler(err, req, res, next) {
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
