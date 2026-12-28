const express = require("express");

const upload = require(
    "../middleware/uploadMiddleware"
);

const {
    protect
} = require(
    "../middleware/authMiddleware"
);

const {
    uploadResume
} = require(
    "../controllers/resumeController"
);

const router = express.Router();

router.post(
    "/upload",
    protect,
    (req, res, next) =>
        upload.single("resume")(req, res, (err) => {
            if (!err) return next();
            const message = err.code === "LIMIT_FILE_SIZE" ? "The PDF is larger than 10 MB. Please upload a smaller file." : err.message;
            return res.status(400).json({ message });
        }),
    uploadResume
);

module.exports = router;