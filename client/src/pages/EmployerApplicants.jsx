import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Box,
  Paper,
  Typography,
  Alert,
  Stack,
  Chip,
  Select,
  MenuItem,
  FormControlLabel,
  Switch,
  CircularProgress,
  LinearProgress,
  Tooltip,
  Link,
  Button,
  IconButton,
  TextField,
} from "@mui/material";

import VerifiedIcon from "@mui/icons-material/Verified";
import GitHubIcon from "@mui/icons-material/GitHub";
import WorkIcon from "@mui/icons-material/Work";
import StarIcon from "@mui/icons-material/Star";
import StarBorderIcon from "@mui/icons-material/StarBorder";
import DescriptionIcon from "@mui/icons-material/Description";
import CheckIcon from "@mui/icons-material/Check";
import RemoveIcon from "@mui/icons-material/Remove";

import API from "../services/api";
import ResumeViewerDialog from "../components/ResumeViewerDialog";

const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("employerToken")}` },
});

const statusColor = {
  Applied: "info",
  Interview: "warning",
  Offer: "success",
  Rejected: "error",
};

const SORTS = {
  verified: { label: "Verified skills first", fn: (a, b) => b.verifiedMatchedCount - a.verifiedMatchedCount || b.matchPercent - a.matchPercent },
  match: { label: "Best match first", fn: (a, b) => b.matchPercent - a.matchPercent || b.verifiedMatchedCount - a.verifiedMatchedCount },
  ats: { label: "Best resume first", fn: (a, b) => (b.atsScore || 0) - (a.atsScore || 0) },
  newest: { label: "Newest first", fn: (a, b) => new Date(b.appliedDate) - new Date(a.appliedDate) },
};

const VIEWS = { all: "Everyone", shortlisted: "Shortlisted", Applied: "Applied", Interview: "Interview", Offer: "Offer", Rejected: "Rejected" };

function EmployerApplicants() {
  const [params] = useSearchParams();
  const [jobs, setJobs] = useState([]);
  const [applicants, setApplicants] = useState([]);
  const [jobId, setJobId] = useState(params.get("jobId") || "");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [sort, setSort] = useState("verified");
  const [view, setView] = useState(VIEWS[params.get("view")] ? params.get("view") : "all");
  const [viewing, setViewing] = useState(null);

  // The bell and dashboard link here with a different job in the address
  const urlJob = params.get("jobId") || "";
  useEffect(() => setJobId(urlJob), [urlJob]);

  const visible = useMemo(
    () =>
      applicants
        .filter((a) => view === "all" || (view === "shortlisted" ? a.shortlisted : a.status === view))
        .sort(SORTS[sort].fn),
    [applicants, view, sort]
  );

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (jobId) params.set("jobId", jobId);
      if (verifiedOnly) params.set("verifiedOnly", "true");
      const res = await API.get(`/employer/applicants?${params}`, authHeader());
      setApplicants(res.data.applicants || []);
      setJobs(res.data.jobs || []);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load applicants.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jobId, verifiedOnly]);

  const changeStatus = async (applicationId, status) => {
    try {
      await API.put(`/employer/applicants/${applicationId}/status`, { status }, authHeader());
      setApplicants((list) => list.map((a) => (a.applicationId === applicationId ? { ...a, status } : a)));
    } catch (err) {
      setError(err.response?.data?.message || "Could not update status.");
    }
  };

  const review = async (applicationId, change) => {
    try {
      const res = await API.put(`/employer/applicants/${applicationId}/review`, change, authHeader());
      const { shortlisted, notes } = res.data;
      setApplicants((list) => list.map((a) => (a.applicationId === applicationId ? { ...a, shortlisted, notes } : a)));
    } catch (err) {
      setError(err.response?.data?.message || "Could not save your change.");
    }
  };

  return (
    <Box sx={{ p: { xs: 2, md: 4 }, display: "flex", flexDirection: "column", gap: 3 }}>
      <Paper sx={{ p: { xs: 2.5, md: 4 }, borderRadius: "20px" }}>
        <Stack direction={{ xs: "column", md: "row" }} sx={{ justifyContent: "space-between", alignItems: { md: "center" } }} spacing={2}>
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 800 }}>Applicants</Typography>
            <Typography color="text.secondary">
              See how well each student matches, why, and open their resume. <strong>Verified</strong> skills were proved with a challenge or GitHub code.
            </Typography>
          </Box>

          <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ alignItems: { sm: "center" } }}>
            <Select size="small" value={jobs.some((j) => j._id === jobId) ? jobId : ""} displayEmpty onChange={(e) => setJobId(e.target.value)} sx={{ minWidth: 220, borderRadius: "12px" }}>
              <MenuItem value="">All jobs</MenuItem>
              {jobs.map((j) => (
                <MenuItem key={j._id} value={j._id}>{j.title}</MenuItem>
              ))}
            </Select>
            <FormControlLabel
              control={<Switch checked={verifiedOnly} onChange={(e) => setVerifiedOnly(e.target.checked)} color="success" />}
              label="Verified skills only"
              sx={{ whiteSpace: "nowrap", mr: 0 }}
            />
          </Stack>
        </Stack>

        <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ mt: 2.5, alignItems: { sm: "center" }, justifyContent: "space-between" }}>
          <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", rowGap: 1 }}>
            {Object.entries(VIEWS).map(([key, label]) => {
              const n = key === "all" ? applicants.length : applicants.filter((a) => (key === "shortlisted" ? a.shortlisted : a.status === key)).length;
              return (
                <Chip key={key} label={`${label} ${n}`} color={view === key ? "primary" : "default"} variant={view === key ? "filled" : "outlined"} onClick={() => setView(key)} />
              );
            })}
          </Stack>
          <Select size="small" value={sort} onChange={(e) => setSort(e.target.value)} sx={{ minWidth: 200, borderRadius: "12px" }}>
            {Object.entries(SORTS).map(([key, s]) => (
              <MenuItem key={key} value={key}>{s.label}</MenuItem>
            ))}
          </Select>
        </Stack>
      </Paper>

      {error && <Alert severity="error">{error}</Alert>}

      {loading ? (
        <Box sx={{ textAlign: "center", py: 6 }}><CircularProgress /></Box>
      ) : visible.length === 0 ? (
        <Alert severity="info">
          {applicants.length > 0
            ? "Nobody in this group yet."
            : verifiedOnly
            ? "No applicants with verified matching skills yet. Turn off the filter to see everyone."
            : "No applicants yet. Candidates will appear here when they apply to your opportunities."}
        </Alert>
      ) : (
        <Stack spacing={2}>
          {visible.map((a, idx) => (
            <Paper key={a.applicationId} sx={{ p: { xs: 2.5, md: 3 }, borderRadius: "20px" }}>
              <Stack direction={{ xs: "column", md: "row" }} sx={{ justifyContent: "space-between" }} spacing={2}>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", flexWrap: "wrap", rowGap: 1 }}>
                    <Chip label={`#${idx + 1}`} size="small" sx={{ fontWeight: 800 }} />
                    <Typography variant="h6" sx={{ fontWeight: 800 }}>{a.candidate.name}</Typography>
                    <Tooltip title={a.shortlisted ? "Remove from shortlist" : "Add to shortlist (only your company sees this)"}>
                      <IconButton size="small" aria-label="Shortlist" onClick={() => review(a.applicationId, { shortlisted: !a.shortlisted })}>
                        {a.shortlisted ? <StarIcon sx={{ color: "var(--eh-amber)" }} /> : <StarBorderIcon />}
                      </IconButton>
                    </Tooltip>
                    {a.verifiedMatchedCount > 0 && (
                      <Chip
                        icon={<VerifiedIcon />}
                        label={`${a.verifiedMatchedCount} verified match${a.verifiedMatchedCount > 1 ? "es" : ""}`}
                        color="success"
                        size="small"
                        sx={{ fontWeight: 800 }}
                      />
                    )}
                    {a.candidate.githubUsername && (
                      <Link href={`https://github.com/${a.candidate.githubUsername}`} target="_blank" rel="noopener noreferrer" underline="hover" sx={{ display: "flex", alignItems: "center", gap: 0.5, fontSize: 14 }}>
                        <GitHubIcon fontSize="small" /> {a.candidate.githubUsername}
                      </Link>
                    )}
                  </Stack>

                  <Stack direction="row" spacing={2} sx={{ flexWrap: "wrap", mt: 0.5, color: "text.secondary" }}>
                    <Typography variant="body2">{a.candidate.email}</Typography>
                    <Typography variant="body2" sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                      <WorkIcon sx={{ fontSize: 16 }} /> {a.job.title}
                    </Typography>
                    <Typography variant="body2">{a.candidate.experienceYears} yrs exp</Typography>
                    {a.atsScore !== null && <Typography variant="body2">ATS {a.atsScore}</Typography>}
                  </Stack>

                  <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", rowGap: 1, mt: 2 }}>
                    {a.matchedSkills.map((s) => (
                      <Tooltip key={s.name} title={s.verified ? "Proven on ElevateHire" : "Self-reported"}>
                        <Chip
                          size="small"
                          icon={s.verified ? <VerifiedIcon /> : undefined}
                          label={s.name}
                          color={s.verified ? "success" : "default"}
                          variant={s.verified ? "filled" : "outlined"}
                        />
                      </Tooltip>
                    ))}
                    {a.missingSkills.map((s) => (
                      <Chip key={s} size="small" label={s} variant="outlined" sx={{ opacity: 0.5, textDecoration: "line-through" }} />
                    ))}
                  </Stack>

                  {a.reasons?.length > 0 && (
                    <Box sx={{ mt: 2 }}>
                      {a.reasons.map((r) => (
                        <Stack key={r.text} direction="row" spacing={1} sx={{ alignItems: "center" }}>
                          {r.good ? <CheckIcon color="success" sx={{ fontSize: 17 }} /> : <RemoveIcon color="disabled" sx={{ fontSize: 17 }} />}
                          <Typography variant="body2" color={r.good ? "text.primary" : "text.secondary"}>{r.text}</Typography>
                        </Stack>
                      ))}
                    </Box>
                  )}

                  <TextField
                    key={`${a.applicationId}-${a.notes}`}
                    size="small"
                    fullWidth
                    multiline
                    maxRows={4}
                    defaultValue={a.notes}
                    placeholder="Private notes, saved when you click away"
                    slotProps={{ htmlInput: { maxLength: 2000, "aria-label": "Private notes" } }}
                    onBlur={(e) => e.target.value !== a.notes && review(a.applicationId, { notes: e.target.value })}
                    sx={{ mt: 2, maxWidth: 520 }}
                  />
                </Box>

                <Box sx={{ minWidth: { md: 220 } }}>
                  <Button
                    fullWidth
                    variant="contained"
                    startIcon={<DescriptionIcon />}
                    disabled={!a.hasResume}
                    onClick={() => setViewing(a)}
                    sx={{ mb: 2, borderRadius: "12px" }}
                  >
                    {a.hasResume ? "View resume" : "No resume yet"}
                  </Button>
                  <Typography variant="caption" color="text.secondary">Skill match</Typography>
                  <Stack direction="row" spacing={1} sx={{ alignItems: "center", mb: 2 }}>
                    <LinearProgress
                      variant="determinate"
                      value={a.matchPercent}
                      color={a.matchPercent >= 70 ? "success" : a.matchPercent >= 40 ? "warning" : "error"}
                      sx={{ flex: 1, height: 8, borderRadius: 4 }}
                    />
                    <Typography sx={{ fontWeight: 800 }}>{a.matchPercent}%</Typography>
                  </Stack>
                  <Select
                    fullWidth
                    size="small"
                    value={a.status}
                    onChange={(e) => changeStatus(a.applicationId, e.target.value)}
                    sx={{ borderRadius: "12px" }}
                    renderValue={(v) => <Chip size="small" label={v} color={statusColor[v] || "default"} />}
                  >
                    {["Applied", "Interview", "Offer", "Rejected"].map((s) => (
                      <MenuItem key={s} value={s}>{s}</MenuItem>
                    ))}
                  </Select>
                </Box>
              </Stack>
            </Paper>
          ))}
        </Stack>
      )}

      <ResumeViewerDialog applicant={viewing} onClose={() => setViewing(null)} />
    </Box>
  );
}

export default EmployerApplicants;
