// Tells people when something they care about happens: under the bell icon and by email.
const Job = require("../models/Job");
const User = require("../models/User");
const Resume = require("../models/Resume");
const Employer = require("../models/Employer");
const Notification = require("../models/Notification");
const { isJobOpen } = require("./jobStatus");
const { isDemoEmail } = require("./demoAccounts");
const { norm, toSkillSet, matchJob } = require("./skillMatch");
const { sendJobEmailNotification, sendJobSMSNotification } = require("./notificationService");

const ALERT_MATCH = 50; // students with at least this match % are told about a new job

/** Every student with their combined skills, ready for matching. */
async function loadStudents({ demoOnly = false } = {}) {
    const [users, resumes] = await Promise.all([
        User.find({ role: "student" }).select("name email phone skills verifiedSkills experienceYears").lean(),
        Resume.find().select("user skills atsScore").lean(),
    ]);
    const resumeByUser = new Map(resumes.map((r) => [String(r.user), r]));

    return users.filter((user) => !demoOnly || isDemoEmail(user.email)).map((user) => {
        const resume = resumeByUser.get(String(user._id));
        const verified = (user.verifiedSkills || []).map((v) => v.name).filter(Boolean);
        const names = [...(resume?.skills || []), ...(user.skills || []).map((s) => s.name).filter(Boolean), ...verified];
        return { user, resume, skillSet: toSkillSet(names), verifiedSet: new Set(verified.map(norm)) };
    });
}

/** Demo companies only ever reach demo students, so trying things out never disturbs a real person. */
async function isDemoCompany(employerId) {
    const employer = await Employer.findById(employerId).select("user").lean();
    const owner = await User.findById(employer?.user || employerId).select("email").lean();
    return isDemoEmail(owner?.email);
}

const formatInterview = (date) =>
    date
        ? new Date(date).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" })
        : "";

// Emails go out one by one after the company already has its answer
async function sendJobMessages(job, matches) {
    const hoursLeft = job.interviewTimestamp ? (new Date(job.interviewTimestamp) - Date.now()) / 36e5 : null;
    const isUrgent = hoursLeft !== null && hoursLeft > 0 && hoursLeft <= 48;
    let failures = 0;

    for (const { student, match } of matches) {
        const details = {
            title: job.title,
            company: job.company,
            skills: match.matched,
            interviewDate: formatInterview(job.interviewTimestamp),
            isUrgent,
        };

        if (failures < 3) {
            const sent = await sendJobEmailNotification(student.user.email, student.user.name || "Candidate", details);
            failures = sent.success ? 0 : failures + 1;
            if (failures === 3) console.error("❌ Job alert emails stopped after 3 failures in a row. Check the email settings.");
        }
        if (isUrgent && student.user.phone) {
            await sendJobSMSNotification(student.user.phone, student.user.name || "Candidate", details);
        }
    }
}

/**
 * Alert students who match a job. Safe to call again: nobody is told twice about the same job.
 * Returns how many students were alerted.
 */
async function alertMatchingStudents(jobId) {
    const job = await Job.findById(jobId).select("+alertedUsers").lean();
    if (!job || !isJobOpen(job) || !(job.skills || []).length) return 0;

    const already = new Set((job.alertedUsers || []).map(String));
    const matches = (await loadStudents({ demoOnly: await isDemoCompany(job.employer) }))
        .filter((s) => !already.has(String(s.user._id)))
        .map((student) => ({ student, match: matchJob(job, student.skillSet) }))
        .filter(({ match }) => match.percent >= ALERT_MATCH)
        .sort((a, b) => b.match.percent - a.match.percent);
    if (!matches.length) return 0;

    await Notification.insertMany(
        matches.map(({ student, match }) => ({
            user: student.user._id,
            type: "job_alert",
            title: `New job match: ${job.title}`,
            message: `${job.company} · ${match.percent}% match with your skills`,
            link: "/jobs",
        }))
    );
    await Job.updateOne({ _id: job._id }, { $addToSet: { alertedUsers: { $each: matches.map((m) => m.student.user._id) } } });

    sendJobMessages(job, matches).catch((err) => console.error("Job alert error:", err.message));
    return matches.length;
}

/** Tell the company that someone applied. Never blocks or breaks the application itself. */
async function notifyEmployerOfApplicant(job, studentId) {
    try {
        const [student, employer] = await Promise.all([
            User.findById(studentId).select("name").lean(),
            Employer.findById(job.employer).select("user").lean(),
        ]);
        await Notification.create({
            user: employer?.user || job.employer, // older demo jobs store the user id here
            type: "applicant",
            title: "New applicant",
            message: `${student?.name || "A student"} applied for ${job.title}`,
            link: `/employer/applicants?jobId=${job._id}`,
        });
    } catch (err) {
        console.error("Applicant notification error:", err.message);
    }
}

module.exports = { alertMatchingStudents, notifyEmployerOfApplicant, loadStudents, isDemoCompany, sendJobMessages, ALERT_MATCH };
