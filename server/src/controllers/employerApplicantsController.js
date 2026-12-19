const Employer = require("../models/Employer");
const Job = require("../models/Job");
const Application = require("../models/Application");
const Resume = require("../models/Resume");
const { norm, matchJob } = require("../utils/skillMatch");

async function getEmployer(req, res) {
    const employer = await Employer.findOne({ user: req.user.id });
    if (!employer) {
        res.status(404).json({ success: false, message: "Employer profile not found" });
        return null;
    }
    return employer;
}

// ============================================
// GET /api/employer/applicants?jobId=&verifiedOnly=true
// Applicants ranked by verified skills first, then match %
// ============================================
const getApplicants = async (req, res) => {
    try {
        const employer = await getEmployer(req, res);
        if (!employer) return;

        const jobFilter = { employer: employer._id };
        if (req.query.jobId) jobFilter._id = req.query.jobId;
        const jobs = await Job.find(jobFilter).select("title company skills").lean();

        const applications = await Application.find({
            job: { $in: jobs.map((j) => j._id) },
            status: { $ne: "Saved" },
        })
            .populate("user", "name email experienceYears verifiedSkills githubUsername skills")
            .populate("job", "title company skills")
            .sort({ updatedAt: -1 })
            .lean();

        const resumes = await Resume.find({ user: { $in: applications.map((a) => a.user?._id) } })
            .select("user skills atsScore")
            .lean();
        const resumeByUser = new Map(resumes.map((r) => [String(r.user), r]));

        let applicants = applications
            .filter((a) => a.user && a.job)
            .map((a) => {
                const resume = resumeByUser.get(String(a.user._id));
                const verified = a.user.verifiedSkills || [];
                const verifiedSet = new Set(verified.map((v) => norm(v.name)));

                const skillSet = new Set([
                    ...(resume?.skills || []).map(norm),
                    ...(a.user.skills || []).map((s) => norm(s.name)),
                    ...verifiedSet,
                ]);

                const m = matchJob(a.job, skillSet);
                const verifiedMatched = m.matched.filter((s) => verifiedSet.has(norm(s)));

                return {
                    applicationId: a._id,
                    status: a.status,
                    appliedDate: a.appliedDate,
                    job: { id: a.job._id, title: a.job.title },
                    candidate: {
                        id: a.user._id,
                        name: a.user.name,
                        email: a.user.email,
                        experienceYears: a.user.experienceYears || 0,
                        githubUsername: a.user.githubUsername || "",
                    },
                    atsScore: resume?.atsScore ?? null,
                    matchPercent: m.percent,
                    matchedSkills: m.matched.map((s) => ({ name: s, verified: verifiedSet.has(norm(s)) })),
                    missingSkills: m.missing,
                    verifiedMatchedCount: verifiedMatched.length,
                    verifiedSkills: verified.map((v) => ({ name: v.name, method: v.method, evidence: v.evidence })),
                };
            });

        if (req.query.verifiedOnly === "true") {
            applicants = applicants.filter((a) => a.verifiedMatchedCount > 0);
        }

        applicants.sort(
            (a, b) => b.verifiedMatchedCount - a.verifiedMatchedCount || b.matchPercent - a.matchPercent
        );

        res.json({ success: true, jobs, applicants });
    } catch (err) {
        console.error("Get Applicants Error:", err);
        res.status(500).json({ success: false, message: err.message });
    }
};

// ============================================
// PUT /api/employer/applicants/:applicationId/status   { status }
// ============================================
const updateApplicantStatus = async (req, res) => {
    try {
        const employer = await getEmployer(req, res);
        if (!employer) return;

        const { status } = req.body;
        if (!["Applied", "Interview", "Offer", "Rejected"].includes(status)) {
            return res.status(400).json({ success: false, message: "Invalid status" });
        }

        const application = await Application.findById(req.params.applicationId).populate("job", "employer");
        if (!application || String(application.job?.employer) !== String(employer._id)) {
            return res.status(404).json({ success: false, message: "Application not found" });
        }

        application.status = status;
        if (status !== "Rejected") application.debrief = null;
        await application.save();

        res.json({ success: true, status });
    } catch (err) {
        console.error("Update Applicant Status Error:", err);
        res.status(500).json({ success: false, message: err.message });
    }
};

module.exports = { getApplicants, updateApplicantStatus };
