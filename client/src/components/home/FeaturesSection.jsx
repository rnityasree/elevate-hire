import React from "react";
import {
  Box,
  Paper,
  Typography,
  Chip,
  alpha,
  useTheme,
  Container,
} from "@mui/material";

import {
  Description,
  Psychology,
  Work,
  School,
  Verified,
  SmartToy,
  Speed,
  Storefront,
  RestartAlt,
} from "@mui/icons-material";

import HomeSection from "./layout/HomeSection";
import SectionHeader from "./layout/SectionHeader";

const features = [
  {
    icon: <Verified sx={{ fontSize: 28 }} />,
    title: "Verified Skill Passport",
    isNew: true,
    description:
      "Prove skills with timed AI challenges or your GitHub code. Recruiters see verified badges, not just claims.",
  },
  {
    icon: <SmartToy sx={{ fontSize: 28 }} />,
    title: "Elevate AI Copilot",
    isNew: true,
    description:
      "A career assistant that knows your resume, skills and applications, and answers with actions you can click.",
  },
  {
    icon: <Speed sx={{ fontSize: 28 }} />,
    title: "Career Readiness Score",
    isNew: true,
    description:
      "One score out of 100 for how job-ready you are, with the single next step that will raise it most.",
  },
  {
    icon: <RestartAlt sx={{ fontSize: 28 }} />,
    title: "Rejection Debrief",
    isNew: true,
    description:
      "Didn't get the job? See the likely reasons and get a personal 14-day comeback plan.",
  },
  {
    icon: <Storefront sx={{ fontSize: 28 }} />,
    title: "Peer Marketplace",
    isNew: true,
    description:
      "Book 1-on-1 sessions with seniors who just cracked it. Pay in tokens, earn them back by teaching.",
  },
  {
    icon: <Work sx={{ fontSize: 28 }} />,
    title: "Smart Job Matching",
    description:
      "Every job shows your match %, the skills you have and the ones you're missing.",
  },
  {
    icon: <Description sx={{ fontSize: 28 }} />,
    title: "Resume & ATS Analysis",
    description:
      "AI-powered resume review, ATS scoring, and improvement suggestions tailored to real job specs.",
  },
  {
    icon: <Psychology sx={{ fontSize: 28 }} />,
    title: "AI Interview Prep",
    description:
      "Practise with role-specific questions and a full AI mock interview before the real one.",
  },
  {
    icon: <School sx={{ fontSize: 28 }} />,
    title: "Personal Career Roadmap",
    description:
      "An AI roadmap built around the skills you already have, linked to detailed roadmaps for every role.",
  },
];

function FeaturesSection() {
  const theme = useTheme();

  return (
    <HomeSection id="features" sx={{ py: { xs: 8, md: 10 } }}>
      <Container maxWidth="lg">
        <SectionHeader
          title="Powerful Features"
          subtitle="From proving your skills to landing the offer: everything in one place."
        />

        {/* Responsive CSS Grid for equal sizing and multi-column centering */}
        <Box
          sx={{
            mt: 4,
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              sm: "repeat(2, 1fr)",
              md: "repeat(3, 1fr)",
            },
            gap: 3,
            justifyContent: "center",
            alignItems: "stretch",
            width: "100%",
          }}
        >
          {features.map((feature) => (
            <Paper
              key={feature.title}
              elevation={0}
              sx={{
                borderRadius: "16px",
                p: { xs: 3, sm: 3.5 },
                display: "flex",
                flexDirection: "column",
                alignItems: "flex-start",
                position: "relative",
                bgcolor: "rgb(var(--eh-panel) / 0.6)",
                backdropFilter: "blur(12px)",
                border: `1px solid ${alpha(theme.palette.primary.main, 0.18)}`,
                transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                boxSizing: "border-box",

                "&:hover": {
                  transform: "translateY(-6px)",
                  borderColor: alpha(theme.palette.primary.main, 0.45),
                  boxShadow: "0 12px 30px rgba(37, 99, 235, 0.2)",
                  bgcolor: "rgb(var(--eh-panel) / 0.8)",
                },
              }}
            >
              <Box
                sx={{
                  width: 52,
                  height: 52,
                  borderRadius: "12px",
                  background:
                    "linear-gradient(135deg, #2563eb 0%, #7c3aed 100%)",
                  color: "#fff",
                  display: "flex",
                  justifyContent: "center",
                  alignItems: "center",
                  mb: 2.5,
                  boxShadow: "0 6px 16px rgba(37, 99, 235, 0.35)",
                }}
              >
                {feature.icon}
              </Box>

              <Typography
                variant="h6"
                sx={{
                  fontWeight: 700,
                  mb: 1,
                  color: "var(--eh-ink-2)",
                  fontSize: "1.1rem",
                }}
              >
                {feature.title}
              </Typography>

              {feature.isNew && (
                <Chip
                  label="NEW"
                  size="small"
                  sx={{
                    position: "absolute",
                    top: 16,
                    right: 16,
                    height: 22,
                    fontSize: "0.65rem",
                    fontWeight: 800,
                    letterSpacing: "0.8px",
                    color: "var(--eh-green)",
                    bgcolor: "rgba(16, 185, 129, 0.12)",
                    border: "1px solid rgba(52, 211, 153, 0.35)",
                  }}
                />
              )}

              <Typography
                variant="body2"
                sx={{
                  color: "var(--eh-grey)",
                  lineHeight: 1.6,
                  fontSize: "0.925rem",
                }}
              >
                {feature.description}
              </Typography>
            </Paper>
          ))}
        </Box>
      </Container>
    </HomeSection>
  );
}

export default FeaturesSection;