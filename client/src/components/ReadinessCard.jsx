import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Box, Typography, Paper, Button, Stack, Chip, Skeleton, Tooltip } from "@mui/material";

import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import RocketLaunchIcon from "@mui/icons-material/RocketLaunch";
import DescriptionIcon from "@mui/icons-material/Description";
import VerifiedIcon from "@mui/icons-material/Verified";
import WorkIcon from "@mui/icons-material/Work";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";

import API from "../services/api";

const PART_STYLE = {
  resume: { icon: <DescriptionIcon sx={{ fontSize: 18 }} />, color: "var(--eh-green)" },
  proof: { icon: <VerifiedIcon sx={{ fontSize: 18 }} />, color: "var(--eh-green)" },
  jobFit: { icon: <WorkIcon sx={{ fontSize: 18 }} />, color: "var(--eh-blue)" },
  activity: { icon: <TrendingUpIcon sx={{ fontSize: 18 }} />, color: "var(--eh-amber-mid)" },
};

const glass = {
  bgcolor: "rgb(var(--eh-card) / 0.65)",
  backdropFilter: "blur(16px)",
  border: "1px solid rgb(var(--eh-line) / 0.08)",
  borderRadius: "20px",
};

// Ring drawn with SVG so the score animates smoothly
// The server sends one colour per level; this is the readable text version for light mode too
const LEVEL_TEXT = { "#34d399": "var(--eh-green)", "#60a5fa": "var(--eh-blue)", "#fbbf24": "var(--eh-amber)", "#f87171": "var(--eh-red)" };

function ScoreRing({ score, color }) {
  const size = 168;
  const stroke = 14;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <Box sx={{ position: "relative", width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="rgb(var(--eh-line) / 0.08)" strokeWidth={stroke} fill="none" />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - score / 100) }}
          transition={{ duration: 1.2, ease: "easeOut" }}
        />
      </svg>
      <Box sx={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <Typography sx={{ fontWeight: 900, fontSize: "2.8rem", color: "var(--eh-ink)", lineHeight: 1 }}>{score}</Typography>
        <Typography variant="caption" sx={{ color: "rgb(var(--eh-soft) / 0.7)", fontWeight: 700 }}>out of 100</Typography>
      </Box>
    </Box>
  );
}

export default function ReadinessCard() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    API.get("/readiness")
      .then((res) => setData(res.data))
      .catch(() => setFailed(true));
  }, []);

  if (failed) return null;

  if (!data) {
    return <Skeleton variant="rounded" height={230} sx={{ borderRadius: "20px", bgcolor: "rgb(var(--eh-line) / 0.05)" }} />;
  }

  return (
    <Paper elevation={0} sx={{ ...glass, p: { xs: 2.5, md: 3.5 }, backgroundImage: "none" }}>
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "auto 1fr" }, gap: { xs: 3, md: 4 }, alignItems: "center" }}>
        {/* Score */}
        <Stack sx={{ alignItems: "center", gap: 1.5 }}>
          <ScoreRing score={data.score} color={data.level.color} />
          <Chip
            label={data.level.label}
            sx={{ fontWeight: 800, color: LEVEL_TEXT[data.level.color] || data.level.color, bgcolor: "rgb(var(--eh-line) / 0.05)", border: `1px solid ${data.level.color}55` }}
          />
        </Stack>

        {/* Breakdown + next action */}
        <Box>
          <Stack direction="row" spacing={1} sx={{ alignItems: "center", mb: 0.5 }}>
            <RocketLaunchIcon sx={{ color: "var(--eh-blue)" }} />
            <Typography variant="h5" sx={{ fontWeight: 800, color: "var(--eh-ink)", letterSpacing: "-0.5px" }}>
              Career Readiness Score
            </Typography>
          </Stack>
          <Typography variant="body2" sx={{ color: "rgb(var(--eh-soft) / 0.7)", mb: 2.5 }}>
            How ready you are for your target roles, based on your resume, proven skills, job matches and applications.
          </Typography>

          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)" }, gap: 2, mb: 2.5 }}>
            {data.breakdown.map((part, i) => {
              const style = PART_STYLE[part.key];
              return (
                <Tooltip key={part.key} title={`Counts for ${part.weight}% of your score`} placement="top">
                  <Box sx={{ p: 1.6, borderRadius: "14px", bgcolor: "rgb(var(--eh-line) / 0.03)", border: "1px solid rgb(var(--eh-line) / 0.06)" }}>
                    <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", mb: 1 }}>
                      <Stack direction="row" spacing={0.8} sx={{ alignItems: "center", color: style.color }}>
                        {style.icon}
                        <Typography sx={{ fontWeight: 800, color: "var(--eh-ink)", fontSize: "0.92rem" }}>{part.label}</Typography>
                      </Stack>
                      <Typography sx={{ fontWeight: 900, color: style.color }}>{part.value}</Typography>
                    </Stack>
                    <Box sx={{ height: 6, borderRadius: 3, bgcolor: "rgb(var(--eh-line) / 0.08)", overflow: "hidden" }}>
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${part.value}%` }}
                        transition={{ duration: 1, delay: 0.15 * i, ease: "easeOut" }}
                        style={{ height: "100%", background: style.color, borderRadius: 3 }}
                      />
                    </Box>
                    <Typography variant="caption" sx={{ color: "rgb(var(--eh-soft) / 0.6)", mt: 0.8, display: "block" }}>
                      {part.hint}
                    </Typography>
                  </Box>
                </Tooltip>
              );
            })}
          </Box>

          {/* Next best action */}
          <Box
            sx={{
              p: 1.8,
              borderRadius: "14px",
              background: "linear-gradient(135deg, rgba(37,99,235,0.18), rgba(124,58,237,0.18))",
              border: "1px solid rgba(124,58,237,0.35)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 2,
              flexWrap: "wrap",
            }}
          >
            <Box sx={{ minWidth: 0, flex: 1 }}>
              <Typography variant="caption" sx={{ color: "var(--eh-purple-soft)", fontWeight: 800, letterSpacing: "0.5px" }}>
                YOUR NEXT BEST STEP
              </Typography>
              <Typography sx={{ color: "var(--eh-ink)", fontWeight: 600 }}>{data.nextAction.text}</Typography>
            </Box>
            <Button
              variant="contained"
              endIcon={<ArrowForwardIcon />}
              onClick={() => navigate(data.nextAction.path)}
              sx={{ borderRadius: "12px", fontWeight: 800, textTransform: "none", whiteSpace: "nowrap", background: "linear-gradient(135deg, #2563eb, #7c3aed)" }}
            >
              {data.nextAction.label}
            </Button>
          </Box>
        </Box>
      </Box>
    </Paper>
  );
}
