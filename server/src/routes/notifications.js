const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const Notification = require("../models/Notification");

// Everyone sees only their own notifications
router.use(protect);

// GET /api/notifications
router.get("/", async (req, res) => {
  try {
    const [notifications, unread] = await Promise.all([
      Notification.find({ user: req.user.id }).sort({ createdAt: -1 }).limit(30).lean(),
      Notification.countDocuments({ user: req.user.id, read: false }),
    ]);
    res.json({ success: true, notifications, unread });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// PUT /api/notifications/read   { id } marks one; no id marks all
router.put("/read", async (req, res) => {
  try {
    const filter = { user: req.user.id, read: false };
    if (req.body?.id) filter._id = String(req.body.id);
    await Notification.updateMany(filter, { read: true });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
