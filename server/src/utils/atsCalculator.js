// ATS score out of 100. Every point comes from something visible in the resume,
// and each part returns a tip so the student knows how to raise it. No AI call.

const VERBS = /\b(?:achieved|analy[sz]ed|architected|automated|boosted|built|collaborated|conducted|configured|coordinated|created|debugged|delivered|deployed|designed|developed|engineered|enhanced|established|executed|handled|implemented|improved|increased|integrated|launched|led|maintained|managed|mentored|migrated|monitored|optimi[sz]ed|organi[sz]ed|presented|reduced|refactored|resolved|scaled|secured|solved|streamlined|supervised|taught|tested|trained|won|wrote)\b/gi;

// Results such as "40%", "500+ users", "3 modules". Marks, years and phone numbers don't count.
const NUMBERS = /\b\d[\d,.]*\s*(?:%|\+|x\b|k\b|(?:users?|customers?|clients?|students?|members?|people|records?|requests?|hours?|days?|modules?|pages?|projects?|apis?|images?|lakhs?|ms|seconds?|minutes?|teams?|events?|guests?|orders?|transactions?|participants?)\b)/gi;

const step = (value, table) => (table.find(([min]) => value >= min) || [0, 0])[1];

function calculateATS({ text = "", skills = [], projects = [], education = [], certifications = [], experience = [], sections = new Set(), scanned = false }) {
    const words = (text.match(/[A-Za-z][A-Za-z+#.'-]*/g) || []).length;
    const verbs = new Set((text.match(VERBS) || []).map((v) => v.toLowerCase())).size;
    const results = text.split("\n").filter((l) => !/cgpa|gpa|percentage|marks|aggregate|puc|sslc|cbse|10th|12th/i.test(l)).join("\n").match(NUMBERS) || [];

    const hasEmail = /[\w.+-]+@[\w-]+\.[\w.]+/.test(text);
    const hasPhone = (text.match(/\+?\d[\d\s()-]{8,16}\d/g) || []).some((n) => { const d = n.replace(/\D/g, ""); return d.length >= 10 && d.length <= 13 && !/(?:19|20)\d\d\s*-\s*(?:19|20)\d\d/.test(n); });
    const hasLink = /linkedin|github\.com|portfolio|https?:\/\//i.test(text);

    const headingCount = ["skills", "education", "projects", "experience"].filter((k) => sections.has(k)).length;

    const parts = [
        {
            label: "Contact details", max: 10,
            points: (hasEmail ? 4 : 0) + (hasPhone ? 3 : 0) + (hasLink ? 3 : 0),
            tip: [!hasEmail && "email", !hasPhone && "phone number", !hasLink && "LinkedIn or GitHub link"].filter(Boolean),
            tipText: (missing) => `Add your ${missing.join(", ")}.`,
        },
        {
            label: "Clear sections", max: 15,
            points: step(headingCount, [[4, 15], [3, 13], [2, 9], [1, 4]]),
            tipText: () => "Use plain headings: Skills, Education, Projects, Experience.",
        },
        {
            label: "Skills", max: 25,
            points: step(skills.length, [[12, 25], [10, 23], [8, 20], [6, 16], [4, 11], [2, 6], [1, 3]]),
            tipText: () => "List more of the tools and languages you've actually used.",
        },
        {
            label: "Projects and experience", max: 20,
            points: Math.min(20, step(projects.length, [[3, 12], [2, 10], [1, 6]]) + step(experience.length, [[2, 12], [1, 10]])),
            tipText: () => (projects.length < 2 ? "Add at least two projects with a clear title each." : "Add an internship, freelance work or one more project."),
        },
        {
            label: "Education", max: 10,
            points: education.length ? 10 : 0,
            tipText: () => "Add your degree, college and year.",
        },
        {
            label: "Strong wording and results", max: 10,
            points: step(verbs, [[6, 5], [3, 3], [1, 1]]) + step(results.length, [[3, 5], [1, 3]]),
            tipText: () => "Start points with verbs like Built or Improved, and add numbers, such as \"cut load time by 40%\".",
        },
        {
            label: "Length and readability", max: 5,
            points: scanned ? 0 : words >= 150 && words <= 1100 ? 5 : words >= 80 ? 3 : 0,
            tipText: () => (scanned ? "This is a scanned PDF. Many hiring systems can't read scans, so export a PDF from Word or Google Docs if you can." : words > 1100 ? "Shorten it to one or two pages." : "Add more detail about your work."),
        },
        {
            label: "Certifications", max: 5,
            points: step(certifications.length, [[2, 5], [1, 3]]),
            tipText: () => "Add relevant certificates or courses.",
        },
    ];

    const breakdown = parts.map((p) => ({
        label: p.label,
        points: p.points,
        max: p.max,
        tip: p.points >= p.max ? "" : p.tipText(p.tip || []),
    }));

    return { score: breakdown.reduce((sum, p) => sum + p.points, 0), breakdown };
}

module.exports = calculateATS;
