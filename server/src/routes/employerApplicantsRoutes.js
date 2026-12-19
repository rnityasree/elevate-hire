const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const { getApplicants, updateApplicantStatus } = require("../controllers/employerApplicantsController");

router.get("/", protect, getApplicants);
router.put("/:applicationId/status", protect, updateApplicantStatus);

module.exports = router;
