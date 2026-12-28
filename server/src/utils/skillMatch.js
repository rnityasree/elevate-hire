// Shared skill-matching helpers for the Copilot, Debrief and employer views.
const Resume = require("../models/Resume");
const User = require("../models/User");
const { SKILL_ALIASES } = require("./skillExtractor");

const key = (s) => String(s || "").toLowerCase().replace(/[\s._-]/g, "");

// Common spellings of the same skill, plus every alias the resume reader knows
const ALIASES = {
    html5: "html", css3: "css", js: "javascript", es6: "javascript", ts: "typescript",
    reactjs: "react", expressjs: "express", mongo: "mongodb", postgres: "postgresql",
    tailwind: "tailwindcss", vuejs: "vue", nextjs: "next", golang: "go", node: "nodejs", angularjs: "angular",
    ml: "machinelearning", dl: "deeplearning", msexcel: "excel", microsoftexcel: "excel", advancedexcel: "excel",
    corejava: "java", advancedjava: "java", python3: "python", oracledatabase: "oracle",
};
SKILL_ALIASES.forEach(([name, ...others]) => {
    const target = ALIASES[key(name)] || key(name);
    others.forEach((o) => { if (!ALIASES[key(o)] && key(o) !== target) ALIASES[key(o)] = target; });
});

// "Node.js", "NodeJS", "node js" (and HTML5/HTML) all count as the same skill
const norm = (s) => ALIASES[key(s)] || key(s);

// Knowing the left skill means knowing the right one: a MySQL user meets a "SQL" requirement
const IMPLIES = {
    mysql: ["sql"], postgresql: ["sql"], sqlserver: ["sql"], sqlite: ["sql"], oracle: ["sql"],
    django: ["python"], flask: ["python"], fastapi: ["python"], pandas: ["python"], numpy: ["python"], scikitlearn: ["python"],
    springboot: ["java", "spring"], spring: ["java"], hibernate: ["java"],
    react: ["javascript"], next: ["react", "javascript"], redux: ["javascript"], express: ["nodejs", "javascript"], nodejs: ["javascript"],
    typescript: ["javascript"], jquery: ["javascript"], laravel: ["php"], bootstrap: ["css"], tailwindcss: ["css"],
    github: ["git"], gitlab: ["git"], tensorflow: ["machinelearning"], pytorch: ["machinelearning"], flutter: ["dart"],
};

/** Normalised skill set, including the skills they imply. */
function toSkillSet(names) {
    const set = new Set();
    [...names].forEach((n) => {
        const k = norm(n);
        if (!k) return;
        set.add(k);
        (IMPLIES[k] || []).forEach((i) => set.add(i));
    });
    return set;
}

/**
 * Collect every skill a student has: resume skills, profile skills and verified badges.
 */
async function getStudentSkills(userId) {
    const [resume, user] = await Promise.all([
        Resume.findOne({ user: userId }).sort({ createdAt: -1 }),
        User.findById(userId).select("name skills verifiedSkills githubUsername experienceYears"),
    ]);

    const claimed = new Map();
    (resume?.skills || []).forEach((s) => s && claimed.set(norm(s), String(s).trim()));
    (user?.skills || []).forEach((s) => s?.name && claimed.set(norm(s.name), s.name.trim()));

    const verified = (user?.verifiedSkills || []).map((v) => v.name);
    verified.forEach((v) => claimed.set(norm(v), v));

    return {
        user,
        resume,
        all: [...claimed.values()],
        allSet: toSkillSet(claimed.keys()),
        verified,
        verifiedSet: new Set(verified.map(norm)),
    };
}

/**
 * Score one job against a set of (normalised) skills.
 */
function matchJob(job, skillSet) {
    const required = (job.skills || []).filter(Boolean);
    const matched = required.filter((s) => skillSet.has(norm(s)));
    const missing = required.filter((s) => !skillSet.has(norm(s)));
    const percent = required.length ? Math.round((matched.length / required.length) * 100) : 0;
    return { matched, missing, percent };
}

/**
 * Across all jobs: which missing skill would help the student the most?
 * "unlocks" = jobs that would reach 70%+ match if the student learned that one skill.
 */
function computeSkillGaps(jobs, skillSet, limit = 5) {
    const gaps = new Map();

    jobs.forEach((job) => {
        const required = (job.skills || []).filter(Boolean);
        if (!required.length) return;
        const { matched, missing, percent } = matchJob(job, skillSet);

        missing.forEach((skill) => {
            const key = norm(skill);
            const entry = gaps.get(key) || { skill, missingIn: 0, unlocks: 0 };
            entry.missingIn += 1;
            const after = Math.round(((matched.length + 1) / required.length) * 100);
            if (percent < 70 && after >= 70) entry.unlocks += 1;
            gaps.set(key, entry);
        });
    });

    return [...gaps.values()]
        .sort((a, b) => b.unlocks - a.unlocks || b.missingIn - a.missingIn)
        .slice(0, limit);
}

module.exports = { norm, toSkillSet, getStudentSkills, matchJob, computeSkillGaps };
