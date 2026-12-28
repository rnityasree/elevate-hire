import React, { useEffect, useRef, useState } from "react";
import {
  Box,
  Typography,
  Card,
  Grid,
  TextField,
  Button,
  Stack,
  Chip,
  Divider,
  Paper,
  Alert,
} from "@mui/material";

import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";
import AddCircleOutlinedIcon from "@mui/icons-material/AddCircleOutlined";
import DeleteIcon from "@mui/icons-material/Delete";
import WorkIcon from "@mui/icons-material/Work";
import CodeIcon from "@mui/icons-material/Code";
import PersonIcon from "@mui/icons-material/Person";

import API from "../services/api";
import { writeSummary } from "../services/summaryWriter";

const ResumeBuilder = () => {
  const [hasOwnResume, setHasOwnResume] = useState(false);
  const [previousSummary, setPreviousSummary] = useState(null);
  const polishCount = useRef(0);
  const [aiNotice, setAiNotice] = useState("");

  // Live Resume Form State
  const [resumeData, setResumeData] = useState({
    fullName: "",
    email: "",
    phone: "",
    summary: "",
    skills: [],
    projects: [],
    experience: [],
    education: [],
  });

  const [newSkill, setNewSkill] = useState("");

  // Start from the student's own details instead of the sample person
  useEffect(() => {
    let active = true;
    Promise.allSettled([API.get("/profile"), API.get("/resume-analysis")]).then(([profile, resume]) => {
      if (!active) return;
      const me = profile.value?.data;
      const mine = resume.value?.data;
      setHasOwnResume(Boolean(mine));
      setResumeData((prev) => ({
        ...prev,
        ...(me && { fullName: me.name || prev.fullName, email: me.email || prev.email, phone: me.phone || "" }),
        summary: "",
        skills: mine?.skills || [],
        projects: mine?.projects || [],
        experience: (mine?.experience || []).map((role, id) => ({ id, role })),
        education: (mine?.education || []).map((degree, id) => ({ id, degree })),
      }));
      if (!mine) setAiNotice("Upload your resume to fill this in automatically, or type your details below.");
    });
    return () => {
      active = false;
    };
  }, []);

  // Writes the summary from the details on this page. No AI request, so it never uses the Gemini limit.
  const handlePolishSummary = () => {
    const text = writeSummary(
      {
        skills: resumeData.skills,
        projects: resumeData.projects,
        experience: resumeData.experience.map((e) => e.role),
        education: resumeData.education.map((e) => e.degree),
      },
      polishCount.current++
    );
    if (!text) {
      setPreviousSummary(null);
      setAiNotice("Add a few skills first, then try again.");
      return;
    }
    setPreviousSummary(resumeData.summary);
    setResumeData((prev) => ({ ...prev, summary: text }));
    setAiNotice(
      hasOwnResume
        ? "Summary written from your own resume. Click again for another version."
        : "Summary written from your skills. Upload your resume to include your projects, experience and education."
    );
  };

  // Add & Remove Skills
  const handleAddSkill = () => {
    if (newSkill.trim() && !resumeData.skills.includes(newSkill.trim())) {
      setResumeData((prev) => ({
        ...prev,
        skills: [...prev.skills, newSkill.trim()],
      }));
      setNewSkill("");
    }
  };

  const handleDeleteSkill = (skillToDelete) => {
    setResumeData((prev) => ({
      ...prev,
      skills: prev.skills.filter((s) => s !== skillToDelete),
    }));
  };

  // Print / Export to PDF using browser print
  const handleExportPdf = () => {
    window.print();
  };

  return (
    <Box
      sx={{
        width: "100%",
        maxWidth: 1280,
        mx: "auto",
        px: { xs: 2, sm: 3 },
        py: 3,
        display: "flex",
        flexDirection: "column",
        gap: 4,
      }}
    >
      {/* Header */}
      <Box sx={{ textAlign: "center", pt: 1 }}>
        <Chip
          label="AI POWERED EDITOR"
          size="small"
          sx={{
            mb: 2,
            fontWeight: 800,
            fontSize: "0.7rem",
            letterSpacing: "1.2px",
            color: "var(--eh-blue)",
            bgcolor: "rgba(37, 99, 235, 0.12)",
            border: "1px solid rgba(96, 165, 250, 0.3)",
            borderRadius: "20px",
            px: 1,
          }}
        />

        <Typography
          variant="h3"
          sx={{ fontWeight: 900, background: "linear-gradient(135deg, var(--eh-head-1) 20%, var(--eh-head-2) 60%, var(--eh-head-3) 100%)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            fontSize: { xs: "2rem", sm: "2.75rem", md: "3.25rem" },
            mb: 1,
          }}
        >
          AI Resume Builder
        </Typography>

        <Typography variant="body1" sx={{ color: "rgb(var(--eh-soft) / 0.8)", maxWidth: "560px", mx: "auto" }}>
          Edit your sections live, refine your content with one-click AI prompts, and export to PDF instantly.
        </Typography>
      </Box>

      {/* Top Action Bar */}
      <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center" }}>
        <Typography variant="h6" sx={{ fontWeight: 800, color: "var(--eh-ink)" }}>
          Live Interactive Canvas
        </Typography>
        <Button
          variant="contained"
          startIcon={<PictureAsPdfIcon />}
          onClick={handleExportPdf}
          sx={{
            borderRadius: "12px",
            fontWeight: 700,
            px: 3,
            background: "linear-gradient(135deg, #2563eb, #1d4ed8)",
          }}
        >
          Export PDF
        </Button>
      </Stack>

      {aiNotice && (
        <Alert
          severity={previousSummary === null ? "info" : "success"}
          sx={{ borderRadius: "12px" }}
          onClose={previousSummary ? undefined : () => setAiNotice("")}
          action={
            previousSummary ? (
              <Button
                color="inherit"
                size="small"
                onClick={() => {
                  setResumeData((prev) => ({ ...prev, summary: previousSummary }));
                  setPreviousSummary(null);
                  setAiNotice("");
                }}
              >
                Undo
              </Button>
            ) : undefined
          }
        >
          {aiNotice}
        </Alert>
      )}

      {/* Grid: Editor Left, Live Preview Right */}
      <Grid container spacing={3}>
        {/* Editor Column */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Card
            sx={{
              borderRadius: "20px",
              p: 3,
              bgcolor: "rgb(var(--eh-card) / 0.65)",
              backdropFilter: "blur(16px)",
              border: "1px solid rgb(var(--eh-line) / 0.08)",
              display: "flex",
              flexDirection: "column",
              gap: 3,
            }}
          >
            {/* Personal Details Section */}
            <Box>
              <Stack direction="row" spacing={1} sx={{ alignItems: "center", mb: 1.5 }}>
                <PersonIcon sx={{ color: "var(--eh-blue)" }} />
                <Typography variant="subtitle1" sx={{ fontWeight: 800, color: "var(--eh-ink)" }}>
                  Personal Information
                </Typography>
              </Stack>

              <Grid container spacing={2}>
                <Grid size={{ xs: 12 }}>
                  <TextField
                    label="Full Name"
                    fullWidth
                    size="small"
                    value={resumeData.fullName}
                    onChange={(e) => setResumeData({ ...resumeData, fullName: e.target.value })}
                    slotProps={{ input: {
                      style: { color: "var(--eh-ink)" },
                      sx: { borderRadius: "10px", bgcolor: "rgb(var(--eh-line) / 0.03)" },
                    }, inputLabel: { style: { color: "rgb(var(--eh-soft) / 0.7)" } } }}
                  />
                </Grid>
                <Grid size={{ xs: 6 }}>
                  <TextField
                    label="Email"
                    fullWidth
                    size="small"
                    value={resumeData.email}
                    onChange={(e) => setResumeData({ ...resumeData, email: e.target.value })}
                    slotProps={{ input: {
                      style: { color: "var(--eh-ink)" },
                      sx: { borderRadius: "10px", bgcolor: "rgb(var(--eh-line) / 0.03)" },
                    }, inputLabel: { style: { color: "rgb(var(--eh-soft) / 0.7)" } } }}
                  />
                </Grid>
                <Grid size={{ xs: 6 }}>
                  <TextField
                    label="Phone"
                    fullWidth
                    size="small"
                    value={resumeData.phone}
                    onChange={(e) => setResumeData({ ...resumeData, phone: e.target.value })}
                    slotProps={{ input: {
                      style: { color: "var(--eh-ink)" },
                      sx: { borderRadius: "10px", bgcolor: "rgb(var(--eh-line) / 0.03)" },
                    }, inputLabel: { style: { color: "rgb(var(--eh-soft) / 0.7)" } } }}
                  />
                </Grid>
              </Grid>
            </Box>

            <Divider sx={{ borderColor: "rgb(var(--eh-line) / 0.08)" }} />

            {/* AI Summary Section */}
            <Box>
              <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", mb: 1.5 }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 800, color: "var(--eh-ink)" }}>
                  Professional Summary
                </Typography>

                <Button
                  size="small"
                  startIcon={<AutoAwesomeIcon />}
                  onClick={handlePolishSummary}
                  sx={{
                    color: "var(--eh-purple)",
                    bgcolor: "rgba(192, 132, 252, 0.1)",
                    fontWeight: 700,
                    textTransform: "none",
                    borderRadius: "8px",
                    "&:hover": { bgcolor: "rgba(192, 132, 252, 0.2)" },
                  }}
                >
                  Polish Summary
                </Button>
              </Stack>

              <TextField
                multiline
                rows={3}
                fullWidth
                value={resumeData.summary}
                onChange={(e) => setResumeData({ ...resumeData, summary: e.target.value })}
                slotProps={{ input: {
                  style: { color: "var(--eh-ink)" },
                  sx: { borderRadius: "10px", bgcolor: "rgb(var(--eh-line) / 0.03)" },
                } }}
              />
            </Box>

            <Divider sx={{ borderColor: "rgb(var(--eh-line) / 0.08)" }} />

            {/* Skills Input */}
            <Box>
              <Stack direction="row" spacing={1} sx={{ alignItems: "center", mb: 1.5 }}>
                <CodeIcon sx={{ color: "var(--eh-green)" }} />
                <Typography variant="subtitle1" sx={{ fontWeight: 800, color: "var(--eh-ink)" }}>
                  Skills & Expertise
                </Typography>
              </Stack>

              <Stack direction="row" spacing={1} sx={{ mb: 1.5 }}>
                <TextField
                  size="small"
                  fullWidth
                  placeholder="Add a skill (e.g., Python)..."
                  value={newSkill}
                  onChange={(e) => setNewSkill(e.target.value)}
                  onKeyPress={(e) => e.key === "Enter" && handleAddSkill()}
                  slotProps={{ input: {
                    style: { color: "var(--eh-ink)" },
                    sx: { borderRadius: "10px", bgcolor: "rgb(var(--eh-line) / 0.03)" },
                  } }}
                />
                <Button
                  variant="outlined"
                  startIcon={<AddCircleOutlinedIcon />}
                  onClick={handleAddSkill}
                  sx={{ borderRadius: "10px", color: "var(--eh-green)", borderColor: "rgba(52, 211, 153, 0.3)" }}
                >
                  Add
                </Button>
              </Stack>

              <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", rowGap: 1 }}>
                {resumeData.skills.map((skill, idx) => (
                  <Chip
                    key={idx}
                    label={skill}
                    onDelete={() => handleDeleteSkill(skill)}
                    sx={{
                      bgcolor: "rgba(52, 211, 153, 0.15)",
                      color: "var(--eh-green)",
                      fontWeight: 700,
                      borderRadius: "8px",
                      "& .MuiChip-deleteIcon": { color: "var(--eh-green)" },
                    }}
                  />
                ))}
              </Stack>
            </Box>
          </Card>
        </Grid>

        {/* Real-time Document Paper Preview */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Paper
            elevation={10}
            sx={{
              p: 4,
              borderRadius: "16px",
              bgcolor: "#ffffff",
              color: "#1f2937",
              minHeight: 520,
              boxShadow: "0 20px 40px rgba(0,0,0,0.5)",
            }}
          >
            {/* Header Preview */}
            <Box sx={{ borderBottom: "2px solid #2563eb", pb: 2, mb: 2 }}>
              <Typography variant="h4" sx={{ fontWeight: 900, color: "#1e3a8a" }}>
                {resumeData.fullName || "Your Name"}
              </Typography>
              <Typography variant="body2" sx={{ color: "#4b5563" }}>
                {[resumeData.email, resumeData.phone].filter(Boolean).join(" • ")}
              </Typography>
            </Box>

            {/* Summary */}
            <Box sx={{ mb: 2.5 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 800, color: "#2563eb", textTransform: "uppercase" }}>
                Professional Summary
              </Typography>
              <Typography variant="body2" sx={{ color: "#374151", mt: 0.5, lineHeight: 1.5 }}>
                {resumeData.summary}
              </Typography>
            </Box>

            {/* Skills */}
            <Box sx={{ mb: 2.5 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 800, color: "#2563eb", textTransform: "uppercase", mb: 0.5 }}>
                Skills
              </Typography>
              <Typography variant="body2" sx={{ color: "#374151" }}>
                {resumeData.skills.join(" • ")}
              </Typography>
            </Box>

            {/* Projects */}
            {resumeData.projects?.length > 0 && (
              <Box sx={{ mb: 2.5 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 800, color: "#2563eb", textTransform: "uppercase", mb: 0.5 }}>
                  Projects
                </Typography>
                {resumeData.projects.map((project) => (
                  <Typography key={project} variant="body2" sx={{ color: "#374151" }}>
                    • {project}
                  </Typography>
                ))}
              </Box>
            )}

            {/* Experience */}
            <Box sx={{ mb: 2.5 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 800, color: "#2563eb", textTransform: "uppercase", mb: 0.5 }}>
                Experience
              </Typography>
              {resumeData.experience.map((exp) => (
                <Box key={exp.id} sx={{ mb: 1 }}>
                  <Stack direction="row" sx={{ justifyContent: "space-between" }}>
                    <Typography variant="body2" sx={{ fontWeight: 700 }}>
                      {[exp.role, exp.company].filter(Boolean).join(" - ")}
                    </Typography>
                    <Typography variant="caption" sx={{ color: "#6b7280" }}>
                      {exp.duration}
                    </Typography>
                  </Stack>
                  <Typography variant="caption" sx={{ color: "#4b5563", display: "block" }}>
                    {exp.details}
                  </Typography>
                </Box>
              ))}
            </Box>

            {/* Education */}
            <Box>
              <Typography variant="subtitle2" sx={{ fontWeight: 800, color: "#2563eb", textTransform: "uppercase", mb: 0.5 }}>
                Education
              </Typography>
              {resumeData.education.map((edu) => (
                <Box key={edu.id}>
                  <Stack direction="row" sx={{ justifyContent: "space-between" }}>
                    <Typography variant="body2" sx={{ fontWeight: 700 }}>
                      {edu.degree}
                    </Typography>
                    <Typography variant="caption" sx={{ color: "#6b7280" }}>
                      {edu.year}
                    </Typography>
                  </Stack>
                  <Typography variant="caption" sx={{ color: "#4b5563", display: "block" }}>
                    {edu.school}
                  </Typography>
                </Box>
              ))}
            </Box>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
};

export default ResumeBuilder;