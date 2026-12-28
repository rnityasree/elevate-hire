import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Box,
  Typography,
  Card,
  Button,
  Stack,
  Chip,
  Avatar,
  Rating,
  TextField,
  Dialog,
  DialogContent,
  InputAdornment,
  Alert,
  Snackbar,
  Select,
  MenuItem,
  Slider,
  IconButton,
  Tooltip,
} from "@mui/material";

import StorefrontIcon from "@mui/icons-material/Storefront";
import AddIcon from "@mui/icons-material/Add";
import SearchIcon from "@mui/icons-material/Search";
import TollIcon from "@mui/icons-material/Toll";
import VerifiedIcon from "@mui/icons-material/Verified";
import CodeIcon from "@mui/icons-material/Code";
import RecordVoiceOverIcon from "@mui/icons-material/RecordVoiceOver";
import DescriptionIcon from "@mui/icons-material/Description";
import PsychologyIcon from "@mui/icons-material/Psychology";
import ExploreIcon from "@mui/icons-material/Explore";
import AppsIcon from "@mui/icons-material/Apps";
import ScheduleIcon from "@mui/icons-material/Schedule";
import BoltIcon from "@mui/icons-material/Bolt";
import EventAvailableIcon from "@mui/icons-material/EventAvailable";
import CloseIcon from "@mui/icons-material/Close";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import GroupsIcon from "@mui/icons-material/Groups";

import API from "../services/api";

// ---------------------------------------------------------------------------
// Demo listings (front-end only). Swap for an API call when the backend is ready.
// ---------------------------------------------------------------------------
const DEMO_SERVICES = [
  {
    id: "s1",
    sellerName: "Aarav Sharma",
    role: "Final-year CSE · SDE intern at a fintech startup",
    title: "Frontend system design + live React code review",
    category: "Code Review",
    rating: 4.9,
    reviewsCount: 28,
    sessions: 64,
    price: 35,
    duration: 45,
    skills: ["React", "JavaScript", "System Design"],
    verified: ["React", "JavaScript"],
    response: "< 2 hrs",
    color: "#2563eb",
  },
  {
    id: "s2",
    sellerName: "Meera Iyer",
    role: "Placed via campus drive · Backend engineer",
    title: "Mock technical interview: DSA + Node.js backend round",
    category: "Mock Interview",
    rating: 5.0,
    reviewsCount: 42,
    sessions: 97,
    price: 50,
    duration: 60,
    skills: ["DSA", "Node.js", "Express"],
    verified: ["Node.js", "Express"],
    response: "< 1 hr",
    color: "#7c3aed",
  },
  {
    id: "s3",
    sellerName: "Rohan Gupta",
    role: "Product design fellow · 3 internships",
    title: "Line-by-line resume and portfolio critique",
    category: "Resume Review",
    rating: 4.8,
    reviewsCount: 19,
    sessions: 40,
    price: 25,
    duration: 30,
    skills: ["Resume", "Portfolio", "Figma"],
    verified: ["Figma"],
    response: "< 4 hrs",
    color: "#db2777",
  },
  {
    id: "s4",
    sellerName: "Kavya Reddy",
    role: "ICPC regionalist · 1800+ on LeetCode",
    title: "Crack medium/hard DSA: patterns, not memorising",
    category: "DSA Coaching",
    rating: 4.9,
    reviewsCount: 56,
    sessions: 120,
    price: 40,
    duration: 60,
    skills: ["DSA", "Java", "C++"],
    verified: ["Java"],
    response: "< 3 hrs",
    color: "#059669",
  },
  {
    id: "s5",
    sellerName: "Ishaan Verma",
    role: "DevOps intern · AWS certified",
    title: "Dockerise and deploy your MERN project in one session",
    category: "Code Review",
    rating: 4.7,
    reviewsCount: 23,
    sessions: 31,
    price: 45,
    duration: 60,
    skills: ["Docker", "AWS", "CI/CD"],
    verified: ["Docker"],
    response: "< 6 hrs",
    color: "#0891b2",
  },
  {
    id: "s6",
    sellerName: "Ananya Nair",
    role: "MS admit, TU Munich · Scholarship holder",
    title: "Study-abroad roadmap: shortlisting, SOP and scholarships",
    category: "Career Guidance",
    rating: 4.9,
    reviewsCount: 34,
    sessions: 58,
    price: 30,
    duration: 45,
    skills: ["SOP", "GRE", "Scholarships"],
    verified: [],
    response: "< 12 hrs",
    color: "#d97706",
  },
  {
    id: "s7",
    sellerName: "Siddharth Rao",
    role: "Full stack intern · Tailwind contributor",
    title: "Tailwind CSS crash session: rebuild your UI in an hour",
    category: "Code Review",
    rating: 4.6,
    reviewsCount: 12,
    sessions: 18,
    price: 20,
    duration: 45,
    skills: ["Tailwind CSS", "CSS", "React"],
    verified: ["CSS"],
    response: "< 2 hrs",
    color: "#0284c7",
  },
  {
    id: "s8",
    sellerName: "Nikhil Joshi",
    role: "HR-round champion · 4 offers",
    title: "HR and behavioural round practice with honest feedback",
    category: "Mock Interview",
    rating: 4.8,
    reviewsCount: 31,
    sessions: 66,
    price: 30,
    duration: 30,
    skills: ["Communication", "Behavioural", "HR Round"],
    verified: [],
    response: "< 1 hr",
    color: "#9333ea",
  },
];

const CATEGORIES = [
  { name: "All", icon: <AppsIcon /> },
  { name: "Code Review", icon: <CodeIcon /> },
  { name: "Mock Interview", icon: <RecordVoiceOverIcon /> },
  { name: "Resume Review", icon: <DescriptionIcon /> },
  { name: "DSA Coaching", icon: <PsychologyIcon /> },
  { name: "Career Guidance", icon: <ExploreIcon /> },
];

const STARTING_TOKENS = 120;
const STORE_KEY = "elevate-marketplace";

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

const norm = (s) => String(s || "").toLowerCase().replace(/[\s._-]/g, "");

const initials = (name) =>
  name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

// Next three days, three slots each
function upcomingSlots() {
  const days = [];
  for (let d = 1; d <= 3; d++) {
    const date = new Date();
    date.setDate(date.getDate() + d);
    days.push({
      label: date.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" }),
      times: ["10:00 AM", "4:00 PM", "7:30 PM"],
    });
  }
  return days;
}

function loadStore() {
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY) || "null") || {};
  } catch {
    return {};
  }
}

export default function Marketplace() {
  const navigate = useNavigate();
  const saved = loadStore();

  const [tokens, setTokens] = useState(saved.tokens ?? STARTING_TOKENS);
  const [myListings, setMyListings] = useState(saved.myListings || []);
  const [bookings, setBookings] = useState(saved.bookings || []);

  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("recommended");
  const [skillGaps, setSkillGaps] = useState([]);

  const [bookingService, setBookingService] = useState(null);
  const [slot, setSlot] = useState(null);
  const [note, setNote] = useState("");
  const [bookingDone, setBookingDone] = useState(false);

  const [offerOpen, setOfferOpen] = useState(false);
  const [offer, setOffer] = useState({ title: "", category: "Code Review", price: 30, duration: 45, skills: "" });

  const [toast, setToast] = useState(null);

  // Remember wallet, bookings and listings in this browser
  useEffect(() => {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({ tokens, myListings, bookings }));
    } catch {
      /* storage unavailable */
    }
  }, [tokens, myListings, bookings]);

  // Personalise: which skills is the student missing across their job matches? (no AI call)
  useEffect(() => {
    API.get("/jobs")
      .then((res) => {
        const counts = {};
        (Array.isArray(res.data) ? res.data : []).forEach((job) =>
          (job.missingSkills || []).forEach((s) => {
            counts[s] = (counts[s] || 0) + 1;
          })
        );
        setSkillGaps(
          Object.entries(counts)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5)
            .map(([skill]) => skill)
        );
      })
      .catch(() => setSkillGaps([]));
  }, []);

  const gapSet = useMemo(() => new Set(skillGaps.map(norm)), [skillGaps]);
  const fillsGap = (service) => service.skills.filter((s) => gapSet.has(norm(s)));

  const allServices = useMemo(() => [...myListings, ...DEMO_SERVICES], [myListings]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = allServices.filter((s) => {
      const inCategory = category === "All" || s.category === category;
      const inSearch =
        !q ||
        s.title.toLowerCase().includes(q) ||
        s.sellerName.toLowerCase().includes(q) ||
        s.skills.some((k) => k.toLowerCase().includes(q));
      return inCategory && inSearch;
    });
    const score = (s) => fillsGap(s).length * 10 + s.rating;
    return [...list].sort((a, b) => {
      if (a.mine !== b.mine) return a.mine ? -1 : 1;
      if (sort === "rating") return b.rating - a.rating || b.reviewsCount - a.reviewsCount;
      if (sort === "price") return a.price - b.price;
      return score(b) - score(a);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allServices, category, search, sort, gapSet]);

  const recommended = useMemo(
    () => DEMO_SERVICES.filter((s) => fillsGap(s).length > 0).slice(0, 3),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [gapSet]
  );

  const openBooking = (service) => {
    setBookingService(service);
    setSlot(null);
    setNote("");
    setBookingDone(false);
  };

  const confirmBooking = () => {
    if (!bookingService || !slot) return;
    if (tokens < bookingService.price) {
      setToast({ type: "error", text: "Not enough tokens. Offer a session to earn more." });
      return;
    }
    setTokens((t) => t - bookingService.price);
    setBookings((b) => [
      {
        id: `b${Date.now()}`,
        serviceId: bookingService.id,
        title: bookingService.title,
        sellerName: bookingService.sellerName,
        color: bookingService.color,
        price: bookingService.price,
        duration: bookingService.duration,
        slot,
        note,
      },
      ...b,
    ]);
    setBookingDone(true);
  };

  const cancelBooking = (booking) => {
    setBookings((b) => b.filter((x) => x.id !== booking.id));
    setTokens((t) => t + booking.price);
    setToast({ type: "info", text: `Cancelled. ${booking.price} tokens refunded.` });
  };

  const publishOffer = () => {
    if (!offer.title.trim()) return;
    const user = (() => {
      try {
        return JSON.parse(localStorage.getItem("user") || "{}");
      } catch {
        return {};
      }
    })();
    const listing = {
      id: `m${Date.now()}`,
      mine: true,
      sellerName: user.name || "You",
      role: "Your listing",
      title: offer.title.trim(),
      category: offer.category,
      rating: 0,
      reviewsCount: 0,
      sessions: 0,
      price: offer.price,
      duration: offer.duration,
      skills: offer.skills.split(",").map((s) => s.trim()).filter(Boolean),
      verified: [],
      response: "< 1 hr",
      color: "#2563eb",
    };
    setMyListings((l) => [listing, ...l]);
    setOfferOpen(false);
    setOffer({ title: "", category: "Code Review", price: 30, duration: 45, skills: "" });
    setCategory("All");
    setToast({ type: "success", text: "Your session is live. You'll earn tokens every time someone books it." });
  };

  const removeListing = (id) => setMyListings((l) => l.filter((x) => x.id !== id));

  // -------------------------------------------------------------------------
  // Service card
  // -------------------------------------------------------------------------
  const renderCard = (s, compact = false) => {
    const gaps = fillsGap(s);
    return (
      <Card
        sx={{
          ...glass,
          p: 2.5,
          height: "100%",
          display: "flex",
          flexDirection: "column",
          gap: 1.6,
          position: "relative",
          transition: "all 0.25s ease",
          borderColor: s.mine ? "rgba(96,165,250,0.45)" : gaps.length ? "rgba(52,211,153,0.35)" : "rgb(var(--eh-line) / 0.08)",
          "&:hover": { transform: "translateY(-4px)", boxShadow: `0 14px 34px -10px ${s.color}66` },
        }}
      >
        {/* Seller */}
        <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
          <Avatar sx={{ width: 46, height: 46, fontWeight: 800, background: `linear-gradient(135deg, ${s.color}, ${s.color}99)` }}>
            {initials(s.sellerName)}
          </Avatar>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Stack direction="row" spacing={0.6} sx={{ alignItems: "center" }}>
              <Typography sx={{ fontWeight: 800, color: "var(--eh-ink)" }} noWrap>
                {s.sellerName}
              </Typography>
              {s.verified?.length > 0 && (
                <Tooltip title={`Verified on Skill Passport: ${s.verified.join(", ")}`}>
                  <VerifiedIcon sx={{ fontSize: 18, color: "var(--eh-green)" }} />
                </Tooltip>
              )}
            </Stack>
            <Typography variant="caption" sx={{ color: "rgb(var(--eh-soft) / 0.7)", display: "block" }} noWrap>
              {s.role}
            </Typography>
          </Box>
          {s.mine && (
            <Tooltip title="Remove listing">
              <IconButton size="small" onClick={() => removeListing(s.id)} sx={{ color: "rgb(var(--eh-line) / 0.6)" }}>
                <CloseIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
        </Stack>

        {/* Title */}
        <Typography sx={{ fontWeight: 800, color: "var(--eh-ink)", fontSize: compact ? "1rem" : "1.05rem", lineHeight: 1.35, minHeight: compact ? 0 : 48 }}>
          {s.title}
        </Typography>

        {/* Skills */}
        <Stack direction="row" spacing={0.8} sx={{ flexWrap: "wrap", rowGap: 0.8 }}>
          {s.skills.map((k) => {
            const isGap = gapSet.has(norm(k));
            const isVerified = s.verified?.some((v) => norm(v) === norm(k));
            return (
              <Chip
                key={k}
                size="small"
                icon={isVerified ? <VerifiedIcon /> : undefined}
                label={k}
                sx={{
                  fontWeight: 700,
                  fontSize: "0.72rem",
                  color: isGap ? "var(--eh-green)" : "var(--eh-blue-soft)",
                  bgcolor: isGap ? "rgba(16,185,129,0.14)" : "rgba(37,99,235,0.14)",
                  border: `1px solid ${isGap ? "rgba(52,211,153,0.35)" : "rgba(96,165,250,0.25)"}`,
                  "& .MuiChip-icon": { color: "inherit", fontSize: 14 },
                }}
              />
            );
          })}
        </Stack>

        {gaps.length > 0 && !compact && (
          <Typography variant="caption" sx={{ color: "var(--eh-green)", fontWeight: 700, display: "flex", alignItems: "center", gap: 0.5 }}>
            <TrendingUpIcon sx={{ fontSize: 16 }} /> Teaches {gaps.join(", ")}, missing from your job matches
          </Typography>
        )}

        {/* Meta */}
        <Stack direction="row" spacing={2} sx={{ alignItems: "center", flexWrap: "wrap", rowGap: 0.5, color: "rgb(var(--eh-soft) / 0.75)" }}>
          {s.reviewsCount > 0 ? (
            <Stack direction="row" spacing={0.5} sx={{ alignItems: "center" }}>
              <Rating value={s.rating} precision={0.1} readOnly size="small" />
              <Typography variant="caption" sx={{ fontWeight: 700 }}>
                {s.rating.toFixed(1)} ({s.reviewsCount})
              </Typography>
            </Stack>
          ) : (
            <Chip size="small" label="New" sx={{ fontWeight: 800, color: "var(--eh-blue)", bgcolor: "rgba(37,99,235,0.15)" }} />
          )}
          <Typography variant="caption" sx={{ display: "flex", alignItems: "center", gap: 0.4 }}>
            <ScheduleIcon sx={{ fontSize: 14 }} /> {s.duration} min
          </Typography>
          <Typography variant="caption" sx={{ display: "flex", alignItems: "center", gap: 0.4 }}>
            <BoltIcon sx={{ fontSize: 14 }} /> Replies {s.response}
          </Typography>
        </Stack>

        {/* Price + action */}
        <Box sx={{ mt: "auto", pt: 1.5, borderTop: "1px solid rgb(var(--eh-line) / 0.06)", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1 }}>
          <Box>
            <Typography sx={{ fontWeight: 900, color: "var(--eh-amber)", fontSize: "1.25rem", display: "flex", alignItems: "center", gap: 0.5 }}>
              <TollIcon sx={{ fontSize: 20 }} /> {s.price}
            </Typography>
            <Typography variant="caption" sx={{ color: "rgb(var(--eh-soft) / max(0.55, var(--eh-soft-min)))" }}>
              {s.sessions > 0 ? `${s.sessions} sessions done` : "tokens / session"}
            </Typography>
          </Box>
          {s.mine ? (
            <Chip label="Live" size="small" sx={{ fontWeight: 800, color: "var(--eh-green)", bgcolor: "rgba(16,185,129,0.15)" }} />
          ) : (
            <Button
              variant="contained"
              startIcon={<EventAvailableIcon />}
              onClick={() => openBooking(s)}
              sx={{ borderRadius: "12px", fontWeight: 800, textTransform: "none", bgcolor: "#2563eb", "&:hover": { bgcolor: "#1d4ed8" } }}
            >
              Book
            </Button>
          )}
        </Box>
      </Card>
    );
  };

  const slots = upcomingSlots();

  return (
    <Box sx={{ width: "100%", maxWidth: 1280, mx: "auto", px: { xs: 2, sm: 3 }, py: 3, display: "flex", flexDirection: "column", gap: 4 }}>
      {/* Header */}
      <Box sx={{ textAlign: "center", pt: 1 }}>
        <Chip
          icon={<GroupsIcon sx={{ fontSize: "16px !important", color: "var(--eh-blue) !important" }} />}
          label="LEARN FROM STUDENTS WHO JUST DID IT"
          size="small"
          sx={{ mb: 2, fontWeight: 800, fontSize: "0.7rem", letterSpacing: "1.2px", color: "var(--eh-blue)", bgcolor: "rgba(37, 99, 235, 0.12)", border: "1px solid rgba(96, 165, 250, 0.3)", borderRadius: "20px", px: 1 }}
        />
        <Typography
          variant="h3"
          sx={{
            fontWeight: 900,
            background: "linear-gradient(135deg, var(--eh-head-1) 20%, var(--eh-head-2) 60%, var(--eh-head-3) 100%)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            fontSize: { xs: "2rem", sm: "2.75rem", md: "3.25rem" },
            mb: 1,
          }}
        >
          Peer Marketplace
        </Typography>
        <Typography variant="body1" sx={{ color: "rgb(var(--eh-soft) / 0.8)", maxWidth: 660, mx: "auto" }}>
          Book 1-on-1 sessions with seniors who cracked the interview, the internship or the admit you're aiming for. Pay in tokens, earn them back by teaching what you know.
        </Typography>
      </Box>

      {/* Wallet + how it works */}
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 2fr" }, gap: 3 }}>
        <Card
          sx={{
            ...glass,
            p: 3,
            background: "linear-gradient(135deg, rgba(37,99,235,0.35), rgba(124,58,237,0.35))",
            border: "1px solid rgba(124,58,237,0.35)",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            gap: 2,
          }}
        >
          <Box>
            <Typography variant="caption" sx={{ color: "rgb(var(--eh-soft) / 0.85)", fontWeight: 700 }}>
              Your token wallet
            </Typography>
            <AnimatePresence mode="wait">
              <motion.div key={tokens} initial={{ y: -8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 8, opacity: 0 }}>
                <Typography sx={{ fontWeight: 900, fontSize: "2.6rem", color: "var(--eh-ink)", display: "flex", alignItems: "center", gap: 1, lineHeight: 1.2 }}>
                  <TollIcon sx={{ fontSize: 36, color: "var(--eh-amber)" }} /> {tokens}
                </Typography>
              </motion.div>
            </AnimatePresence>
            <Typography variant="body2" sx={{ color: "rgb(var(--eh-soft) / 0.8)" }}>
              {bookings.length} upcoming session{bookings.length === 1 ? "" : "s"} · {myListings.length} listing{myListings.length === 1 ? "" : "s"}
            </Typography>
          </Box>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setOfferOpen(true)}
            sx={{ borderRadius: "12px", fontWeight: 800, textTransform: "none", bgcolor: "#fff", color: "#1e3a8a", "&:hover": { bgcolor: "#e0e7ff" } }}
          >
            Offer a session &amp; earn tokens
          </Button>
        </Card>

        <Card sx={{ ...glass, p: 3 }}>
          <Typography sx={{ fontWeight: 800, color: "var(--eh-ink)", mb: 2 }}>How it works</Typography>
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(3, 1fr)" }, gap: 2 }}>
            {[
              { icon: <SearchIcon />, title: "Find a senior", text: "Filter by what you need: code review, mock interviews, DSA or study abroad." },
              { icon: <EventAvailableIcon />, title: "Book with tokens", text: "Pick a slot. Tokens are refunded if you cancel." },
              { icon: <TollIcon />, title: "Teach to earn", text: "List what you're good at and earn tokens when juniors book you." },
            ].map((step, i) => (
              <Box key={step.title} sx={{ p: 2, borderRadius: "14px", bgcolor: "rgb(var(--eh-line) / 0.03)", border: "1px solid rgb(var(--eh-line) / 0.06)" }}>
                <Stack direction="row" spacing={1} sx={{ alignItems: "center", mb: 0.8 }}>
                  <Avatar sx={{ width: 28, height: 28, fontSize: 14, fontWeight: 800, bgcolor: "rgba(37,99,235,0.25)", color: "var(--eh-blue-soft)" }}>{i + 1}</Avatar>
                  <Typography sx={{ fontWeight: 800, color: "var(--eh-ink)", fontSize: "0.95rem" }}>{step.title}</Typography>
                </Stack>
                <Typography variant="body2" sx={{ color: "rgb(var(--eh-soft) / 0.75)" }}>
                  {step.text}
                </Typography>
              </Box>
            ))}
          </Box>
        </Card>
      </Box>

      {/* Recommended for skill gaps */}
      {recommended.length > 0 && (
        <Box>
          <Stack direction="row" spacing={1} sx={{ alignItems: "center", mb: 1.5 }}>
            <AutoAwesomeIcon sx={{ color: "var(--eh-green)" }} />
            <Typography variant="h6" sx={{ fontWeight: 800, color: "var(--eh-ink)" }}>
              Picked for your skill gaps
            </Typography>
          </Stack>
          <Typography variant="body2" sx={{ color: "rgb(var(--eh-soft) / 0.7)", mb: 2 }}>
            Based on skills missing from your job matches: {skillGaps.join(", ")}.
          </Typography>
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", md: "repeat(3, 1fr)" }, gap: 2.5 }}>
            {recommended.map((s) => (
              <Box key={s.id}>{renderCard(s, true)}</Box>
            ))}
          </Box>
        </Box>
      )}

      {/* My upcoming sessions */}
      {bookings.length > 0 && (
        <Card sx={{ ...glass, p: 3 }}>
          <Stack direction="row" spacing={1} sx={{ alignItems: "center", mb: 2 }}>
            <ScheduleIcon sx={{ color: "var(--eh-amber)" }} />
            <Typography variant="h6" sx={{ fontWeight: 800, color: "var(--eh-ink)" }}>
              My upcoming sessions
            </Typography>
          </Stack>
          <Stack spacing={1.5}>
            {bookings.map((b) => (
              <Box
                key={b.id}
                sx={{ p: 1.8, borderRadius: "14px", bgcolor: "rgb(var(--eh-line) / 0.03)", border: "1px solid rgb(var(--eh-line) / 0.06)", display: "flex", alignItems: "center", gap: 2, flexWrap: "wrap" }}
              >
                <Avatar sx={{ fontWeight: 800, background: `linear-gradient(135deg, ${b.color}, ${b.color}99)` }}>{initials(b.sellerName)}</Avatar>
                <Box sx={{ flex: 1, minWidth: 200 }}>
                  <Typography sx={{ fontWeight: 800, color: "var(--eh-ink)" }}>{b.title}</Typography>
                  <Typography variant="caption" sx={{ color: "rgb(var(--eh-soft) / 0.75)" }}>
                    with {b.sellerName} · {b.slot} · {b.duration} min
                  </Typography>
                </Box>
                <Chip label={`${b.price} tokens`} size="small" sx={{ fontWeight: 800, color: "var(--eh-amber)", bgcolor: "rgba(245,158,11,0.12)" }} />
                <Button size="small" onClick={() => cancelBooking(b)} sx={{ color: "var(--eh-red)", fontWeight: 700, textTransform: "none" }}>
                  Cancel &amp; refund
                </Button>
              </Box>
            ))}
          </Stack>
        </Card>
      )}

      {/* Filters */}
      <Card sx={{ ...glass, p: 2.5, display: "flex", flexDirection: "column", gap: 2 }}>
        <Stack direction={{ xs: "column", md: "row" }} spacing={2} sx={{ alignItems: { md: "center" } }}>
          <TextField
            fullWidth
            size="small"
            placeholder="Search sessions, skills or seniors..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={inputSx}
            slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchIcon sx={{ color: "rgb(var(--eh-soft) / 0.6)" }} /></InputAdornment> } }}
          />
          <Select
            size="small"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            sx={{ minWidth: 230, flexShrink: 0, color: "var(--eh-ink)", borderRadius: "12px", "& .MuiOutlinedInput-notchedOutline": { borderColor: "rgb(var(--eh-line) / 0.12)" } }}
          >
            <MenuItem value="recommended">Sort: Recommended</MenuItem>
            <MenuItem value="rating">Sort: Top rated</MenuItem>
            <MenuItem value="price">Sort: Lowest price</MenuItem>
          </Select>
        </Stack>
        <Stack direction="row" spacing={1} sx={{ overflowX: "auto", pb: 0.5, "&::-webkit-scrollbar": { height: 4 } }}>
          {CATEGORIES.map((c) => {
            const active = category === c.name;
            return (
              <Chip
                key={c.name}
                icon={c.icon}
                label={c.name}
                onClick={() => setCategory(c.name)}
                sx={{
                  flexShrink: 0,
                  fontWeight: 700,
                  px: 0.5,
                  color: active ? "#fff" : "rgb(var(--eh-soft) / 0.85)",
                  bgcolor: active ? "#2563eb" : "rgb(var(--eh-line) / 0.04)",
                  border: `1px solid ${active ? "#2563eb" : "rgb(var(--eh-line) / 0.1)"}`,
                  "& .MuiChip-icon": { color: "inherit", fontSize: 18 },
                  "&:hover": { bgcolor: active ? "#1d4ed8" : "rgb(var(--eh-line) / 0.08)" },
                }}
              />
            );
          })}
        </Stack>
      </Card>

      {/* Grid */}
      <Box>
        <Typography variant="h6" sx={{ fontWeight: 800, color: "var(--eh-ink)", mb: 2 }}>
          {category === "All" ? "All sessions" : category} <Typography component="span" sx={{ color: "rgb(var(--eh-soft) / 0.6)", fontWeight: 600 }}>· {visible.length}</Typography>
        </Typography>
        {visible.length === 0 ? (
          <Card sx={{ ...glass, p: 5, textAlign: "center" }}>
            <StorefrontIcon sx={{ fontSize: 48, color: "rgb(var(--eh-soft) / max(0.4, var(--eh-soft-min)))", mb: 1 }} />
            <Typography sx={{ color: "rgb(var(--eh-soft) / 0.8)", mb: 2 }}>No sessions match that yet. Why not be the first to offer one?</Typography>
            <Button variant="outlined" startIcon={<AddIcon />} onClick={() => setOfferOpen(true)} sx={{ borderRadius: "12px", fontWeight: 800 }}>
              Offer a session
            </Button>
          </Card>
        ) : (
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", lg: "repeat(3, 1fr)" }, gap: 2.5 }}>
            {visible.map((s, i) => (
              <Box
                key={s.id}
                sx={{
                  animation: "mkFadeUp 0.35s ease both",
                  animationDelay: `${Math.min(i * 0.04, 0.3)}s`,
                  "@keyframes mkFadeUp": { from: { opacity: 0, transform: "translateY(12px)" }, to: { opacity: 1, transform: "none" } },
                }}
              >
                {renderCard(s)}
              </Box>
            ))}
          </Box>
        )}
        <Typography variant="caption" sx={{ display: "block", mt: 2, color: "rgb(var(--eh-soft) / max(0.45, var(--eh-soft-min)))", textAlign: "center" }}>
          Sample mentors shown for demo. Bookings and tokens are saved in this browser.
        </Typography>
      </Box>

      {/* Booking dialog */}
      <Dialog
        open={Boolean(bookingService)}
        onClose={() => setBookingService(null)}
        fullWidth
        maxWidth="sm"
        slotProps={{ paper: { sx: { ...glass, bgcolor: "rgb(var(--eh-panel) / 0.97)", backgroundImage: "none", color: "var(--eh-ink)" } } }}
      >
        {bookingService && (
          <DialogContent sx={{ p: { xs: 2.5, sm: 4 } }}>
            <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "flex-start", mb: 2 }}>
              <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
                <Avatar sx={{ width: 48, height: 48, fontWeight: 800, background: `linear-gradient(135deg, ${bookingService.color}, ${bookingService.color}99)` }}>
                  {initials(bookingService.sellerName)}
                </Avatar>
                <Box>
                  <Typography sx={{ fontWeight: 900 }}>{bookingService.sellerName}</Typography>
                  <Typography variant="caption" sx={{ color: "rgb(var(--eh-soft) / 0.7)" }}>{bookingService.role}</Typography>
                </Box>
              </Stack>
              <IconButton onClick={() => setBookingService(null)} sx={{ color: "rgb(var(--eh-line) / 0.7)" }}><CloseIcon /></IconButton>
            </Stack>

            {!bookingDone ? (
              <>
                <Typography variant="h6" sx={{ fontWeight: 800, mb: 0.5 }}>{bookingService.title}</Typography>
                <Typography variant="body2" sx={{ color: "rgb(var(--eh-soft) / 0.75)", mb: 3 }}>
                  {bookingService.duration} min · {bookingService.price} tokens · free cancellation
                </Typography>

                <Typography sx={{ fontWeight: 800, mb: 1.5 }}>Pick a slot</Typography>
                <Stack spacing={1.5} sx={{ mb: 3 }}>
                  {slots.map((d) => (
                    <Box key={d.label}>
                      <Typography variant="caption" sx={{ color: "rgb(var(--eh-soft) / 0.6)", fontWeight: 700 }}>{d.label}</Typography>
                      <Stack direction="row" spacing={1} sx={{ mt: 0.5, flexWrap: "wrap", rowGap: 1 }}>
                        {d.times.map((t) => {
                          const value = `${d.label}, ${t}`;
                          const active = slot === value;
                          return (
                            <Chip
                              key={t}
                              label={t}
                              onClick={() => setSlot(value)}
                              sx={{
                                fontWeight: 700,
                                color: active ? "#fff" : "rgb(var(--eh-soft) / 0.85)",
                                bgcolor: active ? "#2563eb" : "rgb(var(--eh-line) / 0.04)",
                                border: `1px solid ${active ? "#2563eb" : "rgb(var(--eh-line) / 0.12)"}`,
                                "&:hover": { bgcolor: active ? "#1d4ed8" : "rgb(var(--eh-line) / 0.08)" },
                              }}
                            />
                          );
                        })}
                      </Stack>
                    </Box>
                  ))}
                </Stack>

                <TextField
                  fullWidth
                  multiline
                  minRows={2}
                  label="What do you want to cover? (optional)"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  sx={{ ...inputSx, mb: 3 }}
                />

                {tokens < bookingService.price && (
                  <Alert severity="warning" sx={{ mb: 2, borderRadius: "12px" }}>
                    You need {bookingService.price - tokens} more tokens. Offer a session to earn them.
                  </Alert>
                )}

                <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center" }}>
                  <Typography variant="body2" sx={{ color: "rgb(var(--eh-soft) / 0.75)" }}>
                    Balance after: <strong style={{ color: "var(--eh-amber)" }}>{Math.max(tokens - bookingService.price, 0)}</strong> tokens
                  </Typography>
                  <Button
                    variant="contained"
                    disabled={!slot || tokens < bookingService.price}
                    onClick={confirmBooking}
                    sx={{ borderRadius: "12px", fontWeight: 800, textTransform: "none", px: 3, bgcolor: "#2563eb" }}
                  >
                    Confirm booking
                  </Button>
                </Stack>
              </>
            ) : (
              <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 220, damping: 14 }}>
                <Box sx={{ textAlign: "center", py: 3 }}>
                  <CheckCircleIcon sx={{ fontSize: 72, color: "var(--eh-green)" }} />
                  <Typography variant="h5" sx={{ fontWeight: 900, mt: 1 }}>You're booked!</Typography>
                  <Typography sx={{ color: "rgb(var(--eh-soft) / 0.8)", mt: 1 }}>
                    {bookingService.sellerName} · {slot}
                  </Typography>
                  <Typography variant="body2" sx={{ color: "rgb(var(--eh-soft) / 0.6)", mt: 0.5, mb: 3 }}>
                    {bookingService.price} tokens used. It's in "My upcoming sessions".
                  </Typography>
                  <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ justifyContent: "center" }}>
                    {bookingService.category === "Mock Interview" && (
                      <Button variant="outlined" onClick={() => navigate("/mock-interview")} sx={{ borderRadius: "12px", fontWeight: 800, textTransform: "none" }}>
                        Warm up with an AI mock interview
                      </Button>
                    )}
                    <Button variant="contained" onClick={() => setBookingService(null)} sx={{ borderRadius: "12px", fontWeight: 800, textTransform: "none", bgcolor: "#2563eb" }}>
                      Done
                    </Button>
                  </Stack>
                </Box>
              </motion.div>
            )}
          </DialogContent>
        )}
      </Dialog>

      {/* Offer a session dialog */}
      <Dialog
        open={offerOpen}
        onClose={() => setOfferOpen(false)}
        fullWidth
        maxWidth="sm"
        slotProps={{ paper: { sx: { ...glass, bgcolor: "rgb(var(--eh-panel) / 0.97)", backgroundImage: "none", color: "var(--eh-ink)" } } }}
      >
        <DialogContent sx={{ p: { xs: 2.5, sm: 4 } }}>
          <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", mb: 1 }}>
            <Typography variant="h6" sx={{ fontWeight: 900 }}>Offer a session</Typography>
            <IconButton onClick={() => setOfferOpen(false)} sx={{ color: "rgb(var(--eh-line) / 0.7)" }}><CloseIcon /></IconButton>
          </Stack>
          <Typography variant="body2" sx={{ color: "rgb(var(--eh-soft) / 0.75)", mb: 3 }}>
            Teach what you're good at. Verified skills on your Skill Passport show a green badge on your listing.
          </Typography>

          <Stack spacing={2.5}>
            <TextField
              fullWidth
              label="Session title"
              placeholder="e.g. Fix your React project's bugs live"
              value={offer.title}
              onChange={(e) => setOffer({ ...offer, title: e.target.value })}
              sx={inputSx}
            />
            <Select
              fullWidth
              value={offer.category}
              onChange={(e) => setOffer({ ...offer, category: e.target.value })}
              sx={{ color: "var(--eh-ink)", borderRadius: "12px", "& .MuiOutlinedInput-notchedOutline": { borderColor: "rgb(var(--eh-line) / 0.12)" } }}
            >
              {CATEGORIES.filter((c) => c.name !== "All").map((c) => (
                <MenuItem key={c.name} value={c.name}>{c.name}</MenuItem>
              ))}
            </Select>
            <TextField
              fullWidth
              label="Skills (comma-separated)"
              placeholder="React, Node.js, Resume"
              value={offer.skills}
              onChange={(e) => setOffer({ ...offer, skills: e.target.value })}
              sx={inputSx}
            />
            <Box>
              <Typography variant="body2" sx={{ fontWeight: 700, mb: 0.5 }}>
                Price: <span style={{ color: "var(--eh-amber)" }}>{offer.price} tokens</span>
              </Typography>
              <Slider value={offer.price} min={10} max={100} step={5} onChange={(_, v) => setOffer({ ...offer, price: v })} />
            </Box>
            <Box>
              <Typography variant="body2" sx={{ fontWeight: 700, mb: 0.5 }}>
                Duration: {offer.duration} min
              </Typography>
              <Slider value={offer.duration} min={15} max={90} step={15} marks onChange={(_, v) => setOffer({ ...offer, duration: v })} />
            </Box>
          </Stack>

          <Button
            fullWidth
            variant="contained"
            disabled={!offer.title.trim()}
            onClick={publishOffer}
            sx={{ mt: 3, py: 1.3, borderRadius: "12px", fontWeight: 800, textTransform: "none", bgcolor: "#2563eb" }}
          >
            Publish listing
          </Button>
          <Button fullWidth onClick={() => navigate("/skill-passport")} sx={{ mt: 1, textTransform: "none", color: "var(--eh-green)", fontWeight: 700 }}>
            Verify your skills first for a badge →
          </Button>
        </DialogContent>
      </Dialog>

      <Snackbar open={Boolean(toast)} autoHideDuration={3500} onClose={() => setToast(null)} anchorOrigin={{ vertical: "bottom", horizontal: "center" }}>
        {toast ? (
          <Alert severity={toast.type} onClose={() => setToast(null)} sx={{ borderRadius: "12px" }}>
            {toast.text}
          </Alert>
        ) : (
          <span />
        )}
      </Snackbar>
    </Box>
  );
}
