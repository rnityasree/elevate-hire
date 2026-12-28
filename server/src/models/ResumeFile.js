const mongoose = require("mongoose");

// The uploaded PDF itself. Kept in MongoDB because Render's free disk is wiped on every restart.
const resumeFileSchema = new mongoose.Schema(
    {
        user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
        fileName: { type: String, default: "resume.pdf" },
        data: { type: Buffer, required: true },
    },
    { timestamps: true }
);

module.exports = mongoose.model("ResumeFile", resumeFileSchema);
