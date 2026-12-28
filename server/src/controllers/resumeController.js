const fs = require("fs");
const { PDFParse } = require("pdf-parse");
const Resume = require("../models/Resume");
const ResumeFile = require("../models/ResumeFile");
const { parseResume, normaliseText, PARSER_VERSION } = require("../utils/resumeParser");

// Fewer letters than this means the PDF is really a picture of a page
const MIN_LETTERS = 100;
const letters = (s) => (s.match(/\p{L}/gu) || []).length;

async function readPdfText(buffer) {
    const parser = new PDFParse({ data: buffer });
    try {
        return normaliseText((await parser.getText()).text);
    } finally {
        await parser.destroy().catch(() => {});
    }
}

const uploadResume = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: "Please upload a PDF resume" });
        }

        const pdf = fs.readFileSync(req.file.path);

        if (!pdf.subarray(0, 1024).includes("%PDF-")) {
            return res.status(400).json({ message: "This file isn't a real PDF. Please export your resume as a PDF and try again." });
        }

        let text;
        try {
            text = await readPdfText(pdf);
        } catch (err) {
            console.error("PDF read error:", err.message);
            return res.status(400).json({ message: "This PDF couldn't be opened. If it has a password, remove it and try again." });
        }

        // Scanned PDF: the student's browser reads the page images and sends the text back with the file
        let scanned = false;
        if (letters(text) < MIN_LETTERS) {
            const fromScan = normaliseText(String(req.body.ocrText || "").slice(0, 100000));
            if (!fromScan) {
                return res.status(422).json({ code: "NEEDS_OCR", message: "This looks like a scanned PDF." });
            }
            if (letters(fromScan) < 40) {
                return res.status(400).json({ message: "The scan is too unclear to read. Please upload a sharper scan or a PDF exported from Word or Google Docs." });
            }
            text = fromScan;
            scanned = true;
        }

        const parsed = parseResume(text, { scanned });

        await ResumeFile.findOneAndUpdate(
            { user: req.user.id },
            { fileName: req.file.originalname, data: pdf },
            { upsert: true }
        );

        const resume = (await Resume.findOne({ user: req.user.id })) || new Resume({ user: req.user.id });
        const oldPath = resume.filePath;
        Object.assign(resume, parsed, {
            fileName: req.file.originalname,
            filePath: "database",
            scanned,
            analysisCompleted: true,
        });
        await resume.save();

        if (oldPath && oldPath !== "database") fs.rm(oldPath, { force: true }, () => {});

        res.status(201).json({ message: "Resume uploaded successfully", resume });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Resume upload failed", error: error.message });
    } finally {
        // The PDF now lives in the database, so the temporary copy can go
        if (req.file) fs.rm(req.file.path, { force: true }, () => {});
    }
};

/**
 * Resumes saved before the reader was improved have wrong skills and scores.
 * Their text is already stored, so re-read them once when the server starts. No AI, no re-upload.
 */
const refreshOldResumes = async () => {
    try {
        const old = await Resume.find({ parserVersion: { $ne: PARSER_VERSION }, extractedText: { $nin: ["", null] } }).select("extractedText scanned");
        for (const r of old) {
            await Resume.updateOne({ _id: r._id }, { $set: parseResume(r.extractedText, { scanned: r.scanned }) });
        }
        if (old.length) console.log(`✅ Re-read ${old.length} saved resume(s) with the improved reader`);
    } catch (err) {
        console.error("Resume refresh error:", err.message);
    }
};

module.exports = { uploadResume, refreshOldResumes };
