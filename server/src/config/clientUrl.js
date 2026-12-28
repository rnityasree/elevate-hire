// The website address used in email links.
// Set CLIENT_URL to override. Render sets RENDER=true by itself, so live emails point to the live site.
const url = process.env.CLIENT_URL || (process.env.RENDER ? "https://elevate-hire-ten.vercel.app" : "http://localhost:5173");

module.exports = url.replace(/\/+$/, "");
