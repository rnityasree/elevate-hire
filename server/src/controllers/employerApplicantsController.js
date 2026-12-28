const fs = require("fs");
const Job = require("../models/Job");
const User = require("../models/User");
const Application = require("../models/Application");
const Resume = require("../models/Resume");
const ResumeFile = require("../models/ResumeFile");
const Notification = require("../models/Notification");
const { norm, toSkillSet, matchJob } = require("../utils/skillMatch");
const { getEmployer, ownJobs } = require("../utils/employerAccess");
const { isJobOpen } = require("../utils/jobStatus");
const { loadStudents, isDemoCompany, sendJobMessages } = require("../utils/jobAlerts");

const fail = (label, res, err) => {
    console.error(`${label} Error:`, err);
    res.status(err.name === "CastError" ? 400 : 500).json({ success: false, message: err.message });
};

// Plain-language reasons behind the match, built only from the student's real data
function explain({ job, match, verifiedMatched, experienceYears, resume }) {
    const total = match.matched.length + match.missing.length;
    const reasons = [];
    if (!total) reasons.push({ good: false, text: "This job lists no skills, so there is no match score" });
    else if (match.matched.length) reasons.push({ good: match.percent >= 50, text: `Has ${match.matched.length} of ${total} required skills` });
    else reasons.push({ good: false, text: `Has none of the ${total} required skills` });

    if (verifiedMatched.length) reasons.push({ good: true, text: `Proved ${verifiedMatched.join(", ")} on ElevateHire` });
    if (match.missing.length && match.matched.length) reasons.push({ good: false, text: `Not shown: ${match.missing.join(", ")}` });

    const needed = { "Mid Level": 2, "Senior Level": 5 }[job.experienceLevel];
    if (needed) reasons.push({ good: experienceYears >= needed, text: `${experienceYears} years of experience for a ${job.experienceLevel} role` });
    else if (resume?.experience?.length) reasons.push({ good: true, text: "Has work or internship experience" });

    if (resume?.projects?.length) reasons.push({ good: true, text: `${resume.projects.length} project${resume.projects.length > 1 ? "s" : ""} on resume` });
    if (!resume) reasons.push({ good: false, text: "No resume uploaded yet" });
    return reasons;
}

// The application, only if it belongs to one of this company's jobs and was really submitted
async function findOwnApplication(req, res) {
    const employer = await getEmployer(req, res);
    if (!employer) return null;

    const application = await Application.findById(req.params.applicationId).populate("job", "employer title company");
    const owners = [String(employer._id), String(employer.user)];
    if (!application?.job || application.status === "Saved" || !owners.includes(String(application.job.employer))) {
        res.status(404).json({ success: false, message: "Application not found" });
        return null;
    }
    return application;
}

// ============================================
// GET /api/employer/applicants?jobId=&verifiedOnly=true
// Applicants ranked by verified skills first, then match %
// ============================================
const getApplicants = async (req, res) => {
    try {
        const employer = await getEmployer(req, res);
        if (!employer) return;

        const allJobs = await Job.find(ownJobs(employer)).select("title company skills").sort({ createdAt: -1 }).lean();
        const jobs = req.query.jobId ? allJobs.filter((j) => String(j._id) === String(req.query.jobId)) : allJobs;

        const applications = await Application.find({
            job: { $in: jobs.map((j) => j._id) },
            status: { $ne: "Saved" },
        })
            .populate("user", "name email phone experienceYears verifiedSkills githubUsername skills")
            .populate("job", "title company skills experienceLevel")
            .sort({ updatedAt: -1 })
            .lean();

        const resumes = await Resume.find({ user: { $in: applications.map((a) => a.user?._id) } })
            .select("user skills atsScore projects experience")
            .lean();
        const resumeByUser = new Map(resumes.map((r) => [String(r.user), r]));

        let applicants = applications
            .filter((a) => a.user && a.job)
            .map((a) => {
                const resume = resumeByUser.get(String(a.user._id));
                const verified = a.user.verifiedSkills || [];
                const verifiedSet = new Set(verified.map((v) => norm(v.name)));

                const skillSet = toSkillSet([
                    ...(resume?.skills || []),
                    ...(a.user.skills || []).map((s) => s.name),
                    ...verified.map((v) => v.name),
                ]);

                const m = matchJob(a.job, skillSet);
                const verifiedMatched = m.matched.filter((s) => verifiedSet.has(norm(s)));
                const experienceYears = a.user.experienceYears || 0;

                return {
                    applicationId: a._id,
                    status: a.status,
                    appliedDate: a.appliedDate,
                    shortlisted: Boolean(a.shortlisted),
                    notes: a.employerNotes || "",
                    job: { id: a.job._id, title: a.job.title },
                    candidate: {
                        id: a.user._id,
                        name: a.user.name,
                        email: a.user.email,
                        phone: a.user.phone || "",
                        experienceYears,
                        githubUsername: a.user.githubUsername || "",
                    },
                    hasResume: Boolean(resume),
                    atsScore: resume?.atsScore ?? null,
                    matchPercent: m.percent,
                    matchedSkills: m.matched.map((s) => ({ name: s, verified: verifiedSet.has(norm(s)) })),
                    missingSkills: m.missing,
                    verifiedMatchedCount: verifiedMatched.length,
                    verifiedSkills: verified.map((v) => ({ name: v.name, method: v.method, evidence: v.evidence })),
                    reasons: explain({ job: a.job, match: m, verifiedMatched, experienceYears, resume }),
                };
            });

        if (req.query.verifiedOnly === "true") {
            applicants = applicants.filter((a) => a.verifiedMatchedCount > 0);
        }

        applicants.sort(
            (a, b) => b.verifiedMatchedCount - a.verifiedMatchedCount || b.matchPercent - a.matchPercent || (b.atsScore || 0) - (a.atsScore || 0)
        );

        res.json({ success: true, jobs: allJobs, applicants });
    } catch (err) {
        fail("Get Applicants", res, err);
    }
};

// ============================================
// PUT /api/employer/applicants/:applicationId/status   { status }
// ============================================
const updateApplicantStatus = async (req, res) => {
    try {
        const { status } = req.body;
        if (!["Applied", "Interview", "Offer", "Rejected"].includes(status)) {
            return res.status(400).json({ success: false, message: "Invalid status" });
        }

        const application = await findOwnApplication(req, res);
        if (!application) return;

        const changed = application.status !== status;
        application.status = status;
        if (status !== "Rejected") application.debrief = null;
        await application.save();

        const news = {
            Interview: { type: "interview", title: "You've been picked for an interview" },
            Offer: { type: "application", title: "You've received an offer" },
            Rejected: { type: "application", title: "Application update" },
        }[status];
        if (changed && news) {
            await Notification.create({
                user: application.user,
                ...news,
                message: `${application.job.title} at ${application.job.company}${status === "Rejected" ? " wasn't successful. Open it to see what to improve." : ""}`,
                link: "/applications",
            });
        }

        res.json({ success: true, status });
    } catch (err) {
        fail("Update Applicant Status", res, err);
    }
};

// ============================================
// PUT /api/employer/applicants/:applicationId/review   { shortlisted?, notes? }
// Private to the company
// ============================================
const reviewApplicant = async (req, res) => {
    try {
        const application = await findOwnApplication(req, res);
        if (!application) return;

        if (typeof req.body.shortlisted === "boolean") application.shortlisted = req.body.shortlisted;
        if (typeof req.body.notes === "string") application.employerNotes = req.body.notes.slice(0, 2000);
        await application.save();

        res.json({ success: true, shortlisted: application.shortlisted, notes: application.employerNotes });
    } catch (err) {
        fail("Review Applicant", res, err);
    }
};

// The PDF from the database, or from this computer's disk for resumes uploaded before the update
async function loadPdf(userId, resume) {
    const file = await ResumeFile.findOne({ user: userId }).lean();
    if (file) return { name: file.fileName, data: file.data.buffer ? Buffer.from(file.data.buffer) : file.data };
    if (resume?.filePath && fs.existsSync(resume.filePath)) {
        return { name: resume.fileName, data: fs.readFileSync(resume.filePath) };
    }
    return null;
}

// ============================================
// GET /api/employer/applicants/:applicationId/resume        -> what the resume says
// GET /api/employer/applicants/:applicationId/resume/file   -> the PDF
// ============================================
const getApplicantResume = async (req, res) => {
    try {
        const application = await findOwnApplication(req, res);
        if (!application) return;

        const resume = await Resume.findOne({ user: application.user }).lean();
        if (!resume) return res.status(404).json({ success: false, message: "This student hasn't uploaded a resume." });

        const stored = await ResumeFile.exists({ user: application.user });
        res.json({
            success: true,
            hasFile: Boolean(stored) || Boolean(resume.filePath && fs.existsSync(resume.filePath)),
            resume: {
                skills: resume.skills, projects: resume.projects, education: resume.education,
                certifications: resume.certifications, experience: resume.experience,
                atsScore: resume.atsScore, scanned: Boolean(resume.scanned), text: resume.extractedText, updatedAt: resume.updatedAt,
            },
        });
    } catch (err) {
        fail("Get Applicant Resume", res, err);
    }
};

const getApplicantResumeFile = async (req, res) => {
    try {
        const application = await findOwnApplication(req, res);
        if (!application) return;

        const resume = await Resume.findOne({ user: application.user }).select("filePath fileName").lean();
        const pdf = await loadPdf(application.user, resume);
        if (!pdf) return res.status(404).json({ success: false, message: "The PDF isn't available. Ask the student to upload it again." });

        res.set({
            "Content-Type": "application/pdf",
            "Content-Disposition": `inline; filename="${String(pdf.name).replace(/[^\w.-]/g, "_")}"`,
            "X-Content-Type-Options": "nosniff",
            "Cache-Control": "private, no-store",
        });
        res.send(pdf.data);
    } catch (err) {
        fail("Get Applicant Resume File", res, err);
    }
};

// ============================================
// GET /api/employer/applicants/candidates/:jobId
// Students who match but haven't applied. No email, phone or resume until they apply.
// ============================================
const MIN_SUGGESTED = 40;

const getSuggestedCandidates = async (req, res) => {
    try {
        const employer = await getEmployer(req, res);
        if (!employer) return;

        const job = await Job.findOne({ _id: req.params.jobId, ...ownJobs(employer) }).lean();
        if (!job) return res.status(404).json({ success: false, message: "Opportunity not found." });

        const [students, applications, invites] = await Promise.all([
            isDemoCompany(job.employer).then((demoOnly) => loadStudents({ demoOnly })),
            Application.find({ job: job._id, status: { $ne: "Saved" } }).select("user").lean(),
            Notification.find({ type: "invite", link: `/jobs?job=${job._id}` }).select("user").lean(),
        ]);
        const applied = new Set(applications.map((a) => String(a.user)));
        const invited = new Set(invites.map((n) => String(n.user)));

        const candidates = students
            .filter((s) => !applied.has(String(s.user._id)))
            .map((s) => {
                const m = matchJob(job, s.skillSet);
                return {
                    id: s.user._id,
                    name: s.user.name,
                    experienceYears: s.user.experienceYears || 0,
                    atsScore: s.resume?.atsScore ?? null,
                    matchPercent: m.percent,
                    matchedSkills: m.matched.map((name) => ({ name, verified: s.verifiedSet.has(norm(name)) })),
                    missingSkills: m.missing,
                    invited: invited.has(String(s.user._id)),
                };
            })
            .filter((c) => c.matchPercent >= MIN_SUGGESTED)
            .sort((a, b) => b.matchPercent - a.matchPercent || (b.atsScore || 0) - (a.atsScore || 0))
            .slice(0, 25);

        res.json({ success: true, open: isJobOpen(job), job: { id: job._id, title: job.title, skills: job.skills }, candidates });
    } catch (err) {
        fail("Suggested Candidates", res, err);
    }
};

// ============================================
// POST /api/employer/applicants/candidates/:jobId/invite   { studentId }
// ============================================
const inviteCandidate = async (req, res) => {
    try {
        const employer = await getEmployer(req, res);
        if (!employer) return;

        const job = await Job.findOne({ _id: req.params.jobId, ...ownJobs(employer) }).lean();
        if (!job) return res.status(404).json({ success: false, message: "Opportunity not found." });
        if (!isJobOpen(job)) return res.status(400).json({ success: false, message: "Reopen this opportunity before inviting students." });

        const student = await User.findOne({ _id: String(req.body.studentId), role: "student" }).select("name email").lean();
        if (!student) return res.status(404).json({ success: false, message: "Student not found." });

        const link = `/jobs?job=${job._id}`;
        if (await Notification.exists({ user: student._id, type: "invite", link })) {
            return res.json({ success: true, message: "Already invited." });
        }
        await Notification.create({
            user: student._id,
            type: "invite",
            title: `${job.company} invited you to apply`,
            message: `${job.title} · ${job.location}`,
            link,
        });

        // Email only (no phone passed on, so an invite never triggers WhatsApp)
        sendJobMessages(job, [{ student: { user: student }, match: { matched: job.skills || [] } }])
            .catch((err) => console.error("Invite email error:", err.message));

        res.json({ success: true, message: "Invitation sent." });
    } catch (err) {
        fail("Invite Candidate", res, err);
    }
};

// ============================================
// GET /api/employer/applicants/summary  -> real numbers for the dashboard
// ============================================
const getSummary = async (req, res) => {
    try {
        const employer = await getEmployer(req, res);
        if (!employer) return;

        const jobs = await Job.find(ownJobs(employer)).select("title status isActive applicationDeadline").lean();
        const applications = await Application.find({ job: { $in: jobs.map((j) => j._id) }, status: { $ne: "Saved" } })
            .populate("user", "name")
            .populate("job", "title")
            .sort({ appliedDate: -1 })
            .lean();

        const count = (status) => applications.filter((a) => a.status === status).length;
        res.json({
            success: true,
            companyName: employer.companyName,
            stats: {
                activeJobs: jobs.filter(isJobOpen).length,
                totalJobs: jobs.length,
                applicants: applications.length,
                shortlisted: applications.filter((a) => a.shortlisted).length,
                interviews: count("Interview"),
                offers: count("Offer"),
            },
            recent: applications
                .filter((a) => a.user && a.job)
                .slice(0, 5)
                .map((a) => ({ applicationId: a._id, name: a.user.name, jobId: a.job._id, jobTitle: a.job.title, status: a.status, appliedDate: a.appliedDate })),
        });
    } catch (err) {
        fail("Employer Summary", res, err);
    }
};

module.exports = {
    getApplicants, updateApplicantStatus, reviewApplicant, getApplicantResume, getApplicantResumeFile,
    getSuggestedCandidates, inviteCandidate, getSummary,
};
