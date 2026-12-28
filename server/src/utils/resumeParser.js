// Reads a resume's text and pulls out skills, projects, education, certifications and experience.
// Works from the resume's own headings, so nothing is tied to one person's resume. No AI call.
const extractSkills = require("./skillExtractor");
const calculateATS = require("./atsCalculator");

// Raise this number after changing the rules: saved resumes are then re-read when the server starts
const PARSER_VERSION = 3;

const HEADINGS = {
    skills: /^(?:(?:technical|key|core|professional|soft|other|relevant|it|computer)\s+)*(?:skills?|skill\s*set|competenc(?:y|ies)|technologies|tech\s+stack|tools(?:\s+(?:and|&)\s+technologies)?)(?:\s*(?:and|&|\/)\s*(?:tools|technologies|expertise|interests|abilities|competencies|frameworks))?$/i,
    projects: /^(?:(?:academic|personal|key|major|minor|mini|notable|relevant|selected|college|technical|recent|final\s+year|side)\s+)*(?:(?:and|&)\s+)?projects?(?:\s+(?:work|experience|undertaken|details|done|completed))?$/i,
    education: /^(?:education(?:al)?|academics?|academic\s+(?:background|details|qualifications?|profile|record)|education(?:al)?\s+(?:background|details|qualifications?)|qualifications?|scholastic\s+record)(?:\s*(?:and|&)\s*(?:qualifications?|training|certifications?))?$/i,
    certifications: /^(?:(?:professional|technical|online|relevant)\s+)?(?:certifications?|certificates?|licenses?|courses?|trainings?)(?:\s*(?:and|&|\/)\s*(?:certifications?|certificates?|courses?|trainings?|workshops?|achievements?|licenses?|awards?))*(?:\s+(?:completed|done))?$/i,
    experience: /^(?:(?:professional|work|industry|relevant|industrial|internship|employment|job)\s+)*(?:experiences?|internships?|employment|work\s+history|employment\s+history|career\s+history)(?:\s*(?:and|&|\/)\s*(?:internships?|training|experience))?(?:\s+(?:details|history|summary))?$/i,
    other: /^(?:(?:career|professional)\s+)?(?:objective|summary|profile|about(?:\s+me)?|achievements?|awards?|honou?rs|accomplishments|extra[\s-]*curricular(?:\s+activities)?|co[\s-]*curricular(?:\s+activities)?|activities|interests|hobbies|languages(?:\s+known)?|references?|declaration|personal\s+(?:details|information|profile|strengths)|strengths|publications?|volunteer(?:ing)?(?:\s+experience)?|leadership|positions?\s+of\s+responsibility|contact(?:\s+(?:details|information|me))?|workshops?|responsibilities|patents?|research)(?:\s*(?:and|&)\s*[a-z\s-]{3,30})?$/i,
};

const BULLET = /^\s*(?:[•●▪■◦‣∙·○➢➤►✓✔❖*]|[-–—](?=\s)|\(?\d{1,2}[.)](?=\s))\s*/;
const DATE = /\b(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s*['’]?\d{2,4}|(?:19|20)\d{2}|present|ongoing|current)\b/i;
const ACTION = /^(?:achiev|administ|analy[sz]|architect|assist|automat|boost|buil[dt]|collaborat|conduct|configur|contribut|coordinat|creat|cut|debug|deliver|deploy|design|develop|document|enabl|engineer(?:ed|ing)|enhanc|ensur|establish|evaluat|execut|fix|gain|generat|handl|help|implement|improv|increas|integrat|launch|lead(?!er)|led\b|learn|maintain|manag(?!er)|mentor(?:ed|ing)|migrat|monitor|optimi[sz]|organi[sz]|participat|perform|prepar|present(?:ed|ing)|produc|provid|publish|reduc|refactor|research(?!er)|resolv|scal|secur(?:ed|ing)|solv|streamlin|support|taught|test(?:ed|ing)|train(?:ed|ing)|us(?:ed|ing)|utili[sz]|work(?:ed|ing)|wrote|writ)/i;
const LABEL = /^(?:tech(?:nolog(?:y|ies))?(?:\s*stack)?|tech\s+used|technologies\s+used|tools?(?:\s+used)?|stack|github|git\s*hub|link|live(?:\s+demo)?|demo|url|role|duration|team(?:\s+size)?|description|features?|responsibilit(?:y|ies)|skills?|languages?|environment|platform|frontend|backend|database)\s*(?:used)?\s*[:\-–]/i;
const DEGREE = /(?:\bbachelor|\bmaster(?:s|'s)?\s+(?:of|in)\b|\bb\.?\s?tech\b|\bm\.?\s?tech\b|\bb\.\s?e\b\.?|\bm\.\s?e\b\.?|\bb\.?\s?sc\b|\bm\.?\s?sc\b|\bb\.?\s?com\b|\bm\.?\s?com\b|\bbca\b|\bmca\b|\bbba\b|\bmba\b|\bph\.?\s?d\b|\bdiploma\b|\bpuc?\b|\bpre[\s-]?university\b|\bintermediate\b(?=.*(?:board|college|%|\d{4}))|\bhigher\s+secondary\b|\bsenior\s+secondary\b|\bsecondary\s+school\b|\bhsc\b|\bsslc\b|\bssc\b|\bcbse\b|\bicse\b|\b(?:10|12)\s?th\b|\bclass\s+(?:x|xii|10|12)\b|\bxii\b|\bxth\b|\bmatriculation\b)/i;
const DEGREE_CAPS = /\b(?:BE|ME|BS|MS|BA|MA)\b(?=\s*(?:[-–,(:]|in\b|of\b|[A-Z]))/;
const ROLE = /\b(?:intern(?:ship)?|trainee|apprentice|engineer|developer|analyst|designer|manager|consultant|associate|executive|assistant|administrator|architect|tester|lead|officer|specialist|programmer|scientist|researcher|teacher|lecturer|tutor|receptionist|accountant|coordinator|freelancer?|technician|supervisor|nurse|recruiter|representative)\b/i;
const CERT = /\b(?:certified|certifications?|certificate|nptel|coursera|udemy|edx|hackerrank|infosys\s+springboard|great\s+learning|simplilearn|linkedin\s+learning|swayam)\b/i;

const clean = (s) => s.replace(BULLET, "").replace(/\s+/g, " ").trim();
const cap = (s, n) => (s.length > n ? `${s.slice(0, n - 1).trim()}…` : s);
const uniq = (list) => {
    const seen = new Set();
    return list.filter((s) => {
        const k = s.toLowerCase().replace(/[^a-z0-9]/g, "");
        if (!k || seen.has(k)) return false;
        seen.add(k);
        return true;
    });
};

function headingOf(line) {
    // Designers often space headings out: "P R O J E C T S"
    let t = line.replace(BULLET, "").trim();
    if (/^(?:[A-Za-z&]\s){3,}[A-Za-z]$/.test(t)) t = t.replace(/\s/g, "");
    if (t.length > 60) return null;

    const bare = t.replace(/^[^A-Za-z]+|[^A-Za-z)]+$/g, "").trim();
    for (const [key, re] of Object.entries(HEADINGS)) if (re.test(bare)) return { key, rest: "" };
    return null;
}

function inlineHeadingOf(line) {
    // "Skills: Java, Python" on one line
    const m = line.replace(BULLET, "").match(/^([A-Za-z][A-Za-z &/]{2,40}?)\s*:\s*(\S.*)$/);
    if (!m) return null;
    for (const [key, re] of Object.entries(HEADINGS)) if (re.test(m[1].trim())) return { key, rest: m[2] };
    return null;
}

function splitSections(text) {
    const sections = { top: [], skills: [], projects: [], education: [], certifications: [], experience: [], other: [] };
    const found = new Set();
    let current = "top";

    text.split("\n").forEach((raw) => {
        const line = raw.trim();
        if (!line) return sections[current].push("");

        const plain = headingOf(line);
        const inline = plain ? null : inlineHeadingOf(line);
        // Inside a project, "Technologies: React" describes that project; it isn't a new section
        const skip = inline && ["projects", "experience"].includes(current) && ["skills", "other"].includes(inline.key) && LABEL.test(line);
        const h = plain || (skip ? null : inline);
        if (h) {
            current = h.key;
            found.add(h.key);
            if (h.rest) sections[current].push(h.rest);
            return undefined;
        }
        return sections[current].push(line);
    });

    return { sections, found };
}

// "Campus Navigator | React, Node.js   Jan 2024" -> "Campus Navigator"
function titleOf(line) {
    let t = clean(line).replace(/^(?:project\s*(?:title|name|\d+)?\s*[:\-–.]\s*)/i, "");
    t = t.replace(/\s*[([](?=[^)\]]*(?:,|\d{4}|github|link|demo|live|react|node|java|python))[^)\]]*[)\]]?.*$/i, "");
    t = t.replace(/\s*\([^)]*\)\s*$/, "");
    t = t.split(/\s+[|–—•]\s*|\s*\|\s*|\s+-\s+|:\s+|\t+|\s{3,}/)[0];
    t = t.replace(new RegExp(`[\\s,(]*${DATE.source}.*$`, "i"), "").replace(/https?:\S+/g, "");
    return t.replace(/\s*\([^)]*\)\s*$/, "").replace(/[\s,.;:–—-]+$/, "").trim();
}

function looksLikeTitle(name) {
    const words = name.split(/\s+/);
    return name.length >= 3 && words.length <= 10 && /^[A-Z0-9"“']/.test(name) && /[A-Za-z]{2}/.test(name) && !ACTION.test(name) && !LABEL.test(`${name}:`);
}

function findProjects(lines, text) {
    const rows = lines.filter(Boolean);
    const plain = [];
    const bulleted = [];

    rows.forEach((line, i) => {
        if (LABEL.test(clean(line)) || /^https?:/i.test(line)) return;
        const name = titleOf(line);
        if (!looksLikeTitle(name)) return;

        if (BULLET.test(line)) {
            bulleted.push(name);
            return;
        }
        // A wrapped sentence continues the line before it; a title doesn't
        const prev = rows[i - 1];
        const next = rows[i + 1];
        const full = clean(line);
        const separated = name.length < full.length && /[|–—:(]|\s-\s|\d{4}/.test(full);
        const prevEnded = !prev || /[.!?:)]$/.test(prev) || prev.length < 60 || LABEL.test(clean(prev));
        const startsBlock = !next || BULLET.test(next) || LABEL.test(clean(next)) || ACTION.test(next) || /^(?:a|an|the|this|it)\s/i.test(next);
        // Text wrapped from a bullet above: only accept it if it's written Like A Title
        const wordsIn = name.split(" ").filter((w) => w.length > 3);
        const titleCase = wordsIn.filter((w) => /^[A-Z0-9]/.test(w)).length >= wordsIn.length * 0.7;
        if (prev && BULLET.test(prev) && !separated && !titleCase) return;
        const isSentence = /[.!?]$/.test(full) && !separated;
        if (!isSentence && (prevEnded || (titleCase && (separated || (next && BULLET.test(next))))) && (separated || startsBlock || full.split(" ").length <= 6)) plain.push(name);
    });

    let names = plain.length ? plain : bulleted;
    if (!rows.length) {
        names = [...text.matchAll(/(?:^|\n)\s*(?:[•*-]\s*)?project\s*(?:title|name|\d+)?\s*[:\-–]\s*([^\n]+)/gi)].map((m) => titleOf(m[1])).filter(looksLikeTitle);
    }
    return uniq(names).slice(0, 8).map((n) => cap(n, 90));
}

function findEducation(lines, text) {
    const isDegree = (l) => DEGREE.test(l) || DEGREE_CAPS.test(l);
    const pool = lines.filter(Boolean);
    let hits = pool.filter(isDegree);
    if (!hits.length) hits = text.split("\n").filter((l) => l.length < 160 && DEGREE.test(l) && !CERT.test(l));
    if (!hits.length) hits = pool.filter((l) => /\b(?:university|college|institute|school)\b/i.test(l));
    return uniq(hits.map(clean)).slice(0, 5).map((s) => cap(s, 120));
}

function findCertifications(lines, text) {
    let hits = lines.filter(Boolean).map(clean).filter((l) => l.length >= 4 && !/^https?:/i.test(l) && /^[A-Z0-9"“]/.test(l) && !new RegExp(`^(?:issued|${DATE.source})\\b`, "i").test(l));
    if (!hits.length) hits = text.split("\n").map(clean).filter((l) => l.length < 140 && CERT.test(l) && !headingOf(l));
    return uniq(hits).slice(0, 10).map((s) => cap(s, 110));
}

function findExperience(lines, text) {
    const rows = lines.filter(Boolean);
    let hits = rows.filter((l) => !BULLET.test(l) && !ACTION.test(clean(l)) && l.length < 130 && !/[.]$/.test(l) && (ROLE.test(l) || (DATE.test(l) && /[A-Za-z]{4}/.test(l.replace(new RegExp(DATE.source, "gi"), "")))));
    if (!hits.length) hits = rows.filter((l) => ROLE.test(l) && !/\bfresher\b/i.test(l));
    if (!rows.length) hits = text.split("\n").filter((l) => l.length < 130 && /\b(?:internship|intern)\b/i.test(l) && !/looking|seeking|objective/i.test(l));
    return uniq(hits.map(clean)).slice(0, 6).map((s) => cap(s, 120));
}

function normaliseText(raw) {
    return String(raw || "")
        .replace(/\r/g, "")
        .replace(/^\s*--\s*\d+\s+of\s+\d+\s*--\s*$/gm, "") // page markers added by pdf-parse
        .replace(/^\s*(?:scanned\s+(?:by|with)\s+\w+|page\s+\d+(?:\s+of\s+\d+)?)\s*$/gim, "")
        .replace(/ﬁ/g, "fi").replace(/ﬂ/g, "fl").replace(/[\u200b\ufeff]/g, "")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
}

function parseResume(rawText, { scanned = false } = {}) {
    const text = normaliseText(rawText);
    const { sections, found } = splitSections(text);

    const result = {
        skills: extractSkills(text),
        projects: findProjects(sections.projects, text),
        education: findEducation(sections.education, text),
        certifications: findCertifications(sections.certifications, text),
        experience: findExperience(sections.experience, text),
    };

    const ats = calculateATS({ ...result, text, sections: found, scanned });
    return { ...result, atsScore: ats.score, atsBreakdown: ats.breakdown, extractedText: text, parserVersion: PARSER_VERSION };
}

module.exports = { parseResume, normaliseText, PARSER_VERSION };
