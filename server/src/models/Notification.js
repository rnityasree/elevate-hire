const mongoose = require("mongoose");

// Messages shown under the bell icon, for students and companies
const notificationSchema = new mongoose.Schema(
    {
        user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
        type: { type: String, enum: ["job_alert", "invite", "interview", "application", "applicant"], default: "job_alert" },
        title: { type: String, required: true },
        message: { type: String, default: "" },
        link: { type: String, default: "" },
        read: { type: Boolean, default: false },
    },
    { timestamps: true }
);

module.exports = mongoose.model("Notification", notificationSchema);
