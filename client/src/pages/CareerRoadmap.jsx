import React, { useState, useRef } from "react";
import {
  Box,
  Typography,
  Card,
  Grid,
  Button,
  Stack,
  Chip,
  TextField,
  Paper,
  Divider,
  CircularProgress,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Alert,
} from "@mui/material";

import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import ImageIcon from "@mui/icons-material/Image";
import CheckCircleOutlinedIcon from "@mui/icons-material/CheckCircleOutlined";
import MenuBookIcon from "@mui/icons-material/MenuBook";
import WorkspacePremiumIcon from "@mui/icons-material/WorkspacePremium";
import CodeIcon from "@mui/icons-material/Code";
import TimelineIcon from "@mui/icons-material/Timeline";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";

import { toPng } from "html-to-image";
import API from "../services/api";

// Maps career names to relevant roadmap.sh pages.
const getOfficialRoadmapUrl = (role) => {
  const value = role.trim().toLowerCase();

  const roadmaps = [
    {
      keywords: ["full stack", "full-stack", "fullstack", "mern"],
      url: "https://roadmap.sh/full-stack",
    },
    {
      keywords: ["frontend", "front-end", "front end"],
      url: "https://roadmap.sh/frontend",
    },
    {
      keywords: ["backend", "back-end", "back end"],
      url: "https://roadmap.sh/backend",
    },
    {
      keywords: ["data analyst", "data analytics", "data analysis"],
      url: "https://roadmap.sh/data-analyst",
    },
    {
      keywords: ["data engineer", "data engineering"],
      url: "https://roadmap.sh/data-engineer",
    },
    {
      keywords: ["ai engineer", "artificial intelligence"],
      url: "https://roadmap.sh/ai-engineer",
    },
    {
      keywords: [
        "machine learning",
        "machine-learning",
        "ml engineer",
      ],
      url: "https://roadmap.sh/ai-data-scientist",
    },
    {
      keywords: ["cybersecurity", "cyber security"],
      url: "https://roadmap.sh/cyber-security",
    },
    {
      keywords: ["devops"],
      url: "https://roadmap.sh/devops",
    },
    {
      keywords: ["python developer", "python programming", "python"],
      url: "https://roadmap.sh/python",
    },
    {
      keywords: ["java developer", "java programming", "java"],
      url: "https://roadmap.sh/java",
    },
    {
      keywords: ["react developer", "react"],
      url: "https://roadmap.sh/react",
    },
    {
      keywords: ["sql"],
      url: "https://roadmap.sh/sql",
    },
    {
      keywords: ["software engineer", "software developer"],
      url: "https://roadmap.sh/software-design-architecture",
    },
    {
      keywords: ["system design", "system designer"],
      url: "https://roadmap.sh/system-design",
    },
    {
      keywords: ["cloud engineer", "cloud architect", "cloud computing"],
      url: "https://roadmap.sh/aws",
    },
    {
      keywords: ["android developer", "android"],
      url: "https://roadmap.sh/android",
    },
    {
      keywords: ["ios developer", "ios"],
      url: "https://roadmap.sh/ios",
    },
    {
      keywords: ["blockchain"],
      url: "https://roadmap.sh/blockchain",
    },
    {
      keywords: ["ux designer", "ui designer", "ui/ux", "ui ux"],
      url: "https://roadmap.sh/ux-design",
    },
  ];

  const match = roadmaps.find((item) =>
    item.keywords.some((keyword) => value.includes(keyword))
  );

  return match?.url || "https://roadmap.sh/";
};

export default function CareerRoadmap() {
  const [targetRole, setTargetRole] = useState(
    "Full Stack MERN Developer"
  );
  const [timeframe, setTimeframe] = useState("6 Months");
  const [loading, setLoading] = useState(false);
  const [exportingImg, setExportingImg] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [roadmap, setRoadmap] = useState(null);

  const roadmapRef = useRef(null);

  const officialRoadmapUrl = getOfficialRoadmapUrl(targetRole);

  const handleGenerateRoadmap = async () => {
    if (!targetRole.trim()) {
      setErrorMsg("Please enter a career role first.");
      return;
    }

    setLoading(true);
    setErrorMsg("");

    try {
      // Uses the shared API client so it works on Vercel too, and sends the
      // login token so the roadmap is personalised to the student's skills.
      const response = await API.post("/roadmap/generate", {
        targetRole: targetRole.trim(),
        timeframe,
      });

      const result = response.data;

      if (result.success) {
        setRoadmap(result.data);
      } else {
        setErrorMsg(
          result.message ||
            "Failed to generate the AI roadmap. Please try again."
        );
      }
    } catch (err) {
      console.error("Roadmap Generation Error:", err);

      // Fallback roadmap when the backend cannot be reached.
      setRoadmap({
        role: targetRole,
        timeframe,
        overview: `A suggested learning pathway for ${targetRole}. Use the official roadmap link below for the role-specific learning path.`,
        coreSkills: [
          "Programming Fundamentals",
          "Data Structures and Algorithms",
          "Problem Solving",
          "Git and GitHub",
          "Projects and Practical Experience",
        ],
        certifications: [
          "Choose certifications relevant to your target role",
          "Build practical projects",
          "Create a professional portfolio",
        ],
        practicePlatforms: [
          {
            name: "LeetCode",
            focus: "Data Structures and Algorithms",
          },
          {
            name: "GitHub",
            focus: "Projects and version control",
          },
          {
            name: "roadmap.sh",
            focus: "Role-based learning roadmaps",
          },
        ],
        timeline: [
          {
            phase: "Phase 1: Fundamentals",
            duration: "Month 1",
            description:
              "Learn the core concepts and programming fundamentals for your chosen role.",
          },
          {
            phase: "Phase 2: Technical Skills",
            duration: "Month 2-3",
            description:
              "Study the technologies, tools, and frameworks relevant to your career goal.",
          },
          {
            phase: "Phase 3: Practical Projects",
            duration: "Month 4-5",
            description:
              "Build projects that demonstrate your knowledge and practical skills.",
          },
          {
            phase: "Phase 4: Career Preparation",
            duration: "Month 6",
            description:
              "Prepare your portfolio, practise interviews, and apply for relevant opportunities.",
          },
        ],
      });

      setErrorMsg(
        "The AI service could not be reached. A general fallback roadmap is displayed; you can still explore the official roadmap below."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleExportImage = async () => {
    if (!roadmapRef.current) return;

    setExportingImg(true);

    try {
      const dataUrl = await toPng(roadmapRef.current, {
        cacheBust: true,
        backgroundColor: document.documentElement.dataset.theme === "light" ? "#f5f7fb" : "#0b0f19",
      });

      const link = document.createElement("a");
      link.download = `${targetRole.replace(/[^\w-]+/g, "_")}_Roadmap.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error("Failed to export roadmap image:", err);
      setErrorMsg("Unable to export the roadmap image. Please try again.");
    } finally {
      setExportingImg(false);
    }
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
          label="AI CAREER ROADMAP ENGINE"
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
          sx={{ fontWeight: 900, background:
              "linear-gradient(135deg, var(--eh-head-1) 20%, var(--eh-head-2) 60%, var(--eh-head-3) 100%)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            fontSize: {
              xs: "2rem",
              sm: "2.75rem",
              md: "3.25rem",
            },
            mb: 1,
          }}
        >
          AI-Powered Career Pathway
        </Typography>

        <Typography
          variant="body1"
          sx={{
            color: "rgb(var(--eh-soft) / 0.8)",
            maxWidth: "650px",
            mx: "auto",
          }}
        >
          Enter your target career to generate a learning roadmap,
          explore official learning paths, and plan your skill development.
        </Typography>
      </Box>

      {/* Career Input */}
      <Paper
        elevation={0}
        sx={{
          p: 3,
          borderRadius: "20px",
          bgcolor: "rgb(var(--eh-card) / 0.65)",
          backdropFilter: "blur(16px)",
          border: "1px solid rgb(var(--eh-line) / 0.08)",
        }}
      >
        <Grid container spacing={2} sx={{ alignItems: "center" }}>
          <Grid size={{ xs: 12, sm: 6, md: 6 }}>
            <TextField
              fullWidth
              label="Target Role or Goal"
              placeholder="e.g. Full Stack Developer, Data Analyst, AI Engineer"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  handleGenerateRoadmap();
                }
              }}
              slotProps={{ input: {
                sx: { color: "var(--eh-ink)", borderRadius: "12px" },
              }, inputLabel: {
                sx: { color: "rgb(var(--eh-soft) / 0.7)" },
              } }}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 3, md: 3 }}>
            <TextField
              fullWidth
              label="Target Timeframe"
              value={timeframe}
              onChange={(e) => setTimeframe(e.target.value)}
              slotProps={{ input: {
                sx: { color: "var(--eh-ink)", borderRadius: "12px" },
              }, inputLabel: {
                sx: { color: "rgb(var(--eh-soft) / 0.7)" },
              } }}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 3, md: 3 }}>
            <Button
              fullWidth
              variant="contained"
              disabled={loading}
              startIcon={
                loading ? (
                  <CircularProgress size={20} color="inherit" />
                ) : (
                  <AutoAwesomeIcon />
                )
              }
              onClick={handleGenerateRoadmap}
              sx={{
                py: 1.8,
                borderRadius: "12px",
                fontWeight: 800,
                bgcolor: "#2563eb",
                "&:hover": { bgcolor: "#1d4ed8" },
              }}
            >
              {loading ? "Generating..." : "Generate AI Path"}
            </Button>
          </Grid>
        </Grid>

        <Typography
          variant="body2"
          sx={{ color: "rgb(var(--eh-soft) / 0.65)", mt: 2 }}
        >
          Explore the learning roadmap for your chosen career, even if
          AI generation is temporarily unavailable.
        </Typography>

        <Button
          component="a"
          href={officialRoadmapUrl}
          target="_blank"
          rel="noopener noreferrer"
          variant="outlined"
          startIcon={<OpenInNewIcon />}
          sx={{
            mt: 1,
            borderRadius: "12px",
            fontWeight: 700,
            color: "var(--eh-blue)",
            borderColor: "rgba(96, 165, 250, 0.5)",
            "&:hover": {
              borderColor: "#60a5fa",
              bgcolor: "rgba(96, 165, 250, 0.1)",
            },
          }}
        >
          Explore Official Roadmap
        </Button>
      </Paper>

      {errorMsg && (
        <Alert
          severity={roadmap ? "warning" : "error"}
          sx={{ borderRadius: "12px" }}
        >
          {errorMsg}
        </Alert>
      )}

      {/* Generated Roadmap */}
      {roadmap && (
        <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
          {/* Action Bar */}
          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={2}
            sx={{ flexWrap: "wrap", justifyContent: "space-between", alignItems: { xs: "stretch", sm: "center" } }}
          >
            <Typography
              variant="h5"
              sx={{ fontWeight: 800, color: "var(--eh-ink)", overflowWrap: "anywhere" }}
            >
              Personalized Pathway:{" "}
              <span style={{ color: "var(--eh-blue)" }}>
                {roadmap.role || targetRole}
              </span>
            </Typography>

            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={1.5}
              sx={{ flexWrap: "wrap" }}
            >
              <Button
                component="a"
                href={officialRoadmapUrl}
                target="_blank"
                rel="noopener noreferrer"
                variant="outlined"
                startIcon={<OpenInNewIcon />}
                sx={{
                  borderRadius: "12px",
                  fontWeight: 700,
                  color: "var(--eh-blue)",
                  borderColor: "rgba(96, 165, 250, 0.5)",
                  "&:hover": {
                    borderColor: "#60a5fa",
                    bgcolor: "rgba(96, 165, 250, 0.1)",
                  },
                }}
              >
                Explore Official Roadmap
              </Button>

              <Button
                variant="outlined"
                startIcon={
                  exportingImg ? (
                    <CircularProgress size={18} color="inherit" />
                  ) : (
                    <ImageIcon />
                  )
                }
                onClick={handleExportImage}
                disabled={exportingImg}
                sx={{
                  borderRadius: "12px",
                  fontWeight: 700,
                  color: "var(--eh-sky)",
                  borderColor: "rgba(56, 189, 248, 0.4)",
                  "&:hover": {
                    borderColor: "#38bdf8",
                    bgcolor: "rgba(56, 189, 248, 0.1)",
                  },
                }}
              >
                {exportingImg ? "Saving..." : "Save Image"}
              </Button>
            </Stack>
          </Stack>

          {/* Exportable Roadmap Content */}
          <Box
            ref={roadmapRef}
            sx={{
              display: "flex",
              flexDirection: "column",
              gap: 3,
              p: { xs: 0, sm: 2 },
              borderRadius: "16px",
            }}
          >
            <Alert severity="info" sx={{ borderRadius: "12px" }}>
              {roadmap.overview ||
                `Learning pathway for ${roadmap.role || targetRole}.`}
            </Alert>

            {/* Skills from the student's profile that this role needs */}
            {roadmap.alreadyHave?.length > 0 && (
              <Stack
                direction="row"
                spacing={1}
                sx={{ flexWrap: "wrap", rowGap: 1, alignItems: "center" }}
              >
                <Typography
                  variant="body2"
                  sx={{ fontWeight: 800, color: "var(--eh-green)" }}
                >
                  You already have:
                </Typography>
                {roadmap.alreadyHave.map((skill) => (
                  <Chip
                    key={skill}
                    size="small"
                    icon={<CheckCircleOutlinedIcon />}
                    label={skill}
                    sx={{
                      fontWeight: 700,
                      color: "var(--eh-green)",
                      bgcolor: "rgba(16, 185, 129, 0.12)",
                      border: "1px solid rgba(52, 211, 153, 0.3)",
                      "& .MuiChip-icon": { color: "var(--eh-green)" },
                    }}
                  />
                ))}
              </Stack>
            )}

            <Grid container spacing={3}>
              {/* Technical Skills */}
              <Grid size={{ xs: 12, md: 6 }}>
                <Card
                  sx={{
                    p: 3,
                    borderRadius: "20px",
                    height: "100%",
                    bgcolor: "rgb(var(--eh-card) / 0.65)",
                    backdropFilter: "blur(16px)",
                    border: "1px solid rgb(var(--eh-line) / 0.08)",
                  }}
                >
                  <Stack
                    direction="row"
                    spacing={1.5}
                    sx={{ alignItems: "center", mb: 2 }}
                  >
                    <CodeIcon sx={{ color: "var(--eh-blue)" }} />
                    <Typography
                      variant="h6"
                      sx={{ fontWeight: 800, color: "var(--eh-ink)" }}
                    >
                      Must-Have Technical Skills
                    </Typography>
                  </Stack>

                  <Divider
                    sx={{
                      mb: 2,
                      borderColor: "rgb(var(--eh-line) / 0.08)",
                    }}
                  />

                  <List disablePadding>
                    {(roadmap.coreSkills || []).map((skill, idx) => (
                      <ListItem
                        key={idx}
                        disableGutters
                        sx={{ py: 0.8 }}
                      >
                        <ListItemIcon
                          sx={{ minWidth: 32, color: "var(--eh-blue)" }}
                        >
                          <CheckCircleOutlinedIcon fontSize="small" />
                        </ListItemIcon>

                        <ListItemText
                          primary={skill}
                          slotProps={{ primary: {
                            fontSize: "0.92rem",
                            color: "rgb(var(--eh-soft) / 0.9)",
                            fontWeight: 600,
                          } }}
                        />
                      </ListItem>
                    ))}
                  </List>
                </Card>
              </Grid>

              {/* Certifications and Practice Platforms */}
              <Grid size={{ xs: 12, md: 6 }}>
                <Card
                  sx={{
                    p: 3,
                    borderRadius: "20px",
                    height: "100%",
                    bgcolor: "rgb(var(--eh-card) / 0.65)",
                    backdropFilter: "blur(16px)",
                    border: "1px solid rgb(var(--eh-line) / 0.08)",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                  }}
                >
                  <Box>
                    <Stack
                      direction="row"
                      spacing={1.5}
                      sx={{ alignItems: "center", mb: 2 }}
                    >
                      <WorkspacePremiumIcon sx={{ color: "var(--eh-amber-mid)" }} />
                      <Typography
                        variant="h6"
                        sx={{ fontWeight: 800, color: "var(--eh-ink)" }}
                      >
                        Target Certifications
                      </Typography>
                    </Stack>

                    <Stack
                      direction="row"
                      spacing={1}
                      sx={{ flexWrap: "wrap", rowGap: 1, mb: 3 }}
                    >
                      {(roadmap.certifications || []).map((cert, idx) => (
                        <Chip
                          key={idx}
                          label={cert}
                          sx={{
                            bgcolor: "rgba(245, 158, 11, 0.12)",
                            color: "var(--eh-amber-mid)",
                            border: "1px solid rgba(245, 158, 11, 0.3)",
                            fontWeight: 700,
                            fontSize: "0.78rem",
                          }}
                        />
                      ))}
                    </Stack>
                  </Box>

                  <Box>
                    <Divider
                      sx={{
                        my: 2,
                        borderColor: "rgb(var(--eh-line) / 0.08)",
                      }}
                    />

                    <Stack
                      direction="row"
                      spacing={1.5}
                      sx={{ alignItems: "center", mb: 1.5 }}
                    >
                      <MenuBookIcon sx={{ color: "var(--eh-blue)" }} />
                      <Typography
                        variant="subtitle1"
                        sx={{ fontWeight: 800, color: "var(--eh-ink)" }}
                      >
                        Recommended Practice Platforms
                      </Typography>
                    </Stack>

                    {(roadmap.practicePlatforms || []).map(
                      (platform, idx) => (
                        <Box key={idx} sx={{ mb: 1 }}>
                          <Typography
                            variant="subtitle2"
                            sx={{ fontWeight: 700, color: "var(--eh-blue)" }}
                          >
                            {platform.name}
                          </Typography>

                          <Typography
                            variant="caption"
                            sx={{ color: "rgb(var(--eh-soft) / 0.7)" }}
                          >
                            {platform.focus}
                          </Typography>
                        </Box>
                      )
                    )}
                  </Box>
                </Card>
              </Grid>

              {/* Learning Timeline */}
              <Grid size={{ xs: 12 }}>
                <Card
                  sx={{
                    p: 3,
                    borderRadius: "20px",
                    bgcolor: "rgb(var(--eh-card) / 0.65)",
                    backdropFilter: "blur(16px)",
                    border: "1px solid rgb(var(--eh-line) / 0.08)",
                  }}
                >
                  <Stack
                    direction="row"
                    spacing={1.5}
                    sx={{ alignItems: "center", mb: 3 }}
                  >
                    <TimelineIcon sx={{ color: "var(--eh-blue)" }} />
                    <Typography
                      variant="h6"
                      sx={{ fontWeight: 800, color: "var(--eh-ink)" }}
                    >
                      Execution Timeline
                    </Typography>
                  </Stack>

                  <Grid container spacing={2}>
                    {(roadmap.timeline || []).map((step, idx) => (
                      <Grid size={{ xs: 12, sm: 6, md: 3 }} key={idx}>
                        <Paper
                          elevation={0}
                          sx={{
                            p: 2.5,
                            height: "100%",
                            borderRadius: "16px",
                            bgcolor: "rgb(var(--eh-line) / 0.03)",
                            border: "1px solid rgb(var(--eh-line) / 0.08)",
                            display: "flex",
                            flexDirection: "column",
                            justifyContent: "space-between",
                          }}
                        >
                          <Box>
                            <Chip
                              label={step.duration}
                              size="small"
                              sx={{
                                mb: 1.5,
                                fontWeight: 800,
                                fontSize: "0.68rem",
                                bgcolor: "rgba(37, 99, 235, 0.2)",
                                color: "var(--eh-blue)",
                              }}
                            />

                            <Typography
                              variant="subtitle2"
                              sx={{ fontWeight: 800, color: "var(--eh-ink)", mb: 1 }}
                            >
                              {step.phase}
                            </Typography>

                            <Typography
                              variant="body2"
                              sx={{
                                color: "rgb(var(--eh-soft) / 0.7)",
                                fontSize: "0.82rem",
                              }}
                            >
                              {step.description}
                            </Typography>
                          </Box>
                        </Paper>
                      </Grid>
                    ))}
                  </Grid>
                </Card>
              </Grid>
            </Grid>
          </Box>
        </Box>
      )}
    </Box>
  );
}
