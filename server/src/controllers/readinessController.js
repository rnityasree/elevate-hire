const Job = require("../models/Job");
const Application = require("../models/Application");
const { openJobs } = require("../utils/jobStatus");
const { norm, getStudentSkills, matchJob, computeSkillGaps } = require("../utils/skillMatch");

// Weights of each part of the score (they add up to 100)
const WEIGHTS = { resume: 25, proof: 25, jobFit: 30, activity: 20 };

function levelFor(score) {
    if (score >= 85) return { label: "Offer ready", color: "#34d399" };
    if (score >= 70) return { label: "Interview ready", color: "#60a5fa" };
    if (score >= 40) return { label: "Building momentum", color: "#fbbf24" };
    return { label: "Getting started", color: "#f87171" };
}

// ============================================
// GET /api/readiness
// One score out of 100 from data the app already has. No AI call, so it's instant.
// ============================================
const getReadiness = async (req, res) => {
    try {
        const student = await getStudentSkills(req.user.id);

        const [jobs, applications] = await Promise.all([
            Job.find(openJobs()).select("title company skills").lean(),
            Application.find({ user: req.user.id }).select("status").lean(),
        ]);

        // 1. Resume: ATS score of the uploaded resume
        const resume = student.resume ? Math.min(100, Math.round(student.resume.atsScore || 0)) : 0;

        // 2. Proof: share of the student's skills that are verified
        const proof = student.all.length
            ? Math.round((student.verified.length / student.all.length) * 100)
            : 0;

        // 3. Job fit: average match of the student's 3 best jobs
        const scored = jobs.map((j) => ({ job: j, ...matchJob(j, student.allSet) })).sort((a, b) => b.percent - a.percent);
        const top = scored.slice(0, 3);
        const jobFit = top.length ? Math.round(top.reduce((sum, s) => sum + s.percent, 0) / top.length) : 0;

        // 4. Activity: applications moving through the pipeline
        const count = (status) => applications.filter((a) => a.status === status).length;
        const applied = applications.filter((a) => a.status !== "Saved").length;
        const activity = Math.min(100, count("Saved") * 10 + applied * 20 + (count("Interview") + count("Offer")) * 20);

        const parts = { resume, proof, jobFit, activity };
        const score = Math.round(
            Object.entries(WEIGHTS).reduce((sum, [key, w]) => sum + (parts[key] * w) / 100, 0)
        );

        // Best next step: fix the weakest part first
        const topGap = computeSkillGaps(jobs, student.allSet, 1)[0];
        const demanded = new Map();
        jobs.forEach((j) => (j.skills || []).forEach((s) => demanded.set(norm(s), (demanded.get(norm(s)) || 0) + 1)));
        const unverified = student.all
            .filter((s) => !student.verifiedSet.has(norm(s)))
            .sort((a, b) => (demanded.get(norm(b)) || 0) - (demanded.get(norm(a)) || 0))[0];

        const actions = {
            resume: student.resume
                ? { text: "Improve your resume with AI suggestions to raise your ATS score", label: "Improve resume", path: "/resume-improvement" }
                : { text: "Upload your resume so ElevateHire can analyse it", label: "Upload resume", path: "/resume-upload" },
            proof: unverified
                ? { text: `Verify ${unverified} with a 5-minute challenge. Recruiters trust verified skills.`, label: `Verify ${unverified}`, path: `/skill-passport?skill=${encodeURIComponent(unverified)}` }
                : { text: "Add and verify more skills on your Skill Passport", label: "Open Skill Passport", path: "/skill-passport" },
            jobFit: topGap
                ? { text: `Learn ${topGap.skill}. It's missing from ${topGap.missingIn} of your job matches.`, label: `Plan for ${topGap.skill}`, path: "/roadmap" }
                : { text: "Explore more roles that match your skills", label: "See jobs", path: "/jobs" },
            activity: top[0]
                ? { text: `Apply to ${top[0].job.title} at ${top[0].job.company}, your best match (${top[0].percent}%)`, label: "Go to jobs", path: "/jobs" }
                : { text: "Save and apply to a few jobs to build momentum", label: "Browse jobs", path: "/jobs" },
        };

        // Weakest part, weighted by how many points it could still add
        const weakest = Object.keys(WEIGHTS).sort(
            (a, b) => (100 - parts[b]) * WEIGHTS[b] - (100 - parts[a]) * WEIGHTS[a]
        )[0];

        res.json({
            success: true,
            score,
            level: levelFor(score),
            breakdown: [
                { key: "resume", label: "Resume", value: resume, weight: WEIGHTS.resume, hint: student.resume ? `ATS score ${resume}` : "No resume yet" },
                { key: "proof", label: "Proof", value: proof, weight: WEIGHTS.proof, hint: `${student.verified.length} of ${student.all.length} skills verified` },
                { key: "jobFit", label: "Job fit", value: jobFit, weight: WEIGHTS.jobFit, hint: top.length ? `Avg. of your top ${top.length} matches` : "No jobs yet" },
                { key: "activity", label: "Activity", value: activity, weight: WEIGHTS.activity, hint: `${applied} applied · ${count("Interview")} interviews` },
            ],
            nextAction: { ...actions[weakest], area: weakest },
        });
    } catch (err) {
        console.error("Readiness Error:", err);
        res.status(500).json({ success: false, message: err.message });
    }
};

module.exports = { getReadiness };
