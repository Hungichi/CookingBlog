const POST_IMAGE_URL = '/api/posts/images';

exports.uploadImages = (req, res) => {
  const files = req.files || [];

  if (files.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'Chưa chọn ảnh nào (gửi file qua trường "images")',
    });
  }

  const data = files.map((file) => ({
    url: `${POST_IMAGE_URL}/${file.filename}`,
    filename: file.filename,
    size: file.size,
    mimetype: file.mimetype,
  }));

  return res.status(201).json({ success: true, data });
};
