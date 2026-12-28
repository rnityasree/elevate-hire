// Measures how well the resume reader and job matching work.  Run:  npm run eval
// Needs no internet, database or Gemini key.
const { parseResume } = require("../src/utils/resumeParser");
const { norm, toSkillSet, matchJob } = require("../src/utils/skillMatch");
const { resumes: fresh, practice, jobs } = require("./testset");

const FIT = 70; // same cut-off the app uses for a strong (green) match
const pct = (n) => `${(n * 100).toFixed(1)}%`;

function scores({ tp, fp, fn, tn }) {
    const precision = tp / (tp + fp || 1);
    const recall = tp / (tp + fn || 1);
    return {
        accuracy: tn === undefined ? "n/a" : pct((tp + tn) / (tp + fp + fn + tn)),
        precision: pct(precision), recall: pct(recall), f1: pct((2 * precision * recall) / (precision + recall || 1)),
        counts: `right ${tp}, wrong ${fp}, missed ${fn}${tn === undefined ? "" : `, correctly rejected ${tn}`}`,
    };
}

function evaluate(getSkills, getProjects, toSet = toSkillSet, show = false, resumes = fresh) {
    const skill = { tp: 0, fp: 0, fn: 0 };
    const project = { tp: 0, fp: 0, fn: 0 };
    const fit = { tp: 0, fp: 0, fn: 0, tn: 0 };
    const compare = (found, truth, tally, label, who) => {
        found.forEach((x) => { if (truth.has(x)) tally.tp += 1; else { tally.fp += 1; if (show) console.log(`  ${who}: wrong ${label} "${x}"`); } });
        truth.forEach((x) => { if (!found.has(x)) { tally.fn += 1; if (show) console.log(`  ${who}: missed ${label} "${x}"`); } });
    };

    resumes.forEach((r) => {
        const who = r.text.split("\n")[0].split(" - ")[0];
        const labels = [...r.skills, ...(r.extra || [])];
        const found = getSkills(r.text);
        compare(new Set(found.map(norm)), new Set(labels.map(norm)), skill, "skill", who);
        compare(new Set(getProjects(r.text).map(norm)), new Set(r.projects.map(norm)), project, "project", who);

        const truthSet = toSkillSet(labels);
        const foundSet = toSet(found);
        jobs.forEach(([, required]) => {
            const should = matchJob({ skills: required }, truthSet).percent >= FIT;
            const does = matchJob({ skills: required }, foundSet).percent >= FIT;
            fit[should ? (does ? "tp" : "fn") : does ? "fp" : "tn"] += 1;
        });
    });
    return { "Finding skills": scores(skill), "Finding projects": scores(project), "Student fits job": scores(fit) };
}

module.exports = { evaluate };

if (require.main === module) {
    const cache = new Map();
    const read = (t) => cache.get(t) || cache.set(t, parseResume(t)).get(t);
    const report = (title, set) => {
        console.log(`\n${title}: ${set.length} resumes x ${jobs.length} jobs = ${set.length * jobs.length} pairs`);
        console.table(evaluate((t) => read(t).skills, (t) => read(t).projects, toSkillSet, true, set));
    };
    report("PRACTICE SET (used while improving the rules, so not a fair score)", practice);
    report("FAIR TEST SET (never used to improve the rules)", fresh);
}
