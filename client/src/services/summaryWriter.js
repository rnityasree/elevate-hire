// Writes a professional summary using only what the student has entered. It never adds claims of its own.

const has = (skills, re) => skills.filter((s) => re.test(s));

const FRONT = /^(react|next\.js|angular|vue\.js|svelte|html|css|tailwind css|bootstrap|redux|material ui|mui)$/i;
const BACK = /^(node\.js|express|django|flask|fastapi|spring boot|spring|\.net|laravel|nestjs|php|hibernate|go)$/i;
const TRACKS = [
  ["machine learning engineer", /^(tensorflow|pytorch|keras|machine learning|deep learning|computer vision|nlp|scikit-learn|opencv)$/i, 2],
  ["data analyst", /^(power bi|tableau|excel|pandas|numpy|statistics|data analysis|data visualization|sql|r)$/i, 3],
  ["DevOps engineer", /^(docker|kubernetes|terraform|jenkins|ansible|ci\/cd|aws|azure|gcp|linux|prometheus|grafana)$/i, 4],
  ["mobile app developer", /^(android|kotlin|swift|ios|flutter|react native|jetpack compose|dart)$/i, 2],
  ["cyber security analyst", /^(cyber security|wireshark|kali linux|burp suite|nmap|ethical hacking|penetration testing)$/i, 2],
  ["QA engineer", /^(selenium|testng|appium|manual testing|automation testing|junit|cypress)$/i, 2],
  ["UI/UX designer", /^(figma|adobe xd|ui\/ux design|photoshop)$/i, 2],
];

function trackOf(skills) {
  const front = has(skills, FRONT).length;
  const back = has(skills, BACK).length;
  const options = TRACKS.map(([role, re, need]) => ({ role, n: has(skills, re).length, need })).filter((t) => t.n >= t.need);
  if (front && back) options.push({ role: "full stack developer", n: front + back });
  else if (front >= 2) options.push({ role: "frontend developer", n: front });
  else if (back >= 1) options.push({ role: "backend developer", n: back + 1 });
  options.sort((a, b) => b.n - a.n);
  return options[0]?.role || "";
}

const list = (items) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`);
const article = (phrase) => (/^(?:[aeiou]|M\.|MCA|MBA|MSc)/i.test(phrase) && !/^u[xi]?\b/i.test(phrase) ? "an" : "a");
const MONTH = "(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\\.?";

// "Software Intern - Nimbus Labs Jun 2025 - Aug 2025" -> "Software Intern at Nimbus Labs"
function roleOf(line = "") {
  const text = line
    .replace(new RegExp(`[\\s,(|–-]*(?:${MONTH}\\s*)?(?:19|20)\\d{2}.*$`, "i"), "")
    .replace(/[\s,|–-]+$/, "");
  const [role, place] = text.split(/\s+[-–|@]\s+|\s+at\s+|,\s+/);
  return role && role.length < 60 ? (place ? `${role} at ${place}` : role) : "";
}

// "B.E. in Computer Science, MSRIT, 2022 - 2026" -> { subject: "Computer Science", studying: true }
function studyOf(lines = []) {
  const line = lines.find((l) => /b\.?\s?(?:e|tech|sc|com|a)\b|bca|bba|mca|mba|m\.?\s?(?:e|tech|sc)\b|bachelor|master|diploma/i.test(l));
  if (!line) return null;
  const years = (line.match(/(?:19|20)\d{2}/g) || []).map(Number);
  const subject = line.match(/computer science(?: and engineering)?|information (?:technology|science)|electronics and communication|artificial intelligence|data science|mechanical|civil|electrical|statistics|mathematics|commerce|computer (?:applications|engineering)|\bBCA\b|\bMCA\b|\bCSE\b/i);
  if (!subject) return null;
  return { subject: subject[0], studying: years.length > 0 && Math.max(...years) > new Date().getFullYear() };
}

export function writeSummary({ skills = [], projects = [], experience = [], education = [] }, version = 0) {
  if (!skills.length && !projects.length && !experience.length) return "";

  const track = trackOf(skills);
  const study = studyOf(education);
  const v = version % 3;

  // Lead with the skills that matter for the role
  const relevant = track.match(/full stack/) ? [...has(skills, FRONT), ...has(skills, BACK)]
    : track.match(/frontend/) ? has(skills, FRONT)
    : track.match(/backend/) ? has(skills, BACK)
    : has(skills, TRACKS.find(([r]) => r === track)?.[1] || /$^/);
  const basics = /^(html|css|bootstrap|tailwind css|git|excel|data analysis|data visualization)$/i;
  const ordered = [...new Set([...relevant, ...skills])];
  const top = [...ordered.filter((s) => !basics.test(s)), ...ordered.filter((s) => basics.test(s))].slice(0, 5);

  const background = study ? `${study.subject} ${study.studying ? "student" : "graduate"}` : "";
  const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  const who = background && track ? `${background} and aspiring ${track}` : background || (track ? `aspiring ${track}` : "motivated professional");

  const withSkills = top.length
    ? [` with hands-on skills in ${list(top)}`, ` skilled in ${list(top)}`, ` who works with ${list(top)}`][v]
    : "";
  const sentences = [`${cap(who)}${withSkills}.`];

  const role = roleOf(experience[0]);
  if (role) sentences.push([`Gained practical experience as ${article(role)} ${role}.`, `Worked as ${article(role)} ${role}.`, `Brings practical experience as ${article(role)} ${role}.`][v]);

  if (projects.length) {
    const named = list(projects.slice(0, 2));
    sentences.push([`Built projects including ${named}.`, `Projects include ${named}.`, `Turned ideas into working projects such as ${named}.`][v]);
  }

  const target = track ? `${article(track)} ${track} role` : "a role";
  sentences.push([`Looking for ${target} to keep learning and contribute from day one.`, `Seeking ${target} to apply these skills to real problems.`, `Ready to grow in ${target} within a collaborative team.`][v]);

  return sentences.join(" ");
}
