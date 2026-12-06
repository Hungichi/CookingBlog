const cloudinary = require('../config/cloudinary');

exports.uploadImages = async (req, res, next) => {
  try {
    const files = req.files || [];

    if (files.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No images selected (send files via "images" field)',
      });
    }

    const uploads = files.map(
      (file) =>
        new Promise((resolve, reject) => {
          const stream = cloudinary.uploader.upload_stream(
            {
              folder: 'cooking-blog/posts',
              resource_type: 'image',
              upload_preset: 'ahsjhaad',
            },
            (err, result) => (err ? reject(err) : resolve(result))
          );
          stream.end(file.buffer);
        })
    );

    const results = await Promise.all(uploads);

    const data = results.map((r) => ({
      url: r.secure_url,
      publicId: r.public_id,
      width: r.width,
      height: r.height,
    }));

    return res.status(201).json({ success: true, data });
  } catch (err) {
    console.error('Image upload error:', err.message, err.http_code || '');
    return res.status(err.http_code || 500).json({
      success: false,
      message: err.message || 'Image upload failed',
    });
  }
};
