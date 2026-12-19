const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const {
    getPassport,
    startChallenge,
    submitChallenge,
    verifyGithub,
} = require("../controllers/passportController");

router.get("/", protect, getPassport);
router.post("/challenge/start", protect, startChallenge);
router.post("/challenge/submit", protect, submitChallenge);
router.post("/github", protect, verifyGithub);

module.exports = router;
