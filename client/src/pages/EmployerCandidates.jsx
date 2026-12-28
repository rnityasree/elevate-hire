import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Alert, Box, Button, Chip, CircularProgress, LinearProgress, MenuItem, Paper, Select, Stack, Typography,
} from "@mui/material";
import VerifiedIcon from "@mui/icons-material/Verified";

import API from "../services/api";

const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("employerToken")}` },
});

// Students who match a job but haven't applied yet
function EmployerCandidates() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [jobs, setJobs] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [sending, setSending] = useState("");

  useEffect(() => {
    API.get("/employer/jobs", authHeader())
      .then((res) => setJobs(res.data.jobs || []))
      .catch((err) => {
        setJobs([]);
        setError(err.response?.data?.message || "Could not load your opportunities.");
      });
  }, []);

  const wanted = params.get("jobId");
  const jobId = jobs?.find((j) => j._id === wanted)?._id || jobs?.find((j) => j.visibleToStudents)?._id || jobs?.[0]?._id || "";

  useEffect(() => {
    if (!jobId) return undefined;
    let active = true;
    setResult(null);
    API.get(`/employer/applicants/candidates/${jobId}`, authHeader())
      .then((res) => active && setResult(res.data))
      .catch((err) => active && setError(err.response?.data?.message || "Could not load candidates."));
    return () => {
      active = false;
    };
  }, [jobId]);

  const invite = async (studentId) => {
    setSending(studentId);
    setError("");
    try {
      await API.post(`/employer/applicants/candidates/${jobId}/invite`, { studentId }, authHeader());
      setResult((r) => ({ ...r, candidates: r.candidates.map((c) => (c.id === studentId ? { ...c, invited: true } : c)) }));
    } catch (err) {
      setError(err.response?.data?.message || "Could not send the invitation.");
    } finally {
      setSending("");
    }
  };

  const loading = jobs === null || (jobId && !result && !error);

  return (
    <Box sx={{ p: { xs: 2, md: 4 }, display: "flex", flexDirection: "column", gap: 3 }}>
      <Paper sx={{ p: { xs: 2.5, md: 4 }, borderRadius: "20px" }}>
        <Stack direction={{ xs: "column", md: "row" }} spacing={2} sx={{ justifyContent: "space-between", alignItems: { md: "center" } }}>
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 800 }}>Find Candidates</Typography>
            <Typography color="text.secondary">
              Students whose skills match but who haven&apos;t applied. You&apos;ll see their contact details and resume once they apply.
            </Typography>
          </Box>
          {jobs?.length > 0 && (
            <Select size="small" value={jobId} onChange={(e) => { setError(""); setParams({ jobId: e.target.value }); }} sx={{ minWidth: 240, borderRadius: "12px" }}>
              {jobs.map((j) => (
                <MenuItem key={j._id} value={j._id}>{j.title}{j.visibleToStudents ? "" : " (not open)"}</MenuItem>
              ))}
            </Select>
          )}
        </Stack>
      </Paper>

      {error && <Alert severity="error">{error}</Alert>}
      {loading && <Box sx={{ textAlign: "center", py: 6 }}><CircularProgress /></Box>}

      {jobs?.length === 0 && !error && (
        <Alert severity="info" action={<Button color="inherit" onClick={() => navigate("/employer/post-job")}>Post one</Button>}>
          Post an opportunity first, then matching students will show up here.
        </Alert>
      )}

      {result && !result.open && <Alert severity="warning">This opportunity isn&apos;t open, so you can&apos;t invite students to it.</Alert>}
      {result?.candidates.length === 0 && (
        <Alert severity="info">
          {result.job.skills?.length ? "No other matching students right now." : "Add required skills to this opportunity so students can be matched."}
        </Alert>
      )}

      {result?.candidates.map((c) => (
        <Paper key={c.id} sx={{ p: { xs: 2.5, md: 3 }, borderRadius: "20px" }}>
          <Stack direction={{ xs: "column", md: "row" }} spacing={3} sx={{ justifyContent: "space-between", alignItems: { md: "center" } }}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="h6" sx={{ fontWeight: 800 }}>{c.name}</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                {c.experienceYears} yrs exp{c.atsScore !== null ? ` · ATS ${c.atsScore}` : ""}
              </Typography>
              <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", rowGap: 1 }}>
                {c.matchedSkills.map((s) => (
                  <Chip key={s.name} size="small" label={s.name} icon={s.verified ? <VerifiedIcon /> : undefined} color="success" variant={s.verified ? "filled" : "outlined"} />
                ))}
                {c.missingSkills.map((s) => (
                  <Chip key={s} size="small" label={s} variant="outlined" sx={{ opacity: 0.5, textDecoration: "line-through" }} />
                ))}
              </Stack>
            </Box>
            <Box sx={{ minWidth: { md: 220 } }}>
              <Stack direction="row" spacing={1} sx={{ alignItems: "center", mb: 1.5 }}>
                <LinearProgress variant="determinate" value={c.matchPercent} color={c.matchPercent >= 70 ? "success" : "warning"} sx={{ flex: 1, height: 8, borderRadius: 4 }} />
                <Typography sx={{ fontWeight: 800 }}>{c.matchPercent}%</Typography>
              </Stack>
              <Button fullWidth variant="contained" disabled={c.invited || !result.open || sending === c.id} onClick={() => invite(c.id)} sx={{ borderRadius: "12px" }}>
                {c.invited ? "Invited" : sending === c.id ? "Sending..." : "Invite to apply"}
              </Button>
            </Box>
          </Stack>
        </Paper>
      ))}
    </Box>
  );
}

export default EmployerCandidates;
