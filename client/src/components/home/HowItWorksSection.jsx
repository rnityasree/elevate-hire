import React from "react";
import {
  Box,
  Paper,
  Typography,
  alpha,
  useTheme,
  Container,
} from "@mui/material";

import SectionHeader from "./layout/SectionHeader";

const steps = [
  {
    number: "01",
    title: "Upload Your Resume",
    description:
      "Create your profile and upload your resume. AI extracts your skills and checks your ATS score instantly.",
  },
  {
    number: "02",
    title: "See Where You Stand",
    description:
      "Get your Career Readiness Score, your best job matches, and the exact skills holding you back.",
  },
  {
    number: "03",
    title: "Prove & Improve",
    description:
      "Verify skills with AI challenges or your GitHub, follow a personal roadmap, and book peer sessions to close gaps.",
  },
  {
    number: "04",
    title: "Apply With Confidence",
    description:
      "Apply with a verified profile recruiters trust, and turn every rejection into a 14-day comeback plan.",
  },
];

function HowItWorksSection() {
  const theme = useTheme();

  return (
    <Box id="how-it-works" component="section" sx={{ py: { xs: 8, md: 10 }, width: "100%" }}>
      <Container maxWidth="lg">
        <SectionHeader
          title="How It Works"
          subtitle="Start your career journey in four simple steps."
        />

        {/* CSS Grid to force 4 side-by-side columns on desktop */}
        <Box
          sx={{
            mt: 5,
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              sm: "repeat(2, 1fr)",
              md: "repeat(4, 1fr)",
            },
            gap: 3,
            justifyContent: "center",
            alignItems: "stretch",
            width: "100%",
          }}
        >
          {steps.map((step) => (
            <Paper
              key={step.number}
              elevation={0}
              sx={{
                borderRadius: "18px",
                p: { xs: 3, sm: 3.5 },
                border: `1px solid ${alpha(theme.palette.primary.main, 0.18)}`,
                bgcolor: "rgb(var(--eh-panel) / 0.6)",
                backdropFilter: "blur(12px)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                textAlign: "center",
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
                  width: 56,
                  height: 56,
                  borderRadius: "50%",
                  background:
                    "linear-gradient(135deg, #2563eb 0%, #7c3aed 100%)",
                  color: "#fff",
                  display: "flex",
                  justifyContent: "center",
                  alignItems: "center",
                  fontWeight: 800,
                  fontSize: "1.15rem",
                  mb: 2.5,
                  boxShadow: "0 6px 16px rgba(37, 99, 235, 0.35)",
                }}
              >
                {step.number}
              </Box>

              <Typography
                variant="h6"
                sx={{ fontWeight: 700, mb: 1, fontSize: "1.05rem" }}
                color="var(--eh-ink-2)"
              >
                {step.title}
              </Typography>

              <Typography
                variant="body2"
                sx={{ color: "var(--eh-grey)", lineHeight: 1.6, fontSize: "0.9rem" }}
              >
                {step.description}
              </Typography>
            </Paper>
          ))}
        </Box>
      </Container>
    </Box>
  );
}

export default HowItWorksSection;