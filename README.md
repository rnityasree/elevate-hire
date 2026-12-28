# ElevateHire 🚀

> **AI career platform that helps students prove their skills, see how job-ready they are, and get hired.**


[![Live Application](https://img.shields.io/badge/Live_Demo-elevate--hire.vercel.app-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://elevate-hire-ten.vercel.app)
[![API Status](https://img.shields.io/badge/Backend-Render_Live-46E3B7?style=for-the-badge&logo=render&logoColor=white)](https://elevate-hire.onrender.com)
[![Database](https://img.shields.io/badge/Database-MongoDB_Atlas-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/atlas)
[![AI](https://img.shields.io/badge/AI-Google_Gemini-4285F4?style=for-the-badge&logo=googlegemini&logoColor=white)](https://ai.google.dev)

> 🔗 **Live Demo:** https://elevate-hire-ten.vercel.app  
> *(Note: The backend runs on a free cloud instance; the initial request may take ~40–50s to wake up if idle).*


ElevateHire is an end-to-end career platform that bridges the gap between graduating students and industry opportunities. Most job portals stop at listing jobs and taking self-declared skills at face value. ElevateHire goes further: students **prove** their skills, see a single **Career Readiness Score**, get coached by an **AI copilot that knows their profile**, learn from **peers who just cracked it**, and turn every rejection into a concrete **comeback plan**. Employers, in turn, see candidates ranked by **verified** skills instead of keyword-stuffed resumes.

---

## ✨ What Makes ElevateHire Different

| Feature | What it does |
| --- | --- |
| 🛡️ **Verified Skill Passport** | Students prove skills with a timed, AI-generated 5-question challenge or by scanning their public GitHub repositories. Passing earns a **Verified** badge and raises their Trust Score. |
| 🤖 **Elevate AI Copilot** | A chatbot on every page that knows the student's resume, skills, badges, job matches and applications. It answers with **clickable actions**: job cards, "Verify Docker", "Build my roadmap". |
| 🎯 **Career Readiness Score** | One score out of 100 combining resume quality, proven skills, job fit and application activity, plus the **single next step** that will raise it most. Instant, no AI call. |
| 💬 **Rejection Debrief** | For any rejected application: the match %, the most likely reasons, what already worked, and a personal **14-day comeback plan**. |
| 🤝 **Peer Marketplace** | Book 1-on-1 sessions with seniors (mock interviews, code reviews, DSA, study abroad). Pay in tokens, earn them back by teaching. Recommends sessions that fill the student's skill gaps. |
| 🏢 **Verified Applicant Ranking** | Employers see applicants ranked by verified skill matches first, with a "verified skills only" filter and one-click status updates. |

### Screenshots

| Career Readiness Score | Verified Skill Passport |
| --- | --- |
| ![Career Readiness Score](docs/screenshots/readiness-score.png) | ![Verified Skill Passport](docs/screenshots/skill-passport.png) |

| Elevate AI Copilot | Rejection Debrief |
| --- | --- |
| ![Elevate AI Copilot](docs/screenshots/elevate-copilot.png) | ![Rejection Debrief](docs/screenshots/rejection-debrief.png) |

| Peer Marketplace | Employer: Verified Applicant Ranking |
| --- | --- |
| ![Peer Marketplace](docs/screenshots/peer-marketplace.png) | ![Employer Applicants](docs/screenshots/employer-applicants.png) |

---

## 🌟 Full Feature List

**For students**
* **Smart Job Matching:** every job shows a match %, matched skills and missing skills (understands spelling variants like *NodeJS = Node.js*, *HTML5 = HTML*).
* **Resume Upload, Analysis & ATS Score:** reads normal and scanned (image) PDFs, finds skills, projects and experience, and shows where every ATS point came from.
* **Job alerts:** a bell notification and an email when a company posts a job that matches the student's skills.
* **AI Resume Builder, Cover Letter, Job Match:** Gemini-powered writing and comparison tools.
* **AI Interview Prep & Mock Interview:** role-specific questions and a conversational mock interview.
* **Personal Career Roadmap:** AI roadmap built around the skills the student already has, linked to the matching detailed roadmap on [roadmap.sh](https://roadmap.sh).
* **Application Tracker:** Saved → Applied → Interview → Offer / Rejected, with Google Calendar sync for interviews.
* **Government Jobs, Study Abroad, Video Resume** modules.

**For employers**
* Live dashboard; post, edit, publish, close and reopen opportunities; company profile.
* Applicants ranked by verified skills, match, resume score or date, with the reasons behind each match.
* Open and download each applicant's resume, shortlist them and keep private notes.
* Find matching students who haven't applied yet and invite them.

**Notifications**
* **Standard window:** HTML job-match emails through the Brevo API, or Gmail SMTP when no Brevo key is set.
* **48-hour urgent window:** WhatsApp alerts via the Twilio Messaging API for short-notice interview drives.

---

## 🏗️ System Architecture

```
+-----------------------------------------------------------------------------------+
|                                PRESENTATION TIER                                  |
|                    React 19 (Vite) + Material UI v9 + Framer Motion               |
|                                                                                   |
|  +---------------------------+  +---------------------------+  +----------------+ |
|  |     Candidate Portal      |  |     Recruiter Portal      |  | Elevate Copilot| |
|  |  - Readiness Score        |  |  - Job Posting            |  | (on every page)| |
|  |  - Skill Passport         |  |  - Verified Applicant     |  +----------------+ |
|  |  - Debrief / Marketplace  |  |    Ranking                |                     |
|  +---------------------------+  +---------------------------+                     |
+----------------------------------------+------------------------------------------+
                                         |  REST APIs / HTTPS (JWT)
                                         v
+-----------------------------------------------------------------------------------+
|                                APPLICATION TIER                                   |
|                             Node.js + Express.js                                  |
|                                                                                   |
|  +--------------------+  +--------------------+  +-----------------------------+  |
|  |  Auth & Security   |  |  Matching Engine   |  |  AI Layer (Gemini, JSON)    |  |
|  |  - JWT Middleware  |  |  - Skill normalise |  |  - Skill challenges         |  |
|  |  - Bcrypt          |  |  - Gap analysis    |  |  - Copilot / Debrief        |  |
|  |                    |  |  - Readiness score |  |  - Roadmap / Resume tools   |  |
|  +--------------------+  +--------------------+  +-----------------------------+  |
|                          +-----------------------------------------------------+  |
|                          |  Notification Engine: Nodemailer + Twilio WhatsApp  |  |
|                          +-----------------------------------------------------+  |
+---------------------+----------------------------------+--------------------------+
                      |                                  |
         Mongoose ODM |                                  | External APIs
                      v                                  v
+------------------------------------+  +-------------------------------------------+
|             DATA TIER              |  |         EXTERNAL SERVICES TIER            |
|         MongoDB Atlas              |  |  - Google Gemini API                      |
|  - Users (+ verified skills)       |  |  - GitHub REST API (skill evidence)       |
|  - Resumes (extracted skills)      |  |  - Twilio Messaging API (WhatsApp)        |
|  - Jobs, Applications (+ debriefs) |  |  - Gmail SMTP Gateway                     |
|  - Skill Challenges                |  |                                           |
+------------------------------------+  +-------------------------------------------+
```

---

## 📊 Evaluation & Benchmarks

Measured with `cd server && npm run eval` (no internet, database or AI key needed). The test set is 12 hand-labelled, synthetic resumes that were never used to tune the rules, matched against 17 jobs (204 pairs).

| What is measured | Precision | Recall | F1-Score |
| --- | --- | --- | --- |
| **Finding skills in a resume** | **98.6%** | **88.3%** | **93.2%** |
| **Finding project titles** | **88.9%** | **94.1%** | **91.4%** |

Before the reader was rebuilt, the same test gave an F1 of 46.5% for skills. Student-to-job fit was right on all 204 pairs, but only 4 of them are true matches, so that number needs a larger test set before it means much.

| Metric | Value | Context |
| --- | --- | --- |
| **DB Query Latency** | **32 ms** | Candidate filtering across array indices |
| **WhatsApp Dispatch Latency** | **420 ms** | Average transit time via Twilio Gateway |
| **API Response Time** | **45 ms** | Non-blocking execution on Node.js event loop (non-AI endpoints) |

---

## 🛠️ Technology Stack

* **Frontend:** React 19, Vite, Material UI v9, Framer Motion, Axios, Chart.js
* **Backend:** Node.js, Express.js 5, REST APIs
* **Database:** MongoDB Atlas, Mongoose ODM
* **AI:** Google Gemini API (`@google/genai`) with JSON-mode responses and safe parsing
* **Authentication:** JSON Web Tokens (JWT), Bcrypt.js
* **Integrations:** GitHub REST API, Twilio Messaging API (WhatsApp Business), Nodemailer (Gmail SMTP)
* **Hosting:** Vercel (frontend), Render (backend)

---

## 📁 Repository Structure

```text
elevate-hire/
├── client/                         # Frontend React application (Vite)
│   ├── src/
│   │   ├── components/             # Reusable UI (Copilot, ReadinessCard, DebriefDialog, Navbar…)
│   │   ├── layouts/                # Role-based dashboard layouts
│   │   ├── pages/                  # Views (Dashboard, SkillPassport, Marketplace, Jobs…)
│   │   ├── services/api.js         # Shared Axios client (uses VITE_API_BASE_URL)
│   │   ├── App.jsx                 # Client router and route guards
│   │   └── main.jsx                # React root mount
│   ├── package.json
│   └── vite.config.js
│
├── server/                         # Backend Node.js & Express application
│   ├── src/
│   │   ├── controllers/            # passport, copilot, debrief, readiness, jobs, employer…
│   │   ├── models/                 # Mongoose schemas (User, Resume, Job, Application, SkillChallenge)
│   │   ├── routes/                 # Express API routing definitions
│   │   ├── utils/                  # gemini.js, skillMatch.js, notification engine
│   │   └── server.js               # Express app bootstrap & DB connection
│   ├── test-trigger.js             # Standalone notification verification script
│   └── package.json
│
├── docs/screenshots/               # README images
├── .gitignore
└── README.md
```

---

## 🔌 Key API Endpoints

All endpoints except auth require `Authorization: Bearer <token>`.

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/readiness` | Career Readiness Score, breakdown and next best action |
| `GET` | `/api/passport` | Student's skills, verified badges and Trust Score |
| `POST` | `/api/passport/challenge/start` | Generate a timed 5-question AI skill challenge |
| `POST` | `/api/passport/challenge/submit` | Grade answers; award a badge at 4/5 or better |
| `POST` | `/api/passport/github` | Verify claimed skills from public GitHub repositories |
| `GET` | `/api/copilot/welcome` | Personalised greeting with suggested actions (no AI call) |
| `POST` | `/api/copilot/chat` | Context-aware Copilot reply with clickable actions |
| `POST` | `/api/applications/:id/debrief` | AI rejection debrief and 14-day plan (cached) |
| `POST` | `/api/roadmap/generate` | Personalised career roadmap |
| `GET` | `/api/jobs` | Recommended jobs with match %, matched and missing skills |
| `GET` | `/api/employer/applicants` | Employer view: applicants ranked by verified skills |
| `PUT` | `/api/employer/applicants/:id/status` | Employer updates an applicant's status |
| `GET` | `/api/employer/applicants/:id/resume/file` | The applicant's resume PDF (only for the company they applied to) |
| `GET` | `/api/employer/applicants/candidates/:jobId` | Matching students who haven't applied |
| `GET` | `/api/notifications` | The logged-in user's notifications |

---

## 🚀 Getting Started

### 1. Environment Configuration

Create a `.env` file in the `server/` directory:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret_key

# Nodemailer
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_gmail_app_password

# Email on Render: free services block Gmail SMTP, so use a free Brevo key there
BREVO_API_KEY=
EMAIL_FROM=the_sender_address_you_verified_in_brevo
# Website address used in email links (optional)
CLIENT_URL=

# Twilio
TWILIO_ACCOUNT_SID=your_twilio_account_sid
TWILIO_AUTH_TOKEN=your_twilio_auth_token
TWILIO_PHONE_NUMBER=+14155238886
TWILIO_CONTENT_SID=your_whatsapp_template_id

# Google Gemini API
GEMINI_API_KEY=your_gemini_api_key
# Optional: model used by Skill Passport, Copilot, Debrief and Roadmap
GEMINI_MODEL=gemini-flash-lite-latest

# Optional: raises the GitHub API limit for Skill Passport scans (any token, no scopes needed)
GITHUB_TOKEN=
```

For the deployed frontend, set this in Vercel (or `client/.env`):

```env
VITE_API_BASE_URL=https://elevate-hire.onrender.com
```

### 2. Installation & Run

```bash
# Clone the repository
git clone https://github.com/rnityasree/elevate-hire.git
cd elevate-hire

# Start Backend
cd server
npm install
npm run dev

# Start Frontend (in a new terminal)
cd ../client
npm install
npm run dev
```

### 3. Demo data (optional)

```bash
cd server
npm run demo          # adds demo companies, jobs, students and applications, and prints the logins
npm run demo:remove   # removes all of it
```

Demo companies only reach demo students, no emails are sent and no Gemini requests are used.

Open http://localhost:5173, register as a student, upload a resume, and open the Dashboard to see your Career Readiness Score.

---

## 🧪 Isolated Notification Engine Verification

To verify both the SMTP and Twilio WhatsApp pipelines without starting the client UI:

```bash
cd server
node test-trigger.js
```

---

## 🗺️ Roadmap

* Connect the Peer Marketplace and Mentorship modules to the backend (real listings, bookings and token ledger)
* Rate limiting and role-based access control on all employer endpoints
* A larger, real-world test set for the matching engine
