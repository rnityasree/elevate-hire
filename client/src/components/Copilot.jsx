import { useEffect, useRef, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Box,
  Typography,
  IconButton,
  TextField,
  Stack,
  Chip,
  Button,
  Avatar,
  Tooltip,
} from "@mui/material";

import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import CloseIcon from "@mui/icons-material/Close";
import SendIcon from "@mui/icons-material/Send";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import VerifiedIcon from "@mui/icons-material/Verified";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import WorkIcon from "@mui/icons-material/Work";

import API from "../services/api";

const STORAGE_KEY = "elevate-copilot-chat";

function loadSaved() {
  try {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY) || "null");
  } catch {
    return null;
  }
}

// Render **bold** and line breaks without a markdown library
function RichText({ text }) {
  return (
    <>
      {String(text)
        .split("\n")
        .map((line, li) => (
          <Typography key={li} variant="body2" sx={{ lineHeight: 1.55, minHeight: line ? "auto" : 8 }}>
            {line.split(/(\*\*[^*]+\*\*)/g).map((part, pi) =>
              part.startsWith("**") && part.endsWith("**") ? (
                <strong key={pi}>{part.slice(2, -2)}</strong>
              ) : (
                <span key={pi}>{part}</span>
              )
            )}
          </Typography>
        ))}
    </>
  );
}

export default function Copilot() {
  const navigate = useNavigate();
  const location = useLocation();

  const saved = loadSaved();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState(saved?.messages || []);
  const [suggestions, setSuggestions] = useState(saved?.suggestions || []);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const [unread, setUnread] = useState(!saved);
  const bottomRef = useRef(null);

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ messages, suggestions }));
    } catch {
      /* storage unavailable, keep in memory */
    }
  }, [messages, suggestions]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, thinking, open]);

  // Proactive greeting the first time the panel opens
  useEffect(() => {
    if (!open || messages.length) return;
    setUnread(false);
    setThinking(true);
    API.get("/copilot/welcome")
      .then((res) => {
        setMessages([{ role: "assistant", text: res.data.reply, actions: res.data.actions || [] }]);
        setSuggestions(res.data.suggestions || []);
      })
      .catch(() => {
        setMessages([{ role: "assistant", text: "Hi! I'm Elevate, your career copilot. How can I help?", actions: [] }]);
      })
      .finally(() => setThinking(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const send = async (text) => {
    const message = (text ?? input).trim();
    if (!message || thinking) return;
    setInput("");
    setSuggestions([]);

    const history = messages.map((m) => ({ role: m.role, text: m.text }));
    setMessages((m) => [...m, { role: "user", text: message }]);
    setThinking(true);

    try {
      const res = await API.post("/copilot/chat", { message, history, page: location.pathname });
      setMessages((m) => [...m, { role: "assistant", text: res.data.reply, actions: res.data.actions || [] }]);
      setSuggestions(res.data.suggestions || []);
    } catch (err) {
      setMessages((m) => [
        ...m,
        { role: "assistant", text: err.response?.data?.message || "I couldn't connect to the server. Is the backend running?", actions: [] },
      ]);
    } finally {
      setThinking(false);
    }
  };

  const runAction = (a) => {
    if (a.type === "navigate") navigate(a.path);
    if (a.type === "challenge") navigate(`/skill-passport?skill=${encodeURIComponent(a.skill)}`);
    if (a.type === "job") navigate("/jobs");
  };

  const reset = () => {
    setMessages([]);
    setSuggestions([]);
    setOpen(false);
    setTimeout(() => setOpen(true), 50);
  };

  return (
    <>
      {/* Floating button */}
      <AnimatePresence>
        {!open && (
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0 }}
            style={{ position: "fixed", right: 24, bottom: 24, zIndex: 1400 }}
          >
            <Tooltip title="Ask Elevate, your career copilot" placement="left">
              <Box
                onClick={() => setOpen(true)}
                sx={{
                  position: "relative",
                  width: 64,
                  height: 64,
                  borderRadius: "50%",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background: "linear-gradient(135deg, #2563eb, #7c3aed)",
                  boxShadow: "0 10px 30px rgba(124, 58, 237, 0.5)",
                  "&::before": {
                    content: '""',
                    position: "absolute",
                    inset: -4,
                    borderRadius: "50%",
                    border: "2px solid rgba(124, 58, 237, 0.5)",
                    animation: "copilotPulse 2s infinite",
                  },
                  "@keyframes copilotPulse": {
                    "0%": { transform: "scale(1)", opacity: 1 },
                    "100%": { transform: "scale(1.35)", opacity: 0 },
                  },
                }}
              >
                <AutoAwesomeIcon sx={{ color: "#fff", fontSize: 30 }} />
                {unread && (
                  <Box sx={{ position: "absolute", top: 4, right: 4, width: 14, height: 14, borderRadius: "50%", bgcolor: "#f43f5e", border: "2px solid #0b0f19" }} />
                )}
              </Box>
            </Tooltip>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Chat panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 40, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 260, damping: 24 }}
            style={{ position: "fixed", right: 16, bottom: 16, zIndex: 1400 }}
          >
            <Box
              sx={{
                width: { xs: "calc(100vw - 32px)", sm: 400 },
                height: { xs: "75vh", sm: 600 },
                maxHeight: "calc(100vh - 32px)",
                display: "flex",
                flexDirection: "column",
                borderRadius: "22px",
                overflow: "hidden",
                bgcolor: "rgba(11, 15, 25, 0.97)",
                backdropFilter: "blur(20px)",
                border: "1px solid rgba(124, 58, 237, 0.35)",
                boxShadow: "0 25px 60px rgba(0,0,0,0.6)",
                color: "var(--eh-ink)",
              }}
            >
              {/* Header */}
              <Box sx={{ p: 2, display: "flex", alignItems: "center", gap: 1.5, background: "linear-gradient(135deg, rgba(37,99,235,0.35), rgba(124,58,237,0.35))" }}>
                <Avatar sx={{ background: "linear-gradient(135deg, #2563eb, #7c3aed)", width: 40, height: 40 }}>
                  <AutoAwesomeIcon />
                </Avatar>
                <Box sx={{ flex: 1 }}>
                  <Typography sx={{ fontWeight: 900 }}>Elevate Copilot</Typography>
                  <Stack direction="row" spacing={0.7} sx={{ alignItems: "center" }}>
                    <Box sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: "#34d399" }} />
                    <Typography variant="caption" sx={{ color: "rgb(var(--eh-soft) / 0.8)" }}>
                      Knows your profile, jobs & applications
                    </Typography>
                  </Stack>
                </Box>
                <Tooltip title="New chat">
                  <IconButton size="small" onClick={reset} sx={{ color: "rgb(var(--eh-line) / 0.8)" }}><RestartAltIcon /></IconButton>
                </Tooltip>
                <IconButton size="small" onClick={() => setOpen(false)} sx={{ color: "rgb(var(--eh-line) / 0.8)" }}><CloseIcon /></IconButton>
              </Box>

              {/* Messages */}
              <Box sx={{ flex: 1, overflowY: "auto", p: 2, display: "flex", flexDirection: "column", gap: 1.5 }}>
                {messages.map((m, i) => (
                  <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
                    <Box sx={{ display: "flex", justifyContent: m.role === "user" ? "flex-end" : "flex-start" }}>
                      <Box
                        sx={{
                          maxWidth: "88%",
                          px: 1.8,
                          py: 1.2,
                          borderRadius: m.role === "user" ? "16px 16px 4px 16px" : "16px 16px 16px 4px",
                          bgcolor: m.role === "user" ? "#2563eb" : "rgb(var(--eh-line) / 0.06)",
                          border: m.role === "user" ? "none" : "1px solid rgb(var(--eh-line) / 0.08)",
                        }}
                      >
                        <RichText text={m.text} />
                      </Box>
                    </Box>

                    {/* Action buttons and job cards */}
                    {m.actions?.length > 0 && (
                      <Stack spacing={1} sx={{ mt: 1, ml: 0.5, maxWidth: "88%" }}>
                        {m.actions.map((a, ai) =>
                          a.type === "job" ? (
                            <Box
                              key={ai}
                              onClick={() => runAction(a)}
                              sx={{ p: 1.5, borderRadius: "12px", cursor: "pointer", bgcolor: "rgba(37,99,235,0.1)", border: "1px solid rgba(96,165,250,0.3)", "&:hover": { borderColor: "#60a5fa" } }}
                            >
                              <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center" }} spacing={1}>
                                <Stack direction="row" spacing={1} sx={{ alignItems: "center", minWidth: 0 }}>
                                  <WorkIcon sx={{ color: "var(--eh-blue)", fontSize: 18 }} />
                                  <Box sx={{ minWidth: 0 }}>
                                    <Typography variant="body2" sx={{ fontWeight: 800 }} noWrap>{a.job.title}</Typography>
                                    <Typography variant="caption" sx={{ color: "rgb(var(--eh-soft) / 0.7)" }} noWrap>
                                      {a.job.company} · {a.job.location}
                                    </Typography>
                                  </Box>
                                </Stack>
                                <Chip size="small" label={`${a.job.match}%`} sx={{ fontWeight: 800, color: a.job.match >= 70 ? "var(--eh-green)" : "var(--eh-amber)", bgcolor: "rgb(var(--eh-line) / 0.06)" }} />
                              </Stack>
                            </Box>
                          ) : (
                            <Button
                              key={ai}
                              size="small"
                              variant="outlined"
                              onClick={() => runAction(a)}
                              startIcon={a.type === "challenge" ? <VerifiedIcon /> : null}
                              endIcon={a.type === "navigate" ? <ArrowForwardIcon /> : null}
                              sx={{
                                alignSelf: "flex-start",
                                borderRadius: "10px",
                                textTransform: "none",
                                fontWeight: 700,
                                color: a.type === "challenge" ? "var(--eh-green)" : "var(--eh-purple-soft)",
                                borderColor: a.type === "challenge" ? "rgba(52,211,153,0.45)" : "rgba(196,181,253,0.45)",
                              }}
                            >
                              {a.label}
                            </Button>
                          )
                        )}
                      </Stack>
                    )}
                  </motion.div>
                ))}

                {thinking && (
                  <Box sx={{ display: "flex", gap: 0.6, px: 1.8, py: 1.4, borderRadius: "16px", bgcolor: "rgb(var(--eh-line) / 0.06)", alignSelf: "flex-start" }}>
                    {[0, 1, 2].map((d) => (
                      <motion.div
                        key={d}
                        animate={{ y: [0, -5, 0] }}
                        transition={{ repeat: Infinity, duration: 0.8, delay: d * 0.15 }}
                        style={{ width: 7, height: 7, borderRadius: "50%", background: "#a78bfa" }}
                      />
                    ))}
                  </Box>
                )}
                <div ref={bottomRef} />
              </Box>

              {/* Suggestions */}
              {suggestions.length > 0 && !thinking && (
                <Stack direction="row" spacing={1} sx={{ px: 2, pb: 1, overflowX: "auto", "&::-webkit-scrollbar": { display: "none" } }}>
                  {suggestions.map((s) => (
                    <Chip
                      key={s}
                      label={s}
                      size="small"
                      onClick={() => send(s)}
                      sx={{ flexShrink: 0, color: "var(--eh-purple-soft)", bgcolor: "rgba(124,58,237,0.15)", border: "1px solid rgba(167,139,250,0.3)", cursor: "pointer" }}
                    />
                  ))}
                </Stack>
              )}

              {/* Input */}
              <Box sx={{ p: 1.5, borderTop: "1px solid rgb(var(--eh-line) / 0.08)", display: "flex", gap: 1 }}>
                <TextField
                  fullWidth
                  size="small"
                  placeholder="Ask about jobs, skills, interviews..."
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      send();
                    }
                  }}
                  sx={{
                    "& .MuiInputBase-root": { color: "var(--eh-ink)", borderRadius: "12px", bgcolor: "rgb(var(--eh-line) / 0.04)" },
                    "& .MuiOutlinedInput-notchedOutline": { borderColor: "rgb(var(--eh-line) / 0.12)" },
                  }}
                />
                <IconButton
                  onClick={() => send()}
                  disabled={!input.trim() || thinking}
                  sx={{ background: "linear-gradient(135deg, #2563eb, #7c3aed)", color: "#fff", borderRadius: "12px", "&.Mui-disabled": { opacity: 0.4, color: "var(--eh-ink)" } }}
                >
                  <SendIcon fontSize="small" />
                </IconButton>
              </Box>
            </Box>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
