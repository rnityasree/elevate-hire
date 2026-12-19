const express = require("express");
const jwt = require("jsonwebtoken");
const router = express.Router();
const { askGeminiJSON } = require("../utils/gemini");
const { getStudentSkills } = require("../utils/skillMatch");

// Detailed public roadmaps the student can open for the full picture
const ROADMAP_SH = {
    frontend: "Frontend Developer",
    backend: "Backend Developer",
    "full-stack": "Full Stack Developer",
    devops: "DevOps Engineer",
    "data-analyst": "Data Analyst",
    "ai-data-scientist": "AI / Data Scientist",
    "ai-engineer": "AI Engineer",
    "machine-learning": "Machine Learning Engineer",
    android: "Android Developer",
    ios: "iOS Developer",
    "cyber-security": "Cyber Security",
    "ux-design": "UX Designer",
    "product-manager": "Product Manager",
    "software-architect": "Software Architect",
    "qa": "QA Engineer",
    "blockchain": "Blockchain Developer",
    "game-developer": "Game Developer",
    "data-engineer": "Data Engineer",
    "mlops": "MLOps",
};

function guessSlug(role) {
    const r = role.toLowerCase();
    const rules = [
        [/full.?stack|mern|mean/, "full-stack"],
        [/front.?end|react|ui dev/, "frontend"],
        [/back.?end|node|api|java dev|spring/, "backend"],
        [/devops|cloud|sre|aws|azure/, "devops"],
        [/data analy|business analy|power bi|tableau/, "data-analyst"],
        [/data scien/, "ai-data-scientist"],
        [/data engineer/, "data-engineer"],
        [/ml ?ops/, "mlops"],
        [/machine learning|ml engineer/, "machine-learning"],
        [/\bai\b|llm|gen ?ai|prompt/, "ai-engineer"],
        [/android|kotlin/, "android"],
        [/ios|swift/, "ios"],
        [/security|cyber|pentest|soc/, "cyber-security"],
        [/ux|ui\/ux|designer/, "ux-design"],
        [/product manag/, "product-manager"],
        [/architect/, "software-architect"],
        [/\bqa\b|tester|testing/, "qa"],
        [/blockchain|web3/, "blockchain"],
        [/game/, "game-developer"],
    ];
    const hit = rules.find(([re]) => re.test(r));
    return hit ? hit[1] : null;
}

function linkFor(slug) {
    return slug && ROADMAP_SH[slug]
        ? { label: `Open the full ${ROADMAP_SH[slug]} roadmap`, url: `https://roadmap.sh/${slug}` }
        : { label: "Browse all detailed roadmaps", url: "https://roadmap.sh/roadmaps" };
}

// Logged-in students get a personalised roadmap; others still get a general one
function optionalUserId(req) {
    try {
        const token = req.headers.authorization?.split(" ")[1];
        return token ? jwt.verify(token, process.env.JWT_SECRET).id : null;
    } catch {
        return null;
    }
}

function staticRoadmap(targetRole, timeframe) {
    return {
        role: targetRole,
        timeframe: timeframe || "6 Months",
        overview: `Tailored pathway for ${targetRole}.`,
        alreadyHave: [],
        coreSkills: ["Data Structures & Algorithms", "Full Stack Architecture", "Cloud Infrastructure", "CI/CD Automation"],
        certifications: ["AWS Certified Developer – Associate", "MongoDB Certified Developer", "Meta Front-End Professional"],
        practicePlatforms: [
            { name: "LeetCode", focus: "Data Structures & Algorithms" },
            { name: "Frontend Mentor", focus: "Real-world UI Challenges" },
            { name: "SystemDesign.one", focus: "Scalable Architecture" },
        ],
        timeline: [
            { phase: "Phase 1: Core Fundamentals", duration: "Month 1", description: "Master core concepts and language fundamentals." },
            { phase: "Phase 2: Advanced Concepts", duration: "Month 2-3", description: "Build scalable microservices and databases." },
            { phase: "Phase 3: Production Projects", duration: "Month 4-5", description: "Deploy full-stack applications with CI/CD pipelines." },
            { phase: "Phase 4: Placement Prep", duration: "Month 6", description: "Practice mock interviews and algorithm challenges." },
        ],
    };
}

// @route   POST /api/roadmap/generate
// @desc    Generate a personalised career roadmap
router.post("/generate", async (req, res) => {
    const targetRole = String(req.body.targetRole || "").trim().slice(0, 80);
    const timeframe = String(req.body.timeframe || "6 Months").trim().slice(0, 30);

    if (!targetRole) {
        return res.status(400).json({ success: false, message: "Please specify a target career role." });
    }

    let skills = [];
    let verified = [];
    const userId = optionalUserId(req);
    if (userId) {
        try {
            const s = await getStudentSkills(userId);
            skills = s.all;
            verified = s.verified;
        } catch { /* continue without personalisation */ }
    }

    try {
        const ai = await askGeminiJSON(`
You are a senior career mentor for Indian engineering students.
Create a realistic roadmap to become a "${targetRole}" in ${timeframe}.

The student already has these skills: ${skills.join(", ") || "unknown (treat as a beginner)"}
Verified skills: ${verified.join(", ") || "none"}

Personalise it: don't make them re-learn what they have; focus phases on their gaps.
Pick the closest roadmap.sh slug from this list, or null if none fits: ${Object.keys(ROADMAP_SH).join(", ")}

Return JSON:
{
  "role": "${targetRole}",
  "timeframe": "${timeframe}",
  "overview": "2 sentences, mention what they already have and the main gap",
  "alreadyHave": ["skills from their list that matter for this role"],
  "coreSkills": ["5-7 skills they still need, most important first"],
  "certifications": ["2-3 respected, real certifications"],
  "practicePlatforms": [ { "name": "real platform", "focus": "what to practise there" } ],
  "timeline": [ { "phase": "Phase 1: ...", "duration": "Month 1", "description": "1-2 concrete sentences incl. a project idea" } ],
  "roadmapShSlug": "frontend"
}
Use exactly 4 timeline phases that fit inside ${timeframe}.`, { temperature: 0.5 });

        const slug = ROADMAP_SH[ai.roadmapShSlug] ? ai.roadmapShSlug : guessSlug(targetRole);
        return res.json({
            success: true,
            personalised: Boolean(userId && skills.length),
            data: { ...staticRoadmap(targetRole, timeframe), ...ai, externalLink: linkFor(slug) },
        });
    } catch (err) {
        console.error("Roadmap AI fallback:", err.message);
        return res.json({
            success: true,
            personalised: false,
            data: { ...staticRoadmap(targetRole, timeframe), externalLink: linkFor(guessSlug(targetRole)) },
        });
    }
});

module.exports = router;
