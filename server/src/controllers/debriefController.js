const Application = require("../models/Application");
const { askGeminiJSON } = require("../utils/gemini");
const { getStudentSkills, matchJob } = require("../utils/skillMatch");

// Simple plan used if the AI is unavailable, so the demo never shows an empty screen
function fallbackDebrief(job, match) {
    const gaps = match.missing.slice(0, 3);
    return {
        headline: gaps.length
            ? `Your profile covered ${match.percent}% of the skills for this role. The gap was mainly ${gaps.join(", ")}.`
            : "Your skills matched this role well, so the decision likely came down to experience or how your projects were presented.",
        matchScore: match.percent,
        likelyReasons: [
            ...gaps.map((s) => ({
                reason: `${s} not shown on your profile`,
                detail: `The job lists ${s}, but your resume and passport don't show it yet.`,
                severity: "high",
            })),
            {
                reason: "Limited proof of skills",
                detail: "Recruiters trust skills they can see in projects or verified badges more than skills in a list.",
                severity: "medium",
            },
        ],
        whatWorked: match.matched.slice(0, 4).map((s) => `You already have ${s}, which this role needs.`),
        missingSkills: match.missing,
        plan: [
            { days: "Day 1-2", focus: "Learn the basics", task: `Do a crash course on ${gaps[0] || "the core skill for this role"}.` },
            { days: "Day 3-5", focus: "Build", task: "Build a small project that uses it and push it to GitHub." },
            { days: "Day 6-7", focus: "Verify", task: "Take the Skill Passport challenge to earn a verified badge." },
            { days: "Day 8-10", focus: "Second gap", task: `Repeat the same for ${gaps[1] || "your next missing skill"}.` },
            { days: "Day 11-12", focus: "Resume", task: "Add both projects to your resume with measurable results." },
            { days: "Day 13-14", focus: "Practice & reapply", task: "Do one AI mock interview, then apply to 3 similar roles." },
        ],
        nextStep: "Start with the first skill on the list today.",
        encouragement: "A rejection is feedback, not a verdict. Two focused weeks can change the outcome.",
    };
}

// ============================================
// POST /api/applications/:id/debrief   { refresh?: true }
// ============================================
const getDebrief = async (req, res) => {
    try {
        const application = await Application.findOne({
            _id: req.params.id,
            user: req.user.id,
        }).populate("job");

        if (!application) return res.status(404).json({ success: false, message: "Application not found" });
        if (!application.job) return res.status(400).json({ success: false, message: "The job for this application no longer exists" });

        if (application.debrief && !req.body?.refresh) {
            return res.json({ success: true, cached: true, debrief: application.debrief });
        }

        const job = application.job;
        const student = await getStudentSkills(req.user.id);
        const match = matchJob(job, student.allSet);

        let debrief;
        try {
            debrief = await askGeminiJSON(`
You are a kind but honest senior recruiter giving a rejected student a private debrief.
Use ONLY the information below. Do not invent facts about the company's decision; say "likely".

JOB
Title: ${job.title}
Company: ${job.company}
Level: ${job.experienceLevel}
Type: ${job.employmentType}
Required skills: ${(job.skills || []).join(", ")}
Description: ${(job.description || "").slice(0, 1500)}
Requirements: ${(job.requirements || "").slice(0, 800)}

STUDENT
Years of experience: ${student.user?.experienceYears ?? 0}
Skills on profile: ${student.all.join(", ") || "none listed"}
Verified skills (passed tests or GitHub evidence): ${student.verified.join(", ") || "none"}
Resume ATS score: ${student.resume?.atsScore ?? "unknown"}
Skill match for this job: ${match.percent}% (missing: ${match.missing.join(", ") || "none"})
Resume extract: ${(student.resume?.extractedText || "").slice(0, 2500)}

Write the debrief. Be specific to this job and this student. Max 3 likely reasons.
The plan must cover 14 days in 5-7 steps and be realistic for a student.

Return JSON:
{
  "headline": "one sentence summary of the most likely reason",
  "matchScore": ${match.percent},
  "likelyReasons": [ { "reason": "short title", "detail": "1-2 sentences", "severity": "high|medium|low" } ],
  "whatWorked": ["2-3 genuine strengths for this role"],
  "missingSkills": ["skills to build"],
  "plan": [ { "days": "Day 1-2", "focus": "short label", "task": "concrete action" } ],
  "nextStep": "the single thing to do today",
  "encouragement": "one warm, non-cheesy sentence"
}`, { temperature: 0.5 });
        } catch (aiErr) {
            console.error("Debrief AI fallback:", aiErr.message);
            debrief = fallbackDebrief(job, match);
        }

        debrief.matchScore = match.percent;
        debrief.generatedAt = new Date();

        application.debrief = debrief;
        application.markModified("debrief");
        await application.save();

        res.json({ success: true, cached: false, debrief });
    } catch (err) {
        console.error("Debrief Error:", err);
        res.status(500).json({ success: false, message: err.message });
    }
};

module.exports = { getDebrief };
