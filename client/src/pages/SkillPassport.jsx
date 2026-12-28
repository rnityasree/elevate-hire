import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Box,
  Typography,
  Card,
  Button,
  Stack,
  Chip,
  TextField,
  CircularProgress,
  Alert,
  Dialog,
  DialogContent,
  LinearProgress,
  MenuItem,
  Select,
  Tooltip,
  IconButton,
} from "@mui/material";

import VerifiedIcon from "@mui/icons-material/Verified";
import GitHubIcon from "@mui/icons-material/GitHub";
import QuizIcon from "@mui/icons-material/Quiz";
import TimerIcon from "@mui/icons-material/Timer";
import CloseIcon from "@mui/icons-material/Close";
import AddIcon from "@mui/icons-material/Add";
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CancelIcon from "@mui/icons-material/Cancel";
import ShieldIcon from "@mui/icons-material/Shield";

import API from "../services/api";

const glass = {
  bgcolor: "rgb(var(--eh-card) / 0.65)",
  backdropFilter: "blur(16px)",
  border: "1px solid rgb(var(--eh-line) / 0.08)",
  borderRadius: "20px",
};

const inputSx = {
  "& .MuiInputBase-root": { color: "var(--eh-ink)", borderRadius: "12px", bgcolor: "rgb(var(--eh-line) / 0.03)" },
  "& .MuiOutlinedInput-notchedOutline": { borderColor: "rgb(var(--eh-line) / 0.12)" },
  "& .MuiInputLabel-root": { color: "rgb(var(--eh-soft) / 0.7)" },
};

function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export default function SkillPassport() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [passport, setPassport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // GitHub
  const [githubUser, setGithubUser] = useState("");
  const [githubLoading, setGithubLoading] = useState(false);
  const [githubResult, setGithubResult] = useState(null);
  const [githubError, setGithubError] = useState("");

  // New skill input
  const [newSkill, setNewSkill] = useState("");

  // Challenge
  const [challengeOpen, setChallengeOpen] = useState(false);
  const [challengeSkill, setChallengeSkill] = useState("");
  const [difficulty, setDifficulty] = useState("intermediate");
  const [challenge, setChallenge] = useState(null);
  const [challengeLoading, setChallengeLoading] = useState(false);
  const [challengeError, setChallengeError] = useState("");
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [timeLeft, setTimeLeft] = useState(0);
  const [result, setResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const timerRef = useRef(null);

  const loadPassport = async () => {
    try {
      const res = await API.get("/passport");
      setPassport(res.data);
      if (res.data.githubUsername) setGithubUser(res.data.githubUsername);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load your passport.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPassport();
  }, []);

  // Opened from the Copilot or a debrief with ?skill=React
  useEffect(() => {
    const skill = searchParams.get("skill");
    if (skill) {
      openChallenge(skill);
      setSearchParams({}, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  // Countdown
  useEffect(() => {
    if (!challenge || result) return undefined;
    timerRef.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(timerRef.current);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [challenge, result]);

  useEffect(() => {
    if (challenge && !result && timeLeft === 0 && !submitting) {
      submitChallenge();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft]);

  const openChallenge = (skill) => {
    setChallengeSkill(skill);
    setChallenge(null);
    setResult(null);
    setChallengeError("");
    setCurrent(0);
    setAnswers([]);
    setChallengeOpen(true);
  };

  const closeChallenge = () => {
    clearInterval(timerRef.current);
    setChallengeOpen(false);
    setChallenge(null);
    if (result?.passed) loadPassport();
    setResult(null);
  };

  const startChallenge = async () => {
    setChallengeLoading(true);
    setChallengeError("");
    try {
      const res = await API.post("/passport/challenge/start", { skill: challengeSkill, difficulty });
      setChallenge(res.data);
      setAnswers(new Array(res.data.questions.length).fill(null));
      setCurrent(0);
      setTimeLeft(res.data.timeLimitSec);
    } catch (err) {
      setChallengeError(err.response?.data?.message || "Could not create the challenge. Try again.");
    } finally {
      setChallengeLoading(false);
    }
  };

  const submitChallenge = async () => {
    if (!challenge || submitting) return;
    setSubmitting(true);
    clearInterval(timerRef.current);
    try {
      const res = await API.post("/passport/challenge/submit", {
        challengeId: challenge.challengeId,
        answers,
      });
      setResult(res.data);
    } catch (err) {
      setChallengeError(err.response?.data?.message || "Submission failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const scanGithub = async () => {
    if (!githubUser.trim()) return;
    setGithubLoading(true);
    setGithubError("");
    setGithubResult(null);
    try {
      const res = await API.post("/passport/github", { username: githubUser.trim() });
      setGithubResult(res.data);
      loadPassport();
    } catch (err) {
      setGithubError(err.response?.data?.message || "GitHub scan failed.");
    } finally {
      setGithubLoading(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "60vh" }}>
        <CircularProgress size={56} />
      </Box>
    );
  }

  const skills = passport?.skills || [];
  const trust = passport?.trustScore || 0;
  const q = challenge?.questions?.[current];

  return (
    <Box sx={{ width: "100%", maxWidth: 1280, mx: "auto", px: { xs: 2, sm: 3 }, py: 3, display: "flex", flexDirection: "column", gap: 4 }}>
      {/* Header */}
      <Box sx={{ textAlign: "center", pt: 1 }}>
        <Chip
          label="PROOF, NOT CLAIMS"
          size="small"
          sx={{ mb: 2, fontWeight: 800, fontSize: "0.7rem", letterSpacing: "1.2px", color: "var(--eh-blue)", bgcolor: "rgba(37, 99, 235, 0.12)", border: "1px solid rgba(96, 165, 250, 0.3)", borderRadius: "20px", px: 1 }}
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
          Verified Skill Passport
        </Typography>
        <Typography variant="body1" sx={{ color: "rgb(var(--eh-soft) / 0.8)", maxWidth: 640, mx: "auto" }}>
          Anyone can list skills. Prove yours with a 5-minute AI challenge or your GitHub code, and recruiters see a verified badge.
        </Typography>
      </Box>

      {error && <Alert severity="error" sx={{ borderRadius: "12px" }}>{error}</Alert>}

      {/* Top row: trust score + GitHub */}
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 2fr" }, gap: 3 }}>
        <Card sx={{ ...glass, p: 3, display: "flex", alignItems: "center", gap: 3 }}>
          <Box sx={{ position: "relative", display: "inline-flex" }}>
            <CircularProgress variant="determinate" value={100} size={110} thickness={5} sx={{ color: "rgb(var(--eh-line) / 0.08)", position: "absolute" }} />
            <CircularProgress variant="determinate" value={trust} size={110} thickness={5} sx={{ color: "var(--eh-green)" }} />
            <Box sx={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column" }}>
              <Typography variant="h5" sx={{ fontWeight: 900, color: "var(--eh-ink)" }}>{trust}%</Typography>
            </Box>
          </Box>
          <Box>
            <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
              <ShieldIcon sx={{ color: "var(--eh-green)" }} />
              <Typography variant="h6" sx={{ fontWeight: 800, color: "var(--eh-ink)" }}>Trust Score</Typography>
            </Stack>
            <Typography variant="body2" sx={{ color: "rgb(var(--eh-soft) / 0.8)", mt: 0.5 }}>
              {passport?.verifiedCount || 0} of {skills.length} skills verified
            </Typography>
            <Typography variant="caption" sx={{ color: "rgb(var(--eh-soft) / 0.6)" }}>
              Verified skills rank you higher with employers.
            </Typography>
          </Box>
        </Card>

        <Card sx={{ ...glass, p: 3 }}>
          <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", mb: 1 }}>
            <GitHubIcon sx={{ color: "var(--eh-ink)" }} />
            <Typography variant="h6" sx={{ fontWeight: 800, color: "var(--eh-ink)" }}>Verify with your code</Typography>
          </Stack>
          <Typography variant="body2" sx={{ color: "rgb(var(--eh-soft) / 0.75)", mb: 2 }}>
            We read your public repositories and verify skills that your projects actually use.
          </Typography>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
            <TextField
              fullWidth
              size="small"
              label="GitHub username"
              value={githubUser}
              onChange={(e) => setGithubUser(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && scanGithub()}
              sx={inputSx}
            />
            <Button
              variant="contained"
              onClick={scanGithub}
              disabled={githubLoading || !githubUser.trim()}
              startIcon={githubLoading ? <CircularProgress size={18} color="inherit" /> : <GitHubIcon />}
              sx={{ borderRadius: "12px", fontWeight: 800, px: 3, whiteSpace: "nowrap", bgcolor: "#24292f", "&:hover": { bgcolor: "#32383f" } }}
            >
              {githubLoading ? "Scanning..." : "Scan GitHub"}
            </Button>
          </Stack>

          {githubError && <Alert severity="error" sx={{ mt: 2, borderRadius: "12px" }}>{githubError}</Alert>}

          {githubResult && (
            <Box sx={{ mt: 2 }}>
              <Alert severity="success" sx={{ borderRadius: "12px", mb: 1.5 }}>
                Analysed {githubResult.reposAnalysed} repositories. {githubResult.verified.length} skill(s) verified. {githubResult.summary}
              </Alert>
              {githubResult.discovered?.length > 0 && (
                <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", rowGap: 1, alignItems: "center" }}>
                  <Typography variant="caption" sx={{ color: "rgb(var(--eh-soft) / 0.7)" }}>
                    Also found in your code:
                  </Typography>
                  {githubResult.discovered.map((d) => (
                    <Tooltip key={d.skill} title={d.evidence || ""}>
                      <Chip size="small" label={d.skill} onClick={() => openChallenge(d.skill)} sx={{ color: "var(--eh-blue-soft)", bgcolor: "rgba(37,99,235,0.15)" }} />
                    </Tooltip>
                  ))}
                </Stack>
              )}
            </Box>
          )}
        </Card>
      </Box>

      {/* Add a skill */}
      <Card sx={{ ...glass, p: 2.5 }}>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ alignItems: { sm: "center" } }}>
          <Typography sx={{ fontWeight: 800, color: "var(--eh-ink)", whiteSpace: "nowrap" }}>Verify any skill:</Typography>
          <TextField
            fullWidth
            size="small"
            placeholder="e.g. Python, SQL, Docker, React"
            value={newSkill}
            onChange={(e) => setNewSkill(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && newSkill.trim() && openChallenge(newSkill.trim())}
            sx={inputSx}
          />
          <Button
            variant="outlined"
            startIcon={<AddIcon />}
            disabled={!newSkill.trim()}
            onClick={() => openChallenge(newSkill.trim())}
            sx={{ borderRadius: "12px", fontWeight: 800, whiteSpace: "nowrap", color: "var(--eh-green)", borderColor: "rgba(52,211,153,0.4)" }}
          >
            Take challenge
          </Button>
        </Stack>
      </Card>

      {/* Skills grid */}
      {skills.length === 0 ? (
        <Card sx={{ ...glass, p: 5, textAlign: "center" }}>
          <Typography color="text.secondary">
            No skills found yet. Upload your resume or type a skill above to take your first challenge.
          </Typography>
        </Card>
      ) : (
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", md: "repeat(3, 1fr)" }, gap: 2 }}>
          {skills.map((s, i) => (
            <motion.div key={s.name} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
              <Card
                sx={{
                  ...glass,
                  p: 2.5,
                  height: "100%",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  gap: 1.5,
                  borderColor: s.verified ? "rgba(52, 211, 153, 0.45)" : "rgb(var(--eh-line) / 0.08)",
                  boxShadow: s.verified ? "0 0 24px rgba(52, 211, 153, 0.12)" : "none",
                }}
              >
                <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "flex-start" }} spacing={1}>
                  <Typography variant="h6" sx={{ fontWeight: 800, color: "var(--eh-ink)", wordBreak: "break-word" }}>
                    {s.name}
                  </Typography>
                  {s.verified ? (
                    <Chip
                      icon={s.method === "github" ? <GitHubIcon sx={{ fontSize: "16px !important" }} /> : <VerifiedIcon sx={{ fontSize: "16px !important" }} />}
                      label="Verified"
                      size="small"
                      sx={{ fontWeight: 800, color: "var(--eh-green)", bgcolor: "rgba(16,185,129,0.15)", border: "1px solid rgba(52,211,153,0.4)", "& .MuiChip-icon": { color: "var(--eh-green)" } }}
                    />
                  ) : (
                    <Chip label="Claimed" size="small" sx={{ fontWeight: 700, color: "rgb(var(--eh-soft) / 0.7)", bgcolor: "rgb(var(--eh-line) / 0.05)" }} />
                  )}
                </Stack>

                <Typography variant="body2" sx={{ color: "rgb(var(--eh-soft) / 0.7)", minHeight: 20 }}>
                  {s.verified ? s.evidence : "Listed on your resume, not yet proven."}
                </Typography>

                {!s.verified ? (
                  <Button
                    size="small"
                    variant="contained"
                    startIcon={<QuizIcon />}
                    onClick={() => openChallenge(s.name)}
                    sx={{ alignSelf: "flex-start", borderRadius: "10px", fontWeight: 800, bgcolor: "#059669", "&:hover": { bgcolor: "#047857" } }}
                  >
                    Verify now
                  </Button>
                ) : (
                  <Typography variant="caption" sx={{ color: "rgb(var(--eh-soft) / max(0.5, var(--eh-soft-min)))" }}>
                    {s.method === "quiz" ? `Score ${s.score}%` : "Code evidence"} · {s.verifiedAt ? new Date(s.verifiedAt).toLocaleDateString() : ""}
                  </Typography>
                )}
              </Card>
            </motion.div>
          ))}
        </Box>
      )}

      {/* Challenge dialog */}
      <Dialog
        open={challengeOpen}
        onClose={challenge && !result ? undefined : closeChallenge}
        fullWidth
        maxWidth="sm"
        slotProps={{ paper: { sx: { ...glass, bgcolor: "rgb(var(--eh-panel) / 0.97)", backgroundImage: "none", color: "var(--eh-ink)" } } }}
      >
        <DialogContent sx={{ p: { xs: 2.5, sm: 4 } }}>
          <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", mb: 2 }}>
            <Typography variant="h6" sx={{ fontWeight: 900 }}>
              {challengeSkill} Challenge
            </Typography>
                        <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
              {challenge && !result && (
                <Chip
                  icon={<TimerIcon sx={{ fontSize: "18px !important" }} />}
                  label={formatTime(timeLeft)}
                  sx={{ fontWeight: 800, color: timeLeft < 60 ? "var(--eh-red)" : "var(--eh-amber)", bgcolor: "rgb(var(--eh-line) / 0.06)", "& .MuiChip-icon": { color: "inherit" } }}
                />
              )}
              <Tooltip title={challenge && !result ? "Quit without submitting" : "Close"}>
                <IconButton onClick={closeChallenge} sx={{ color: "rgb(var(--eh-line) / 0.7)" }}><CloseIcon /></IconButton>
              </Tooltip>
            </Stack>
          </Stack>

          {challengeError && <Alert severity="error" sx={{ mb: 2, borderRadius: "12px" }}>{challengeError}</Alert>}

          {/* Step 1: intro */}
          {!challenge && !result && (
            <Box>
              <Typography sx={{ color: "rgb(var(--eh-soft) / 0.85)", mb: 2 }}>
                5 practical questions · 5 minutes · score 4/5 to earn a verified badge. Questions are generated fresh by AI every time.
              </Typography>
              <Typography variant="caption" sx={{ color: "rgb(var(--eh-soft) / 0.6)" }}>Difficulty</Typography>
              <Select
                fullWidth
                size="small"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                sx={{ mt: 0.5, mb: 3, color: "var(--eh-ink)", borderRadius: "12px", "& .MuiOutlinedInput-notchedOutline": { borderColor: "rgb(var(--eh-line) / 0.15)" } }}
              >
                <MenuItem value="beginner">Beginner</MenuItem>
                <MenuItem value="intermediate">Intermediate</MenuItem>
                <MenuItem value="advanced">Advanced</MenuItem>
              </Select>
              <Button
                fullWidth
                variant="contained"
                onClick={startChallenge}
                disabled={challengeLoading}
                startIcon={challengeLoading ? <CircularProgress size={18} color="inherit" /> : <QuizIcon />}
                sx={{ py: 1.4, borderRadius: "12px", fontWeight: 800, bgcolor: "#059669", "&:hover": { bgcolor: "#047857" } }}
              >
                {challengeLoading ? "Generating your questions..." : "Start challenge"}
              </Button>
            </Box>
          )}

          {/* Step 2: questions */}
          {challenge && !result && q && (
            <AnimatePresence mode="wait">
              <motion.div key={current} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.2 }}>
                <LinearProgress
                  variant="determinate"
                  value={((current + 1) / challenge.questions.length) * 100}
                  sx={{ mb: 2, height: 6, borderRadius: 3, bgcolor: "rgb(var(--eh-line) / 0.08)", "& .MuiLinearProgress-bar": { bgcolor: "#34d399" } }}
                />
                <Typography variant="caption" sx={{ color: "rgb(var(--eh-soft) / 0.6)" }}>
                  Question {current + 1} of {challenge.questions.length}
                </Typography>
                <Typography
                  sx={{
                    mt: 1,
                    mb: 2.5,
                    fontWeight: 700,
                    whiteSpace: "pre-wrap",
                    fontFamily: q.question.includes("\n") ? "ui-monospace, Consolas, monospace" : "inherit",
                    fontSize: q.question.includes("\n") ? "0.9rem" : "1.05rem",
                  }}
                >
                  {q.question}
                </Typography>
                <Stack spacing={1.2}>
                  {q.options.map((opt, idx) => {
                    const selected = answers[current] === idx;
                    return (
                      <Box
                        key={idx}
                        onClick={() => setAnswers((a) => a.map((v, i) => (i === current ? idx : v)))}
                        sx={{
                          p: 1.6,
                          borderRadius: "12px",
                          cursor: "pointer",
                          whiteSpace: "pre-wrap",
                          border: `1px solid ${selected ? "#34d399" : "rgb(var(--eh-line) / 0.12)"}`,
                          bgcolor: selected ? "rgba(16,185,129,0.15)" : "rgb(var(--eh-line) / 0.03)",
                          transition: "all 0.15s",
                          "&:hover": { borderColor: "#34d399" },
                        }}
                      >
                        <Typography variant="body2" sx={{ fontWeight: selected ? 800 : 500 }}>
                          {String.fromCharCode(65 + idx)}. {opt}
                        </Typography>
                      </Box>
                    );
                  })}
                </Stack>
                <Stack direction="row" sx={{ justifyContent: "space-between", mt: 3 }}>
                  <Button disabled={current === 0} onClick={() => setCurrent((c) => c - 1)} sx={{ color: "rgb(var(--eh-soft) / 0.8)" }}>
                    Back
                  </Button>
                  {current < challenge.questions.length - 1 ? (
                    <Button variant="contained" disabled={answers[current] === null} onClick={() => setCurrent((c) => c + 1)} sx={{ borderRadius: "10px", fontWeight: 800 }}>
                      Next
                    </Button>
                  ) : (
                    <Button
                      variant="contained"
                      disabled={answers.some((a) => a === null) || submitting}
                      onClick={submitChallenge}
                      sx={{ borderRadius: "10px", fontWeight: 800, bgcolor: "#059669", "&:hover": { bgcolor: "#047857" } }}
                    >
                      {submitting ? "Checking..." : "Submit"}
                    </Button>
                  )}
                </Stack>
              </motion.div>
            </AnimatePresence>
          )}

          {/* Step 3: result */}
          {result && (
            <Box>
              <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 200, damping: 12 }}>
                <Box sx={{ textAlign: "center", mb: 3 }}>
                  {result.passed ? (
                    <EmojiEventsIcon sx={{ fontSize: 72, color: "var(--eh-amber)" }} />
                  ) : (
                    <QuizIcon sx={{ fontSize: 64, color: "var(--eh-blue)" }} />
                  )}
                  <Typography variant="h5" sx={{ fontWeight: 900, mt: 1 }}>
                    {result.passed ? `${result.skill} verified!` : result.timedOut ? "Time's up" : "Almost there"}
                  </Typography>
                  <Typography sx={{ color: "rgb(var(--eh-soft) / 0.8)" }}>
                    You scored {result.score}/{result.total}.{" "}
                    {result.passed ? "The badge is now on your passport and visible to employers." : "Review the answers below and try again with fresh questions."}
                  </Typography>
                </Box>
              </motion.div>

              <Stack spacing={1.5} sx={{ maxHeight: 300, overflowY: "auto", pr: 1 }}>
                {result.review.map((r, i) => (
                  <Box key={i} sx={{ p: 1.5, borderRadius: "12px", bgcolor: "rgb(var(--eh-line) / 0.04)", border: "1px solid rgb(var(--eh-line) / 0.08)" }}>
                    <Stack direction="row" spacing={1} sx={{ alignItems: "flex-start" }}>
                      {r.correct ? <CheckCircleIcon sx={{ color: "var(--eh-green)", fontSize: 20, mt: 0.2 }} /> : <CancelIcon sx={{ color: "var(--eh-red)", fontSize: 20, mt: 0.2 }} />}
                      <Box>
                        <Typography variant="body2" sx={{ fontWeight: 700, whiteSpace: "pre-wrap" }}>{r.question}</Typography>
                        <Typography variant="caption" sx={{ color: "var(--eh-green)", display: "block" }}>
                          Answer: {r.options[r.correctAnswer]}
                        </Typography>
                        <Typography variant="caption" sx={{ color: "rgb(var(--eh-soft) / 0.7)" }}>{r.explanation}</Typography>
                      </Box>
                    </Stack>
                  </Box>
                ))}
              </Stack>

              <Stack direction="row" spacing={1.5} sx={{ mt: 3 }}>
                {!result.passed && (
                  <Button fullWidth variant="contained" onClick={() => openChallenge(result.skill)} sx={{ borderRadius: "12px", fontWeight: 800 }}>
                    Try again
                  </Button>
                )}
                <Button fullWidth variant="outlined" onClick={closeChallenge} sx={{ borderRadius: "12px", fontWeight: 800 }}>
                  Done
                </Button>
              </Stack>
            </Box>
          )}
        </DialogContent>
      </Dialog>
    </Box>
  );
}
