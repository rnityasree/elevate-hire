const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const {
    getApplicants, updateApplicantStatus, reviewApplicant, getApplicantResume, getApplicantResumeFile,
    getSuggestedCandidates, inviteCandidate, getSummary,
} = require("../controllers/employerApplicantsController");

router.use(protect);

router.get("/", getApplicants);
router.get("/summary", getSummary);
router.get("/candidates/:jobId", getSuggestedCandidates);
router.post("/candidates/:jobId/invite", inviteCandidate);

router.put("/:applicationId/status", updateApplicantStatus);
router.put("/:applicationId/review", reviewApplicant);
router.get("/:applicationId/resume", getApplicantResume);
router.get("/:applicationId/resume/file", getApplicantResumeFile);

module.exports = router;
