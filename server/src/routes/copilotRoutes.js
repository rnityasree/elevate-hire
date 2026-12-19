const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const { welcome, chat } = require("../controllers/copilotController");

router.get("/welcome", protect, welcome);
router.post("/chat", protect, chat);

module.exports = router;
