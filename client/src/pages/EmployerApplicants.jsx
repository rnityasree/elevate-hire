import { useEffect, useState } from "react";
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
} from "@mui/material";

import VerifiedIcon from "@mui/icons-material/Verified";
import GitHubIcon from "@mui/icons-material/GitHub";
import WorkIcon from "@mui/icons-material/Work";

import API from "../services/api";

const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("employerToken")}` },
});

const statusColor = {
  Applied: "info",
  Interview: "warning",
  Offer: "success",
  Rejected: "error",
};

function EmployerApplicants() {
  const [jobs, setJobs] = useState([]);
  const [applicants, setApplicants] = useState([]);
  const [jobId, setJobId] = useState("");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (jobId) params.set("jobId", jobId);
      if (verifiedOnly) params.set("verifiedOnly", "true");
      const res = await API.get(`/employer/applicants?${params}`, authHeader());
      setApplicants(res.data.applicants || []);
      if (!jobId) setJobs(res.data.jobs || []);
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

  return (
    <Box sx={{ p: { xs: 2, md: 4 }, display: "flex", flexDirection: "column", gap: 3 }}>
      <Paper sx={{ p: { xs: 2.5, md: 4 }, borderRadius: "20px" }}>
        <Stack direction={{ xs: "column", md: "row" }} sx={{ justifyContent: "space-between", alignItems: { md: "center" } }} spacing={2}>
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 800 }}>Applicants</Typography>
            <Typography color="text.secondary">
              Ranked by <strong>verified</strong> skills first: skills candidates proved with an AI challenge or their GitHub code.
            </Typography>
          </Box>

          <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ alignItems: { sm: "center" } }}>
            <Select size="small" value={jobId} displayEmpty onChange={(e) => setJobId(e.target.value)} sx={{ minWidth: 220, borderRadius: "12px" }}>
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
      </Paper>

      {error && <Alert severity="error">{error}</Alert>}

      {loading ? (
        <Box sx={{ textAlign: "center", py: 6 }}><CircularProgress /></Box>
      ) : applicants.length === 0 ? (
        <Alert severity="info">
          {verifiedOnly
            ? "No applicants with verified matching skills yet. Turn off the filter to see everyone."
            : "No applicants yet. Candidates will appear here when they apply to your opportunities."}
        </Alert>
      ) : (
        <Stack spacing={2}>
          {applicants.map((a, idx) => (
            <Paper key={a.applicationId} sx={{ p: { xs: 2.5, md: 3 }, borderRadius: "20px" }}>
              <Stack direction={{ xs: "column", md: "row" }} sx={{ justifyContent: "space-between" }} spacing={2}>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", flexWrap: "wrap", rowGap: 1 }}>
                    <Chip label={`#${idx + 1}`} size="small" sx={{ fontWeight: 800 }} />
                    <Typography variant="h6" sx={{ fontWeight: 800 }}>{a.candidate.name}</Typography>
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
                </Box>

                <Box sx={{ minWidth: { md: 220 } }}>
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
    </Box>
  );
}

export default EmployerApplicants;
