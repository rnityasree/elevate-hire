const Employer = require("../models/Employer");
const User = require("../models/User");

/**
 * The company behind the logged-in user, or null after sending an error.
 * Employer accounts without a company profile (such as the seeded demo recruiter) get one automatically.
 */
async function getEmployer(req, res) {
    const existing = await Employer.findOne({ user: req.user.id });
    if (existing) return existing;

    const user = await User.findById(req.user.id).select("name email role");
    if (user?.role === "employer") {
        return Employer.findOneAndUpdate(
            { user: user._id },
            { $setOnInsert: { companyName: user.name, companyEmail: user.email } },
            { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
        );
    }

    res.status(403).json({ success: false, message: "Only company accounts can do this. Please log in as an employer." });
    return null;
}

// Older demo jobs were saved with the user's id instead of the company's id
const ownJobs = (employer) => ({ employer: { $in: [employer._id, employer.user] } });

module.exports = { getEmployer, ownJobs };
