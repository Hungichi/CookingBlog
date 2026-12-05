const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');

const POST_UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads', 'posts');
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const MAX_FILES = 10;

const ALLOWED_TYPES = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

fs.mkdirSync(POST_UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, POST_UPLOAD_DIR),
  filename: (req, file, cb) => {
    const name = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}`;
    cb(null, name + ALLOWED_TYPES[file.mimetype]);
  },
});

function fileFilter(req, file, cb) {
  if (!ALLOWED_TYPES[file.mimetype]) {
    const err = new Error('Chỉ chấp nhận ảnh JPG, PNG, WEBP hoặc GIF');
    err.statusCode = 400;
    return cb(err);
  }
  return cb(null, true);
}

const uploadPostImages = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_FILE_SIZE, files: MAX_FILES },
}).array('images', MAX_FILES);

module.exports = { uploadPostImages, POST_UPLOAD_DIR, MAX_FILE_SIZE, MAX_FILES };
