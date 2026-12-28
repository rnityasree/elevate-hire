// Finds skills in resume text using a dictionary of whole-word patterns.
// No AI call. To teach it a new skill, add one line to SKILLS.
//
//   "Name"                        -> matches the name itself, any case
//   ["Name", "alias", ...]        -> also matches the other spellings
//   { name, cased, any }          -> for names that are also normal English words
//        cased: only counted with this exact casing ("React", not "react to")
//        list:  only counted inside a list, like "Java, C, Python"
//        any:   safe spellings, any case

const SKILLS = [
    // Languages
    "Java", "Python", "JavaScript", ["TypeScript"], "Kotlin", "PHP", "MATLAB", "Perl", "Haskell", "Solidity",
    ["C++", "cpp"], ["C#", "c sharp", "csharp"], "Objective-C", "VBA", ["Shell Scripting", "bash", "shell script", "bash scripting"],
    { name: "C", list: ["C"], any: ["c programming", "c language", "embedded c", "c and c++", "c++ and c"] },
    { name: "R", list: ["R"], any: ["r programming", "rstudio", "r studio"] },
    { name: "Go", list: ["Go"], any: ["golang"] },
    { name: "Swift", cased: ["Swift"], any: ["swiftui"] },
    { name: "Ruby", cased: ["Ruby"], any: ["ruby on rails"] },
    { name: "Rust", cased: ["Rust"] },
    { name: "Scala", cased: ["Scala"] },
    { name: "Dart", cased: ["Dart"] },

    // Frontend
    ["HTML", "html5"], ["CSS", "css3"], ["Sass", "scss"], "Bootstrap", ["Tailwind CSS", "tailwind", "tailwindcss"],
    { name: "React", cased: ["React", "REACT"], any: ["react.js", "reactjs", "react js"] },
    "React Native", ["Redux", "redux toolkit"], ["Next.js", "nextjs", "next js"], ["Vue.js", "vuejs", "vue"],
    { name: "Angular", cased: ["Angular", "ANGULAR"], any: ["angularjs", "angular.js", "angular js"] },
    { name: "Svelte", cased: ["Svelte"] }, "jQuery", "Zustand", "Storybook", ["Material UI", "material-ui", "mui"], ["Three.js", "threejs"],
    "Webpack", { name: "Vite", cased: ["Vite"] }, "Figma", "Adobe XD", "Photoshop", "Canva",
    ["UI/UX Design", "ui/ux", "ux design", "ui design", "ui ux"],

    // Backend
    ["Node.js", "nodejs", "node js"],
    { name: "Express", list: ["Express"], any: ["express.js", "expressjs", "express js"] },
    ["Spring Boot", "springboot"], ["Spring", "spring framework", "spring mvc"], "Hibernate", "Django", "FastAPI", "Laravel",
    { name: "Flask", cased: ["Flask", "FLASK"] }, [".NET", "asp.net", "dotnet", ".net core"], ["NestJS", "nest.js"], "JDBC", "Servlets", "JSP", "Celery", "CodeIgniter", "WordPress", "Shopify", "Prisma", "Strapi",
    ["REST API", "rest apis", "restful api", "restful apis", "restful", "rest api design", "restful services", "restful web services"],
    "GraphQL", "gRPC", "Microservices", ["WebSockets", "websocket", "socket.io"], "JWT", ["Kafka", "apache kafka"], "RabbitMQ",

    // Data stores
    "SQL", "MySQL", ["PostgreSQL", "postgres"], ["MongoDB", "mongo db"], "Mongoose", "SQLite", ["SQL Server", "mssql", "ms sql"],
    { name: "Oracle", cased: ["Oracle"], any: ["pl/sql", "oracle db", "oracle database"] },
    "Redis", "Firebase", "Supabase", "DynamoDB", "Cassandra", "Elasticsearch", "NoSQL",

    // Cloud and DevOps
    ["AWS", "amazon web services"], ["Azure", "microsoft azure"], ["GCP", "google cloud", "google cloud platform"],
    "Docker", ["Kubernetes", "k8s"], "Jenkins", "Terraform", "Ansible", ["CI/CD", "ci cd", "github actions", "gitlab ci"],
    ["Linux", "ubuntu"], "Nginx", "Git", "GitHub", "GitLab", "Bitbucket", "Vercel", "Netlify", "Heroku", "Prometheus", "Grafana",

    // Data and AI
    ["Machine Learning"], ["Deep Learning"], ["NLP", "natural language processing"], ["Computer Vision"], ["Generative AI", "genai", "gen ai"],
    ["LLM", "llms", "large language models"], "LangChain", "TensorFlow", "PyTorch", "Keras", ["Scikit-learn", "sklearn", "scikit learn"],
    "Pandas", "NumPy", "Matplotlib", "Seaborn", "SciPy", "OpenCV", ["Hugging Face", "huggingface"], ["Data Analysis", "data analytics"],
    ["Data Science"], ["Data Visualization", "data visualisation"], "Power BI", "Tableau", ["Hadoop"],
    { name: "Spark", cased: ["Spark"], any: ["pyspark", "apache spark"] }, "Airflow", "Snowflake", "Databricks", "Looker", "Plotly", "Streamlit", "BERT", "YOLO", "Jupyter", "Statistics",
    { name: "Excel", cased: ["Excel", "EXCEL"], any: ["ms excel", "ms-excel", "microsoft excel", "advanced excel"] },

    // Mobile
    ["Android", "android studio"], ["iOS"], "Flutter", "Ionic", ["Expo", "expo go"], ["Jetpack Compose"],

    // Security, testing, other engineering
    ["Cyber Security", "cybersecurity"], ["Ethical Hacking"], ["Penetration Testing", "pentesting"], "Wireshark", "Nmap", "Metasploit", "Splunk", "Kali Linux", "Burp Suite",
    ["Networking", "computer networks", "tcp/ip"], "Selenium", "Cypress", { name: "Jest", cased: ["Jest"] }, "JUnit", "TestNG", "Appium", "JMeter", "Cucumber", "Playwright", "PyTest", "Postman", "Swagger", ["Unit Testing"],
    ["Manual Testing"], ["Automation Testing", "test automation"], ["IoT", "internet of things"], "Arduino", "Raspberry Pi", "Embedded Systems", "Verilog", "VHDL",
    "AutoCAD", "SolidWorks", ["Blockchain"], { name: "Unity", cased: ["Unity"], any: ["unity3d", "unity 3d"] }, "Unreal Engine", ["AR/VR", "augmented reality", "virtual reality"],

    // Foundations and process
    ["Data Structures", "dsa", "data structures and algorithms", "data structures & algorithms"],
    ["OOP", "oops", "object oriented programming", "object-oriented programming"], ["DBMS"], ["Operating Systems"], ["System Design"],
    ["Agile", "scrum"], "Jira", ["Project Management"], ["Digital Marketing"], ["SEO", "search engine optimization"], ["Tally", "tally erp"], "SAP", "Salesforce",
];

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");

// A skill must not be glued to other letters, or to + # that would make it another skill (C vs C++)
const LEFT = "(?<![A-Za-z0-9+#])(?<![A-Za-z0-9]\\.)";
const RIGHT = "(?![A-Za-z0-9+#])(?!\\.[A-Za-z]{2})";

const anyCase = (words) => new RegExp(`${LEFT}(?:${words.map(escapeRe).join("|")})${RIGHT}`, "i");
const exactCase = (words) => new RegExp(`${LEFT}(?:${words.map(escapeRe).join("|")})${RIGHT}`);

// "Java, C, Python" / "C/C++" / "C | R": needs a separator next to it.
// Everyday uses such as "Vitamin C", "Grade C", "R&D" and "go to" don't have one.
const inList = (words) => {
    const w = `(?:${words.map(escapeRe).join("|")})`;
    const sep = "[,/|•·●▪;]";
    return new RegExp(`(?:${sep}\\s*(?:and\\s+)?|(?:^|\\n)\\s*|:\\s*|\\band\\s+)${w}(?=\\s*(?:${sep}|\\n|$))|(?:^|[\\n:(])\\s*${w}(?=\\s+and\\s+[A-Z])|${sep}\\s*${w}(?=\\s*\\.(?:\\s|$)|\\s*\\)|\\s+(?:and|for)\\s)`);
};

const MATCHERS = SKILLS.map((entry) => {
    if (typeof entry === "string") return { name: entry, tests: [anyCase([entry])] };
    if (Array.isArray(entry)) return { name: entry[0], tests: [anyCase(entry)] };
    const tests = [];
    if (entry.cased) tests.push(exactCase(entry.cased));
    if (entry.list) tests.push(inList(entry.list));
    if (entry.any) tests.push(anyCase(entry.any));
    return { name: entry.name, tests };
});

// Phrases that contain a skill name but mean something else
const NOISE = [
    /\b(?:express|expressed)\s+(?:interest|delivery|train|checkout)\b/gi,
    /\bexcel(?:led|s)?\s+(?:in|at)\b/gi,
    /\breact(?:ed|s|ing)?\s+(?:to|quickly|well)\b/gi,
    /\bspring\s+(?:semester|term|season|festival|break|20\d\d)\b/gi,
    /\bR\s*&\s*D\b/g,
    /\b(?:grade|vitamin|section|class|block|hepatitis)\s+[A-D]\b/gi,
];

function extractSkills(text) {
    let source = String(text || "").replace(/\u00a0/g, " ");

    // Links and emails aren't skills: github.com/name shouldn't count as GitHub
    source = source.replace(/\b[\w.+-]+@[\w.-]+\.\w+\b/g, " ").replace(/\b(?:https?:\/\/|www\.)\S+/gi, " ")
        .replace(/\b(?:github|gitlab|linkedin|vercel|netlify|heroku)\.(?:com|app|io)\S*/gi, " ").replace(/\b[\w-]+\.vercel\.app\S*/gi, " ");
    NOISE.forEach((re) => { source = source.replace(re, " "); });

    const found = MATCHERS.filter((m) => m.tests.some((re) => re.test(source))).map((m) => m.name);

    // "Spring Boot" shouldn't also be listed as "Spring", nor "React Native" as "React" unless React is there too
    const without = (phrase, single) => {
        if (!found.includes(phrase) || !found.includes(single)) return;
        const rest = source.replace(new RegExp(escapeRe(phrase), "gi"), " ");
        const m = MATCHERS.find((x) => x.name === single);
        if (!m.tests.some((re) => re.test(rest))) found.splice(found.indexOf(single), 1);
    };
    without("Spring Boot", "Spring");
    without("React Native", "React");
    without("SQL Server", "SQL");
    without("Kali Linux", "Linux");
    without("Tailwind CSS", "CSS");

    return found;
}

module.exports = extractSkills;
module.exports.SKILL_NAMES = MATCHERS.map((m) => m.name);
module.exports.SKILL_ALIASES = SKILLS.filter(Array.isArray);
