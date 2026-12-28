const Job = require("../models/Job");
const Application = require("../models/Application");
const { getEmployer, ownJobs } = require("../utils/employerAccess");
const { isJobOpen, isExpired } = require("../utils/jobStatus");
const { alertMatchingStudents } = require("../utils/jobAlerts");

// The only fields a company may set. Owner and company name always come from the login.
const FIELDS = [
    "opportunityType", "title", "location", "employmentType", "description", "requirements", "responsibilities",
    "skills", "experienceLevel", "salary", "vacancies", "applicationDeadline", "interviewTimestamp", "applyLink", "status",
];

const pickFields = (body = {}) => {
    const data = {};
    FIELDS.forEach((f) => {
        if (body[f] !== undefined) data[f] = body[f];
    });
    ["applicationDeadline", "interviewTimestamp"].forEach((f) => {
        if (data[f] === "") data[f] = null;
    });
    if (data.applyLink && !/^https?:\/\//i.test(data.applyLink)) data.applyLink = `https://${data.applyLink}`;
    if (Array.isArray(data.skills)) {
        const seen = new Set();
        data.skills = data.skills
            .map((s) => String(s).trim())
            .filter((s) => s && !seen.has(s.toLowerCase()) && seen.add(s.toLowerCase()));
    }
    return data;
};

const fail = (res, error) =>
    res.status(["ValidationError", "CastError"].includes(error.name) ? 400 : 500).json({ success: false, message: error.message });

// Alerts must never stop a job from being saved
const safeAlert = async (jobId) => {
    try {
        return await alertMatchingStudents(jobId);
    } catch (err) {
        console.error("Job alert error:", err.message);
        return 0;
    }
};

// =========================================
// Create Opportunity
// =========================================
const createJob = async (req, res) => {
    try {
        const employer = await getEmployer(req, res);
        if (!employer) return;

        const job = await Job.create({
            ...pickFields(req.body),
            employer: employer._id,
            company: employer.companyName,
        });

        const alerted = await safeAlert(job._id);
        const result = job.toObject();
        delete result.alertedUsers;

        res.status(201).json({ success: true, message: "Opportunity created successfully.", alerted, job: result });
    } catch (error) {
        fail(res, error);
    }
};

// =========================================
// Get Employer Opportunities (with applicant counts)
// =========================================
const getEmployerJobs = async (req, res) => {
    try {
        const employer = await getEmployer(req, res);
        if (!employer) return;

        const jobs = await Job.find(ownJobs(employer)).sort({ createdAt: -1 }).lean();

        const applications = await Application.find({ job: { $in: jobs.map((j) => j._id) }, status: { $ne: "Saved" } })
            .select("job")
            .lean();
        const counts = new Map();
        applications.forEach((a) => counts.set(String(a.job), (counts.get(String(a.job)) || 0) + 1));

        res.json({
            success: true,
            count: jobs.length,
            jobs: jobs.map((j) => ({
                ...j,
                applicantCount: counts.get(String(j._id)) || 0,
                expired: isExpired(j),
                visibleToStudents: isJobOpen(j),
            })),
        });
    } catch (error) {
        fail(res, error);
    }
};

// =========================================
// Get Single Opportunity
// =========================================
const getJobById = async (req, res) => {
    try {
        const employer = await getEmployer(req, res);
        if (!employer) return;

        const job = await Job.findOne({ _id: req.params.id, ...ownJobs(employer) });
        if (!job) return res.status(404).json({ success: false, message: "Opportunity not found." });

        res.json({ success: true, job });
    } catch (error) {
        fail(res, error);
    }
};

// =========================================
// Update Opportunity (also used to close, reopen or publish)
// =========================================
const updateJob = async (req, res) => {
    try {
        const employer = await getEmployer(req, res);
        if (!employer) return;

        const job = await Job.findOne({ _id: req.params.id, ...ownJobs(employer) });
        if (!job) return res.status(404).json({ success: false, message: "Opportunity not found." });

        // Only changed fields are checked, so an older job with an odd value elsewhere can still be edited
        job.set(pickFields(req.body));
        await job.save({ validateModifiedOnly: true });

        // Publishing a draft or adding skills can bring in new matches; nobody is alerted twice
        const alerted = await safeAlert(job._id);

        res.json({ success: true, message: "Opportunity updated successfully.", alerted, job });
    } catch (error) {
        fail(res, error);
    }
};

// =========================================
// Delete Opportunity
// =========================================
const deleteJob = async (req, res) => {
    try {
        const employer = await getEmployer(req, res);
        if (!employer) return;

        const job = await Job.findOneAndDelete({ _id: req.params.id, ...ownJobs(employer) });
        if (!job) return res.status(404).json({ success: false, message: "Opportunity not found." });

        res.json({ success: true, message: "Opportunity deleted successfully." });
    } catch (error) {
        fail(res, error);
    }
};

module.exports = { createJob, getEmployerJobs, getJobById, updateJob, deleteJob };
