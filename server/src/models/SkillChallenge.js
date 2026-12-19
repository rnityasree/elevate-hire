const mongoose = require("mongoose");

// One skill quiz attempt. Answers stay on the server so they can't be peeked at.
const skillChallengeSchema = new mongoose.Schema(
    {
        user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        skill: { type: String, required: true, trim: true },
        difficulty: { type: String, enum: ["beginner", "intermediate", "advanced"], default: "intermediate" },
        questions: [
            {
                question: String,
                options: [String],
                answerIndex: Number,
                explanation: String,
            },
        ],
        status: { type: String, enum: ["active", "passed", "failed"], default: "active" },
        score: { type: Number, default: 0 },
        expiresAt: { type: Date, required: true },
    },
    { timestamps: true }
);

module.exports = mongoose.model("SkillChallenge", skillChallengeSchema);
