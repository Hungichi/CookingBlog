const Category = require('../models/Category');
const Post = require('../models/Post');

exports.list = async (req, res, next) => {
  try {
    const [categories, counts] = await Promise.all([
      Category.find().sort({ name: 1 }).lean(),
      Post.aggregate([
        { $match: { status: 'published' } },
        { $group: { _id: '$category', count: { $sum: 1 } } },
      ]),
    ]);

    const countMap = {};
    for (const c of counts) {
      countMap[c._id.toString()] = c.count;
    }

    const data = categories.map((cat) => ({
      ...cat,
      count: countMap[cat._id.toString()] || 0,
    }));

    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
};
