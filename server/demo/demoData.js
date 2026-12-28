// Adds realistic demo companies, jobs, students and applications.
//
//   npm run demo          adds the demo data (run again for a clean start)
//   npm run demo:remove   removes all of it
//
// Only touches demo accounts (demo.*@example.com). Sends no emails and uses no Gemini requests.
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
require("dotenv").config({ path: path.join(__dirname, "../.env") });
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const { PDFParse } = require("pdf-parse");

const src = (p) => require(path.join(__dirname, "../src", p));
const User = src("models/User");
const Employer = src("models/Employer");
const Job = src("models/Job");
const Application = src("models/Application");
const Resume = src("models/Resume");
const ResumeFile = src("models/ResumeFile");
const Notification = src("models/Notification");
const SkillChallenge = src("models/SkillChallenge");
const { parseResume } = src("utils/resumeParser");
const { toSkillSet, matchJob } = src("utils/skillMatch");

const mail = (name) => `demo.${name}@example.com`;
const daysFromNow = (n) => new Date(Date.now() + n * 24 * 60 * 60 * 1000);

const COMPANIES = [
    {
        key: "brightpath", recruiter: "Meera Iyer",
        profile: { companyName: "BrightPath Labs", industry: "Software", companySize: "51-200", location: "Bengaluru, India", foundedYear: 2018, description: "Demo company. Builds learning tools for schools and colleges." },
        jobs: [
            {
                key: "frontend", title: "Frontend Developer", opportunityType: "Job", employmentType: "Full Time", location: "Bengaluru, India (Hybrid)", salary: "₹6 - 9 LPA", vacancies: 2,
                skills: ["React", "TypeScript", "Tailwind CSS", "Git"],
                description: "Build fast, accessible screens for a learning app used by students every day.",
                requirements: "Good React basics, at least one finished project, and care for detail.",
                responsibilities: "Build new screens, review code with the team, and fix usability issues.",
            },
            {
                key: "backend", title: "Backend Developer (Node.js)", opportunityType: "Job", employmentType: "Full Time", location: "Bengaluru, India", salary: "₹7 - 10 LPA", vacancies: 1,
                skills: ["Node.js", "Express", "MongoDB", "Docker"],
                description: "Design and run the APIs behind our learning platform.",
                requirements: "Experience building REST APIs and working with a database.",
                responsibilities: "Build APIs, write tests, and keep services healthy.",
            },
        ],
    },
    {
        key: "greenleaf", recruiter: "Arjun Desai",
        profile: { companyName: "GreenLeaf Analytics", industry: "Data and Analytics", companySize: "11-50", location: "Pune, India", foundedYear: 2020, description: "Demo company. Helps retailers understand their sales data." },
        jobs: [
            {
                key: "data", title: "Data Analyst Intern", opportunityType: "Internship", employmentType: "Internship", location: "Remote", salary: "₹25,000 / month", vacancies: 3,
                skills: ["Python", "SQL", "Power BI", "Excel"],
                description: "Turn store data into clear dashboards and weekly insights.",
                requirements: "Comfortable with SQL and one dashboard tool.",
                responsibilities: "Prepare reports, check data quality, and present findings.",
            },
        ],
    },
];

const STUDENTS = [
    { key: "ananya", name: "Ananya Rao", pdf: "ananya-rao.pdf", verified: ["React", "TypeScript"], applied: { frontend: { status: "Applied", shortlisted: true, daysAgo: 2 } } },
    { key: "rahul", name: "Rahul Verma", pdf: "rahul-verma.pdf", applied: { backend: { status: "Interview", daysAgo: 4 }, frontend: { status: "Applied", daysAgo: 1 } } },
    { key: "sneha", name: "Sneha Kulkarni", pdf: "sneha-kulkarni.pdf", applied: { data: { status: "Applied", daysAgo: 1 } } },
    { key: "imran", name: "Imran Khan", pdf: "imran-khan.pdf", applied: { backend: { status: "Applied", daysAgo: 3 }, data: { status: "Applied", daysAgo: 2 } } },
    { key: "kavya", name: "Kavya Nair", pdf: "kavya-nair.pdf", applied: {} }, // shows up in Find Candidates
    { key: "sanjana", name: "Sanjana Krishna", applied: {} }, // no resume yet: upload one live
];

async function removeDemo() {
    const users = await User.find({ email: /^demo\.[\w.-]+@example\.com$/i }).select("_id").lean();
    const ids = users.map((u) => u._id);
    const employers = await Employer.find({ user: { $in: ids } }).select("_id").lean();
    const jobs = await Job.find({ employer: { $in: employers.map((e) => e._id) } }).select("_id").lean();

    await Application.deleteMany({ $or: [{ user: { $in: ids } }, { job: { $in: jobs.map((j) => j._id) } }] });
    await Job.deleteMany({ _id: { $in: jobs.map((j) => j._id) } });
    for (const model of [Resume, ResumeFile, Notification, SkillChallenge, Employer]) await model.deleteMany({ user: { $in: ids } });
    await User.deleteMany({ _id: { $in: ids } });
    return ids.length;
}

async function saveResume(user, file) {
    const pdf = fs.readFileSync(path.join(__dirname, "resumes", file));
    const parser = new PDFParse({ data: pdf });
    const { text } = await parser.getText();
    await parser.destroy();

    // Read by the same code as a real upload, so the skills and scores are genuine
    const parsed = parseResume(text);
    await Resume.create({ user: user._id, fileName: file, filePath: "database", analysisCompleted: true, ...parsed });
    await ResumeFile.create({ user: user._id, fileName: file, data: pdf });
    return parsed;
}

async function addDemo() {
    // Kept out of the code because this repository is public
    const password = process.env.DEMO_PASSWORD || `Demo-${crypto.randomBytes(4).toString("hex")}`;
    const hash = await bcrypt.hash(password, 10);

    const jobs = {};
    const companyUsers = {};
    for (const c of COMPANIES) {
        const user = await User.create({ name: c.recruiter, email: mail(c.key), password: hash, role: "employer" });
        const employer = await Employer.create({ user: user._id, companyEmail: mail(c.key), ...c.profile });
        for (const { key, ...job } of c.jobs) {
            jobs[key] = await Job.create({ ...job, employer: employer._id, company: employer.companyName, experienceLevel: "Entry Level", applicationDeadline: daysFromNow(30), status: "Open", source: "Demo" });
            companyUsers[key] = user._id;
        }
    }

    const rows = [];
    for (const s of STUDENTS) {
        const user = await User.create({
            name: s.name, email: mail(s.key), password: hash, role: "student",
            verifiedSkills: (s.verified || []).map((name) => ({ name, method: "quiz", score: 80, evidence: "Demo data" })),
        });
        const parsed = s.pdf ? await saveResume(user, s.pdf) : null;
        const skills = toSkillSet([...(parsed?.skills || []), ...(s.verified || [])]);

        for (const [key, job] of Object.entries(jobs)) {
            const { percent } = matchJob(job, skills);
            const a = s.applied[key];
            if (percent >= 50) {
                await Notification.create({ user: user._id, type: "job_alert", title: `New job match: ${job.title}`, message: `${job.company} · ${percent}% match with your skills`, link: "/jobs", read: Boolean(a) });
                await Job.updateOne({ _id: job._id }, { $addToSet: { alertedUsers: user._id } });
            }
            if (!a) continue;
            await Application.create({ user: user._id, job: job._id, status: a.status, shortlisted: Boolean(a.shortlisted), appliedDate: daysFromNow(-a.daysAgo) });
            await Notification.create({ user: companyUsers[key], type: "applicant", title: "New applicant", message: `${s.name} applied for ${job.title}`, link: `/employer/applicants?jobId=${job._id}` });
            if (a.status === "Interview") await Notification.create({ user: user._id, type: "interview", title: "You've been picked for an interview", message: `${job.title} at ${job.company}`, link: "/applications" });
            rows.push({ Job: job.title, Applicant: s.name, Match: `${percent}%`, ATS: parsed.atsScore, Status: a.status });
        }
    }

    console.log("\nCOMPANY LOGINS   /employer/login");
    COMPANIES.forEach((c) => console.log(`  ${mail(c.key).padEnd(34)} ${c.profile.companyName} (${c.jobs.map((j) => j.title).join(", ")})`));
    console.log("\nSTUDENT LOGINS   /login");
    STUDENTS.forEach((s) => console.log(`  ${mail(s.key).padEnd(34)} ${s.name}${s.key === "kavya" ? " (hasn't applied: see Find Candidates)" : s.key === "sanjana" ? " (no resume yet: upload one live)" : ""}`));
    console.log(`\nPASSWORD for every demo account:  ${password}\n`);
    console.table(rows.sort((a, b) => a.Job.localeCompare(b.Job) || parseInt(b.Match, 10) - parseInt(a.Match, 10)));
}

(async () => {
    try {
        if (!process.env.MONGO_URI) throw new Error("MONGO_URI is missing in server/.env");
        await mongoose.connect(process.env.MONGO_URI);
        const removed = await removeDemo();
        if (process.argv[2] === "remove") console.log(`Demo data removed (${removed} demo accounts). Real accounts were not touched.`);
        else await addDemo();
    } catch (err) {
        console.error("Demo data failed:", err.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
})();
