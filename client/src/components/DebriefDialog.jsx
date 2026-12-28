import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Box,
  Typography,
  Dialog,
  DialogContent,
  Stack,
  Chip,
  Button,
  CircularProgress,
  Alert,
  IconButton,
} from "@mui/material";

import CloseIcon from "@mui/icons-material/Close";
import PsychologyIcon from "@mui/icons-material/Psychology";
import ThumbUpAltIcon from "@mui/icons-material/ThumbUpAlt";
import FlagIcon from "@mui/icons-material/Flag";
import RefreshIcon from "@mui/icons-material/Refresh";
import VerifiedIcon from "@mui/icons-material/Verified";
import SmartToyIcon from "@mui/icons-material/SmartToy";

import API from "../services/api";

const severityColor = { high: "#f87171", medium: "#fbbf24", low: "#60a5fa" };

export default function DebriefDialog({ application, open, onClose }) {
  const navigate = useNavigate();
  const [debrief, setDebrief] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const load = async (refresh = false) => {
    if (!application) return;
    setLoading(true);
    setError("");
    try {
      const res = await API.post(`/applications/${application._id}/debrief`, { refresh });
      setDebrief(res.data.debrief);
    } catch (err) {
      setError(err.response?.data?.message || "Could not generate the debrief.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      setDebrief(null);
      load(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, application?._id]);

  const section = (icon, title, color) => (
    <Stack direction="row" spacing={1} sx={{ alignItems: "center", mb: 1.5, mt: 3 }}>
      {icon}
      <Typography sx={{ fontWeight: 800, color }}>{title}</Typography>
    </Stack>
  );

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="md"
      slotProps={{
        paper: {
          sx: {
            borderRadius: "20px",
            bgcolor: "rgb(var(--eh-panel) / 0.97)",
            backgroundImage: "none",
            backdropFilter: "blur(20px)",
            border: "1px solid rgb(var(--eh-line) / 0.1)",
            color: "var(--eh-ink)",
          },
        },
      }}
    >
      <DialogContent sx={{ p: { xs: 2.5, sm: 4 } }}>
        <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "flex-start" }}>
          <Box>
            <Chip
              icon={<PsychologyIcon sx={{ fontSize: "16px !important" }} />}
              label="AI REJECTION DEBRIEF"
              size="small"
              sx={{ mb: 1, fontWeight: 800, letterSpacing: "1px", fontSize: "0.68rem", color: "var(--eh-purple)", bgcolor: "rgba(168,85,247,0.15)", "& .MuiChip-icon": { color: "var(--eh-purple)" } }}
            />
            <Typography variant="h5" sx={{ fontWeight: 900 }}>
              {application?.job?.title} · {application?.job?.company}
            </Typography>
          </Box>
          <IconButton onClick={onClose} sx={{ color: "rgb(var(--eh-line) / 0.7)" }}><CloseIcon /></IconButton>
        </Stack>

        {loading && (
          <Box sx={{ textAlign: "center", py: 8 }}>
            <CircularProgress sx={{ color: "var(--eh-purple)" }} />
            <Typography sx={{ mt: 2, color: "rgb(var(--eh-soft) / 0.8)" }}>
              Comparing your profile with what this role needed...
            </Typography>
          </Box>
        )}

        {error && <Alert severity="error" sx={{ mt: 2, borderRadius: "12px" }}>{error}</Alert>}

        {debrief && !loading && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            {/* Headline + match */}
            <Box sx={{ mt: 2, p: 2.5, borderRadius: "16px", bgcolor: "rgba(168,85,247,0.08)", border: "1px solid rgba(168,85,247,0.25)", display: "flex", gap: 2.5, alignItems: "center", flexWrap: "wrap" }}>
              <Box sx={{ position: "relative", display: "inline-flex" }}>
                <CircularProgress variant="determinate" value={100} size={72} thickness={5} sx={{ color: "rgb(var(--eh-line) / 0.08)", position: "absolute" }} />
                <CircularProgress variant="determinate" value={debrief.matchScore || 0} size={72} thickness={5} sx={{ color: "var(--eh-purple)" }} />
                <Box sx={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Typography sx={{ fontWeight: 900 }}>{debrief.matchScore ?? 0}%</Typography>
                </Box>
              </Box>
              <Box sx={{ flex: 1, minWidth: 220 }}>
                <Typography variant="caption" sx={{ color: "rgb(var(--eh-soft) / 0.6)" }}>Skill match for this role</Typography>
                <Typography sx={{ fontWeight: 700, fontSize: "1.05rem" }}>{debrief.headline}</Typography>
              </Box>
            </Box>

            {/* Reasons */}
            {section(<PsychologyIcon sx={{ color: "var(--eh-red)" }} />, "Most likely reasons", "#fff")}
            <Stack spacing={1.2}>
              {(debrief.likelyReasons || []).map((r, i) => (
                <Box key={i} sx={{ p: 1.8, borderRadius: "12px", bgcolor: "rgb(var(--eh-line) / 0.03)", borderLeft: `4px solid ${severityColor[r.severity] || "#60a5fa"}` }}>
                  <Typography sx={{ fontWeight: 800 }}>{r.reason}</Typography>
                  <Typography variant="body2" sx={{ color: "rgb(var(--eh-soft) / 0.8)" }}>{r.detail}</Typography>
                </Box>
              ))}
            </Stack>

            {/* What worked */}
            {debrief.whatWorked?.length > 0 && (
              <>
                {section(<ThumbUpAltIcon sx={{ color: "var(--eh-green)" }} />, "What already worked", "#fff")}
                <Stack spacing={0.6}>
                  {debrief.whatWorked.map((w, i) => (
                    <Typography key={i} variant="body2" sx={{ color: "rgb(var(--eh-soft) / 0.85)" }}>✓ {w}</Typography>
                  ))}
                </Stack>
              </>
            )}

            {/* Missing skills -> verify */}
            {debrief.missingSkills?.length > 0 && (
              <>
                {section(<VerifiedIcon sx={{ color: "var(--eh-blue)" }} />, "Skills to build and verify", "#fff")}
                <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", rowGap: 1 }}>
                  {debrief.missingSkills.map((s) => (
                    <Chip
                      key={s}
                      label={`Verify ${s}`}
                      onClick={() => navigate(`/skill-passport?skill=${encodeURIComponent(s)}`)}
                      sx={{ fontWeight: 700, color: "var(--eh-blue-soft)", bgcolor: "rgba(37,99,235,0.15)", border: "1px solid rgba(96,165,250,0.3)", cursor: "pointer" }}
                    />
                  ))}
                </Stack>
              </>
            )}

            {/* 14-day plan */}
            {section(<FlagIcon sx={{ color: "var(--eh-amber)" }} />, "Your 14-day comeback plan", "#fff")}
            <Box sx={{ position: "relative", pl: 3 }}>
              <Box sx={{ position: "absolute", left: 8, top: 6, bottom: 6, width: 2, bgcolor: "rgba(251,191,36,0.3)" }} />
              {(debrief.plan || []).map((p, i) => (
                <motion.div key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.08 }}>
                  <Box sx={{ position: "relative", mb: 2 }}>
                    <Box sx={{ position: "absolute", left: -22, top: 4, width: 12, height: 12, borderRadius: "50%", bgcolor: "#fbbf24" }} />
                    <Typography variant="caption" sx={{ fontWeight: 800, color: "var(--eh-amber)" }}>
                      {p.days} · {p.focus}
                    </Typography>
                    <Typography variant="body2" sx={{ color: "rgb(var(--eh-soft) / 0.9)" }}>{p.task}</Typography>
                  </Box>
                </motion.div>
              ))}
            </Box>

            {debrief.nextStep && (
              <Alert severity="info" sx={{ borderRadius: "12px", mt: 1 }}>
                <strong>Do this today:</strong> {debrief.nextStep}
              </Alert>
            )}

            {debrief.encouragement && (
              <Typography sx={{ mt: 2.5, textAlign: "center", fontStyle: "italic", color: "rgb(var(--eh-soft) / 0.75)" }}>
                {debrief.encouragement}
              </Typography>
            )}

            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ mt: 3 }}>
              <Button fullWidth variant="contained" startIcon={<SmartToyIcon />} onClick={() => navigate("/mock-interview")} sx={{ borderRadius: "12px", fontWeight: 800 }}>
                Practise a mock interview
              </Button>
              <Button fullWidth variant="outlined" startIcon={<RefreshIcon />} onClick={() => load(true)} sx={{ borderRadius: "12px", fontWeight: 800 }}>
                Regenerate
              </Button>
            </Stack>
          </motion.div>
        )}
      </DialogContent>
    </Dialog>
  );
}
