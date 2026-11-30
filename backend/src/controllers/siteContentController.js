const SiteContent = require('../models/SiteContent');

// GET /api/about  -> { mission: ..., values: ..., stats: ... }
exports.getAbout = async (req, res, next) => {
  try {
    const items = await SiteContent.find({ page: 'about' }).lean();

    const data = {};
    items.forEach((item) => {
      data[item.section] = item.content;
    });

    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
};