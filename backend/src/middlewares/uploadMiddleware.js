const multer = require('multer');

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const MAX_FILES = 10;

const ALLOWED_TYPES = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

const storage = multer.memoryStorage();

function fileFilter(req, file, cb) {
  if (!ALLOWED_TYPES[file.mimetype]) {
    const err = new Error('Only JPG, PNG, WEBP, or GIF images are accepted');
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

module.exports = { uploadPostImages, MAX_FILE_SIZE, MAX_FILES };
