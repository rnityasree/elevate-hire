import { useEffect, useState } from "react";
import {
  Alert, Box, Button, Chip, CircularProgress, Dialog, DialogContent, DialogTitle, IconButton, Stack, Typography,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import DownloadIcon from "@mui/icons-material/Download";

import API from "../services/api";

const auth = () => ({ Authorization: `Bearer ${localStorage.getItem("employerToken")}` });

function Section({ title, items }) {
  if (!items?.length) return null;
  return (
    <Box>
      <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 0.5 }}>{title}</Typography>
      {items.map((t) => (
        <Typography key={t} variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>{t}</Typography>
      ))}
    </Box>
  );
}

// Shows a student's real PDF next to what ElevateHire read from it
export default function ResumeViewerDialog({ applicant, onClose }) {
  const [state, setState] = useState({ loading: true });
  const id = applicant?.applicationId;

  useEffect(() => {
    if (!id) return undefined;
    let active = true;
    let url = "";
    const base = `/employer/applicants/${id}/resume`;

    (async () => {
      setState({ loading: true });
      try {
        const { data } = await API.get(base, { headers: auth() });
        if (data.hasFile) {
          const file = await API.get(`${base}/file`, { headers: auth(), responseType: "blob" });
          url = URL.createObjectURL(new Blob([file.data], { type: "application/pdf" }));
        }
        if (active) setState({ loading: false, resume: data.resume, url });
        else if (url) URL.revokeObjectURL(url);
      } catch (err) {
        if (active) setState({ loading: false, error: err.response?.data?.message || "Could not open this resume." });
      }
    })();

    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [id]);

  const { loading, resume, url, error } = state;
  const name = applicant?.candidate?.name || "Student";

  return (
    <Dialog open={Boolean(applicant)} onClose={onClose} fullWidth maxWidth="lg">
      <DialogTitle sx={{ display: "flex", alignItems: "center", gap: 2 }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="h6" component="div" sx={{ fontWeight: 800 }}>{name}</Typography>
          <Typography variant="body2" color="text.secondary">
            {applicant?.job?.title} · {applicant?.matchPercent}% skill match
            {resume ? ` · ATS ${resume.atsScore}` : ""}
          </Typography>
        </Box>
        {url && (
          <Button startIcon={<DownloadIcon />} component="a" href={url} download={`${name} resume.pdf`}>Download</Button>
        )}
        <IconButton onClick={onClose} aria-label="Close"><CloseIcon /></IconButton>
      </DialogTitle>

      <DialogContent dividers>
        {loading && <Box sx={{ textAlign: "center", py: 8 }}><CircularProgress /></Box>}
        {error && <Alert severity="error">{error}</Alert>}

        {resume && (
          <Stack direction={{ xs: "column", md: "row" }} spacing={3}>
            <Box sx={{ flex: 2, minWidth: 0 }}>
              {url ? (
                <Box component="iframe" src={url} title={`${name}'s resume`} sx={{ width: "100%", height: "70vh", border: 0, borderRadius: 2, bgcolor: "#fff" }} />
              ) : (
                <>
                  <Alert severity="info" sx={{ mb: 2 }}>
                    The original PDF was uploaded before files were saved permanently. Here is its text; the student can upload it again to restore the PDF.
                  </Alert>
                  <Typography variant="body2" sx={{ whiteSpace: "pre-wrap", maxHeight: "60vh", overflowY: "auto" }}>{resume.text}</Typography>
                </>
              )}
            </Box>

            <Stack spacing={2.5} sx={{ flex: 1, minWidth: 0 }}>
              {resume.scanned && <Alert severity="info">Scanned PDF, so some details may have been misread.</Alert>}
              <Box>
                <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 1 }}>Skills found</Typography>
                <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", rowGap: 1 }}>
                  {resume.skills?.length
                    ? resume.skills.map((s) => (
                      <Chip key={s} label={s} size="small" color={applicant.matchedSkills.some((m) => m.name.toLowerCase() === s.toLowerCase()) ? "success" : "default"} />
                    ))
                    : <Typography variant="body2" color="text.secondary">None found</Typography>}
                </Stack>
              </Box>
              <Section title="Projects" items={resume.projects} />
              <Section title="Experience" items={resume.experience} />
              <Section title="Education" items={resume.education} />
              <Section title="Certifications" items={resume.certifications} />
            </Stack>
          </Stack>
        )}
      </DialogContent>
    </Dialog>
  );
}
