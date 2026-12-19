const axios = require("axios");
const User = require("../models/User");
const SkillChallenge = require("../models/SkillChallenge");
const { askGeminiJSON } = require("../utils/gemini");
const { norm, getStudentSkills } = require("../utils/skillMatch");

const QUESTION_COUNT = 5;
const PASS_MARK = 4; // 4 out of 5 to earn the badge
const TIME_LIMIT_SEC = 300; // 5 minutes

// Add or upgrade a badge on the user
function upsertBadge(user, badge) {
    const existing = user.verifiedSkills.find((v) => norm(v.name) === norm(badge.name));
    if (existing) {
        // Keep the strongest proof: quiz score wins ties, newer evidence replaces older
        if (badge.method === "github" && existing.method === "quiz") {
            existing.evidence = existing.evidence || badge.evidence;
        } else {
            Object.assign(existing, badge, { verifiedAt: new Date() });
        }
    } else {
        user.verifiedSkills.push({ ...badge, verifiedAt: new Date() });
    }
}

// ============================================
// GET /api/passport  -> skills + badges
// ============================================
const getPassport = async (req, res) => {
    try {
        const { user, all, verifiedSet } = await getStudentSkills(req.user.id);
        if (!user) return res.status(404).json({ success: false, message: "User not found" });

        const skills = all.map((name) => {
            const badge = user.verifiedSkills.find((v) => norm(v.name) === norm(name));
            return {
                name,
                verified: verifiedSet.has(norm(name)),
                method: badge?.method || null,
                score: badge?.score ?? null,
                evidence: badge?.evidence || "",
                verifiedAt: badge?.verifiedAt || null,
            };
        });

        skills.sort((a, b) => Number(b.verified) - Number(a.verified) || a.name.localeCompare(b.name));

        const verifiedCount = skills.filter((s) => s.verified).length;

        res.json({
            success: true,
            name: user.name,
            githubUsername: user.githubUsername || "",
            skills,
            verifiedCount,
            trustScore: skills.length ? Math.round((verifiedCount / skills.length) * 100) : 0,
        });
    } catch (err) {
        console.error("Passport Error:", err);
        res.status(500).json({ success: false, message: err.message });
    }
};

// ============================================
// POST /api/passport/challenge/start  { skill, difficulty }
// ============================================
const startChallenge = async (req, res) => {
    try {
        const skill = String(req.body.skill || "").trim();
        const difficulty = ["beginner", "intermediate", "advanced"].includes(req.body.difficulty)
            ? req.body.difficulty
            : "intermediate";

        if (!skill) return res.status(400).json({ success: false, message: "Skill is required" });

        const prompt = `
You are writing a short skill verification test for a hiring platform.

Skill: ${skill}
Difficulty: ${difficulty}

Write exactly ${QUESTION_COUNT} multiple-choice questions that test PRACTICAL, hands-on knowledge of ${skill}
(not trivia or history). Mix concept questions with "what does this code/command do" questions where it makes sense.
Each question has exactly 4 options and exactly one correct answer. Vary which option is correct.
Keep each question under 45 words. Code snippets may use \\n for new lines.

Return JSON in this exact shape:
{
  "questions": [
    { "question": "...", "options": ["...", "...", "...", "..."], "answerIndex": 0, "explanation": "one sentence on why" }
  ]
}`;

        const ai = await askGeminiJSON(prompt, { temperature: 0.9 });

        const questions = (ai.questions || [])
            .filter((q) => q && q.question && Array.isArray(q.options) && q.options.length === 4)
            .slice(0, QUESTION_COUNT)
            .map((q) => ({
                question: String(q.question),
                options: q.options.map(String),
                answerIndex: Math.min(3, Math.max(0, Number(q.answerIndex) || 0)),
                explanation: String(q.explanation || ""),
            }));

        if (questions.length < QUESTION_COUNT) {
            return res.status(502).json({ success: false, message: "Could not generate the challenge. Please try again." });
        }

        const challenge = await SkillChallenge.create({
            user: req.user.id,
            skill,
            difficulty,
            questions,
            expiresAt: new Date(Date.now() + (TIME_LIMIT_SEC + 30) * 1000),
        });

        res.json({
            success: true,
            challengeId: challenge._id,
            skill,
            difficulty,
            timeLimitSec: TIME_LIMIT_SEC,
            passMark: PASS_MARK,
            questions: questions.map((q) => ({ question: q.question, options: q.options })),
        });
    } catch (err) {
        console.error("Start Challenge Error:", err);
        res.status(500).json({ success: false, message: "AI challenge generation failed. Check your GEMINI_API_KEY." });
    }
};

// ============================================
// POST /api/passport/challenge/submit  { challengeId, answers: [0..3] }
// ============================================
const submitChallenge = async (req, res) => {
    try {
        const { challengeId, answers = [] } = req.body;

        const challenge = await SkillChallenge.findOne({ _id: challengeId, user: req.user.id });
        if (!challenge) return res.status(404).json({ success: false, message: "Challenge not found" });
        if (challenge.status !== "active") {
            return res.status(400).json({ success: false, message: "This challenge was already submitted" });
        }

        const timedOut = Date.now() > challenge.expiresAt.getTime();

        const review = challenge.questions.map((q, i) => ({
            question: q.question,
            options: q.options,
            yourAnswer: Number.isInteger(answers[i]) ? answers[i] : null,
            correctAnswer: q.answerIndex,
            correct: answers[i] === q.answerIndex,
            explanation: q.explanation,
        }));

        const score = timedOut ? 0 : review.filter((r) => r.correct).length;
        const passed = score >= PASS_MARK;

        challenge.status = passed ? "passed" : "failed";
        challenge.score = score;
        await challenge.save();

        if (passed) {
            const user = await User.findById(req.user.id);
            upsertBadge(user, {
                name: challenge.skill,
                method: "quiz",
                score: Math.round((score / QUESTION_COUNT) * 100),
                evidence: `Passed ${challenge.difficulty} challenge (${score}/${QUESTION_COUNT})`,
            });
            await user.save();
        }

        res.json({
            success: true,
            passed,
            timedOut,
            score,
            total: QUESTION_COUNT,
            skill: challenge.skill,
            review,
        });
    } catch (err) {
        console.error("Submit Challenge Error:", err);
        res.status(500).json({ success: false, message: err.message });
    }
};

// ============================================
// POST /api/passport/github  { username }
// Reads public repos and verifies claimed skills with code evidence.
// ============================================
const verifyGithub = async (req, res) => {
    try {
        const username = String(req.body.username || "").trim().replace(/^@/, "");
        if (!/^[a-zA-Z0-9-]{1,39}$/.test(username)) {
            return res.status(400).json({ success: false, message: "Enter a valid GitHub username" });
        }

        const headers = { "User-Agent": "ElevateHire", Accept: "application/vnd.github+json" };
        if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

        let repos;
        try {
            const gh = await axios.get(
                `https://api.github.com/users/${username}/repos?per_page=100&sort=updated`,
                { headers, timeout: 15000 }
            );
            repos = gh.data;
        } catch (e) {
            const status = e.response?.status;
            const message =
                status === 404 ? "GitHub user not found" :
                status === 403 ? "GitHub rate limit reached. Try again in a few minutes." :
                "Could not reach GitHub";
            return res.status(400).json({ success: false, message });
        }

        const ownRepos = repos
            .filter((r) => !r.fork)
            .slice(0, 30)
            .map((r) => ({
                name: r.name,
                language: r.language,
                description: r.description || "",
                topics: r.topics || [],
                stars: r.stargazers_count,
                updated: r.pushed_at,
            }));

        if (!ownRepos.length) {
            return res.status(400).json({ success: false, message: "No public (non-fork) repositories found" });
        }

        const { user, all } = await getStudentSkills(req.user.id);

        let result;
        try {
            result = await askGeminiJSON(`
You verify a student's claimed skills using evidence from their public GitHub repositories.

Claimed skills: ${JSON.stringify(all)}

Repositories (name, main language, description, topics, stars, last push):
${JSON.stringify(ownRepos)}

Rules:
- Only mark a claimed skill as verified if the repos give real evidence (language, topics, or a clear description).
- "confidence" is "high" if 2+ repos show it, "medium" if 1 repo shows it.
- Also list up to 5 skills clearly shown in the repos that are NOT in the claimed list.
- Evidence must be one short sentence naming the repos.

Return JSON:
{
  "verified": [ { "skill": "React", "confidence": "high", "evidence": "Used in portfolio-site and task-app", "repos": ["portfolio-site", "task-app"] } ],
  "discovered": [ { "skill": "Docker", "evidence": "Dockerfile project infra-lab" } ],
  "summary": "one or two sentences about this developer's GitHub profile"
}`, { temperature: 0.2 });
        } catch {
            // Fallback without AI: match repo languages/topics to claimed skills
            const byKey = new Map();
            ownRepos.forEach((r) => {
                [r.language, ...r.topics].filter(Boolean).forEach((t) => {
                    const k = norm(t);
                    byKey.set(k, [...(byKey.get(k) || []), r.name]);
                });
            });
            result = {
                verified: all
                    .filter((s) => byKey.has(norm(s)))
                    .map((s) => ({
                        skill: s,
                        confidence: byKey.get(norm(s)).length > 1 ? "high" : "medium",
                        evidence: `Found in ${byKey.get(norm(s)).slice(0, 3).join(", ")}`,
                        repos: byKey.get(norm(s)),
                    })),
                discovered: [],
                summary: `${ownRepos.length} public repositories analysed.`,
            };
        }

        const verified = (result.verified || []).filter(
            (v) => v?.skill && ["high", "medium"].includes(v.confidence)
        );

        user.githubUsername = username;
        verified.forEach((v) =>
            upsertBadge(user, {
                name: v.skill,
                method: "github",
                score: v.confidence === "high" ? 90 : 70,
                evidence: `GitHub: ${v.evidence}`,
            })
        );
        await user.save();

        res.json({
            success: true,
            username,
            reposAnalysed: ownRepos.length,
            verified,
            discovered: result.discovered || [],
            summary: result.summary || "",
        });
    } catch (err) {
        console.error("GitHub Verify Error:", err);
        res.status(500).json({ success: false, message: err.message });
    }
};

module.exports = { getPassport, startChallenge, submitChallenge, verifyGithub };
