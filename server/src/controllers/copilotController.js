const Job = require("../models/Job");
const Application = require("../models/Application");
const { askGeminiJSON } = require("../utils/gemini");
const { getStudentSkills, matchJob, computeSkillGaps } = require("../utils/skillMatch");
const { openJobs } = require("../utils/jobStatus");

// Pages the Copilot is allowed to send the student to
const PAGES = {
    "/dashboard": "Dashboard overview",
    "/resume-upload": "Upload resume (needed for most AI features)",
    "/resume-analysis": "Resume analysis and ATS score",
    "/resume-improvement": "AI resume improvement suggestions",
    "/resume-builder": "AI resume builder",
    "/skill-passport": "Verified Skill Passport: take skill challenges, connect GitHub",
    "/jobs": "Recommended jobs with match %",
    "/job-match": "Compare resume with any job description",
    "/applications": "Application tracker and rejection debriefs",
    "/cover-letter": "AI cover letter",
    "/interview-prep": "AI interview questions",
    "/mock-interview": "AI mock interview",
    "/roadmap": "AI career roadmap",
    "/gov-jobs": "Government jobs and opportunities",
    "/abroad": "Study abroad",
    "/mentorship": "Peer mentorship",
    "/profile": "Profile",
};

// Build everything the Copilot knows about this student
async function buildContext(userId) {
    const student = await getStudentSkills(userId);

    const [jobs, applications] = await Promise.all([
        Job.find(openJobs()).select("title company location skills employmentType opportunityType").lean(),
        Application.find({ user: userId }).populate("job", "title company").sort({ updatedAt: -1 }).lean(),
    ]);

    const scored = jobs
        .map((j) => ({ job: j, ...matchJob(j, student.allSet) }))
        .sort((a, b) => b.percent - a.percent);

    const topJobs = scored.slice(0, 6).map((s) => ({
        id: String(s.job._id),
        title: s.job.title,
        company: s.job.company,
        location: s.job.location,
        type: s.job.opportunityType || s.job.employmentType,
        match: s.percent,
        missing: s.missing.slice(0, 4),
    }));

    const statusCounts = applications.reduce((acc, a) => {
        acc[a.status] = (acc[a.status] || 0) + 1;
        return acc;
    }, {});

    return {
        name: (student.user?.name || "").split(" ").find((part) => part.length > 1) || "there",
        experienceYears: student.user?.experienceYears || 0,
        hasResume: Boolean(student.resume),
        atsScore: student.resume?.atsScore ?? null,
        skills: student.all,
        verifiedSkills: student.verified,
        totalJobs: jobs.length,
        topJobs,
        skillGaps: computeSkillGaps(jobs, student.allSet, 5),
        applications: {
            counts: statusCounts,
            recent: applications.slice(0, 8).map((a) => ({
                id: String(a._id),
                title: a.job?.title,
                company: a.job?.company,
                status: a.status,
            })),
        },
    };
}

// Turn the AI's suggested actions into safe, clickable buttons
function cleanActions(actions, ctx) {
    const jobsById = new Map(ctx.topJobs.map((j) => [j.id, j]));
    return (Array.isArray(actions) ? actions : [])
        .map((a) => {
            if (a?.type === "navigate" && PAGES[a.path]) {
                return { type: "navigate", label: String(a.label || PAGES[a.path]).slice(0, 40), path: a.path };
            }
            if (a?.type === "challenge" && a.skill) {
                const skill = String(a.skill).slice(0, 40);
                return { type: "challenge", label: String(a.label || `Verify ${skill}`).slice(0, 40), skill };
            }
            if (a?.type === "job" && jobsById.has(String(a.jobId))) {
                return { type: "job", job: jobsById.get(String(a.jobId)) };
            }
            return null;
        })
        .filter(Boolean)
        .slice(0, 4);
}

// A proactive first message, no AI call needed
function welcomeFor(ctx) {
    if (!ctx.hasResume) {
        return {
            reply: `Hi ${ctx.name}! I'm Elevate, your career copilot. Upload your resume first, then I can match you to jobs and show what to learn next.`,
            actions: [{ type: "navigate", label: "Upload resume", path: "/resume-upload" }],
        };
    }
    const gap = ctx.skillGaps[0];
    const rejected = ctx.applications.recent.find((a) => a.status === "Rejected");
    if (rejected) {
        return {
            reply: `Hi ${ctx.name}! I saw the ${rejected.title} application at ${rejected.company} didn't work out. Want me to explain the likely reasons and build a 14-day comeback plan?`,
            actions: [{ type: "navigate", label: "Open my debrief", path: "/applications" }],
        };
    }
    if (gap && gap.missingIn > 0) {
        return {
            reply: `Hi ${ctx.name}! Quick insight: ${gap.skill} is missing from ${gap.missingIn} of the ${ctx.totalJobs} jobs on ElevateHire${gap.unlocks ? `, and learning it would push ${gap.unlocks} of them above a 70% match` : ""}. Want to start there?`,
            actions: [
                { type: "challenge", label: `Verify ${gap.skill}`, skill: gap.skill },
                { type: "navigate", label: "See my top jobs", path: "/jobs" },
            ],
        };
    }
    return {
        reply: `Hi ${ctx.name}! I'm Elevate, your career copilot. Ask me about jobs, skills, your applications or interview prep.`,
        actions: [{ type: "navigate", label: "See my top jobs", path: "/jobs" }],
    };
}

const SUGGESTIONS = [
    "What should I learn next to get more jobs?",
    "Which jobs am I closest to getting?",
    "How do I prove my skills to recruiters?",
];

// ============================================
// GET /api/copilot/welcome
// ============================================
const welcome = async (req, res) => {
    try {
        const ctx = await buildContext(req.user.id);
        res.json({ success: true, ...welcomeFor(ctx), suggestions: SUGGESTIONS });
    } catch (err) {
        console.error("Copilot Welcome Error:", err);
        res.json({
            success: true,
            reply: "Hi! I'm Elevate, your career copilot. How can I help?",
            actions: [],
            suggestions: SUGGESTIONS,
        });
    }
};

// ============================================
// POST /api/copilot/chat   { message, history: [{ role: "user"|"assistant", text }], page }
// ============================================
const chat = async (req, res) => {
    try {
        const message = String(req.body.message || "").trim().slice(0, 1000);
        if (!message) return res.status(400).json({ success: false, message: "Message is required" });

        const history = (Array.isArray(req.body.history) ? req.body.history : [])
            .slice(-8)
            .map((m) => `${m.role === "user" ? "Student" : "Elevate"}: ${String(m.text || "").slice(0, 500)}`)
            .join("\n");

        const ctx = await buildContext(req.user.id);

        let ai;
        try {
            ai = await askGeminiJSON(`
You are "Elevate", the AI career copilot inside ElevateHire, a career platform for students in India.
You know this student's real data (below). Use it for every factual claim; never invent jobs, numbers or companies.
Personality: warm, sharp, encouraging, like a smart senior who has been through placements. No fluff.
Keep replies under 110 words. Use short paragraphs or a short list. You may use **bold** for key words.

Always end with a useful next step, and attach 1-3 actions the student can click:
- {"type":"navigate","label":"...","path":"<one of the pages below>"}
- {"type":"challenge","label":"Verify <skill>","skill":"<skill>"}  -> starts a Skill Passport test
- {"type":"job","jobId":"<id from topJobs>"}  -> shows a job card
Only use paths from this list:
${Object.entries(PAGES).map(([p, d]) => `${p} = ${d}`).join("\n")}

If the question is outside careers/education, politely steer back.
The student is currently on page: ${String(req.body.page || "unknown").slice(0, 60)}

STUDENT DATA:
${JSON.stringify(ctx)}

CONVERSATION SO FAR:
${history || "(new conversation)"}

Student: ${message}

Return JSON:
{ "reply": "...", "actions": [ ... ], "suggestions": ["3 short follow-up questions the student might ask next"] }`, { temperature: 0.6 });
        } catch (aiErr) {
            console.error("Copilot AI fallback:", aiErr.message);
            const w = welcomeFor(ctx);
            ai = {
                reply: `I couldn't reach my AI brain just now, but here's what I can see: ${w.reply.replace(/^Hi [^!]+! /, "")}`,
                actions: w.actions,
                suggestions: SUGGESTIONS,
            };
        }

        res.json({
            success: true,
            reply: String(ai.reply || "Sorry, I didn't catch that. Could you rephrase?"),
            actions: cleanActions(ai.actions, ctx),
            suggestions: (Array.isArray(ai.suggestions) ? ai.suggestions : SUGGESTIONS).slice(0, 3).map(String),
        });
    } catch (err) {
        console.error("Copilot Chat Error:", err);
        res.status(500).json({ success: false, message: err.message });
    }
};

module.exports = { welcome, chat };
