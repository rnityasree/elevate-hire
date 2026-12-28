const mongoose = require("mongoose");

const applicationSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        job: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Job",
            required: true
        },

        status: {
            type: String,
            enum: [
                "Saved",
                "Applied",
                "Interview",
                "Offer",
                "Rejected"
            ],
            default: "Saved"
        },

        notes: {
            type: String,
            default: ""
        },

        // AI Rejection Debrief (saved so it isn't regenerated every time)
        debrief: {
            type: mongoose.Schema.Types.Mixed,
            default: null
        },

        // Private to the company: the student never sees these
        shortlisted: {
            type: Boolean,
            default: false
        },

        employerNotes: {
            type: String,
            default: "",
            maxlength: 2000
        },

        appliedDate: {
            type: Date,
            default: Date.now
        }
    },
    {
        timestamps: true
    }
);

// Prevent duplicate applications for the same user/job pair
applicationSchema.index(
    {
        user: 1,
        job: 1
    },
    {
        unique: true
    }
);

module.exports = mongoose.model("Application", applicationSchema);