import { useEffect, useState } from "react";

import {
    Alert,
    Box,
    Chip,
    Stack,
    Typography,
    Paper,
    Grid,
    Card,
    CardContent,
    Button
} from "@mui/material";

import {
    Work,
    Person,
    BusinessCenter,
    CheckCircle,
    Star
} from "@mui/icons-material";

import { useNavigate } from "react-router-dom";

import API from "../services/api";

const statusColor = {
    Applied: "info",
    Interview: "warning",
    Offer: "success",
    Rejected: "error"
};

function EmployerDashboard() {

    const navigate = useNavigate();

    const employer =
        JSON.parse(localStorage.getItem("employer")) || {};

    const [summary, setSummary] = useState(null);

    const [error, setError] = useState("");

    useEffect(() => {

        API.get("/employer/applicants/summary", {
            headers: {
                Authorization: `Bearer ${localStorage.getItem("employerToken")}`
            }
        })
            .then((res) => setSummary(res.data))
            .catch((err) => setError(err.response?.data?.message || "Could not load your numbers. Please refresh."));

    }, []);

    const value = (key) => summary?.stats?.[key] ?? "–";

    const stats = [
        {
            title: "Open Opportunities",
            value: value("activeJobs"),
            icon: <Work fontSize="large" />,
            path: "/employer/jobs"
        },
        {
            title: "Applicants",
            value: value("applicants"),
            icon: <Person fontSize="large" />,
            path: "/employer/applicants"
        },
        {
            title: "Shortlisted",
            value: value("shortlisted"),
            icon: <Star fontSize="large" />,
            path: "/employer/applicants?view=shortlisted"
        },
        {
            title: "Interviews",
            value: value("interviews"),
            icon: <BusinessCenter fontSize="large" />,
            path: "/employer/applicants?view=Interview"
        },
        {
            title: "Offers",
            value: value("offers"),
            icon: <CheckCircle fontSize="large" />,
            path: "/employer/applicants?view=Offer"
        }
    ];

    return (

        <Box sx={{ p: 4 }}>

            <Typography
                variant="h4"
                sx={{ fontWeight: 700 }}
                gutterBottom
            >
                Employer Dashboard
            </Typography>

            <Typography
                variant="h6"
                color="text.secondary"
                sx={{ mb: 4 }}
            >
                Welcome, {summary?.companyName || employer.companyName || "Employer"}
            </Typography>

            {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

            <Grid container spacing={3}>

                {stats.map((item) => (

                    <Grid size={{ xs: 12, sm: 6, md: 2.4 }}
                        key={item.title}
                    >

                        <Card
                            onClick={() => navigate(item.path)}
                            sx={{ cursor: "pointer", height: "100%" }}
                        >

                            <CardContent>

                                {item.icon}

                                <Typography
                                    sx={{ mt: 2 }}
                                    variant="body2"
                                    color="text.secondary"
                                >
                                    {item.title}
                                </Typography>

                                <Typography
                                    variant="h4"
                                    sx={{ fontWeight: 700 }}
                                >
                                    {item.value}
                                </Typography>

                            </CardContent>

                        </Card>

                    </Grid>

                ))}

            </Grid>

            <Paper sx={{ mt: 4, p: 4 }}>

                <Typography
                    variant="h5"
                    sx={{ fontWeight: 600 }}
                    gutterBottom
                >
                    Latest Applicants
                </Typography>

                {summary?.recent?.length ? (

                    <Stack spacing={1}>

                        {summary.recent.map((a) => (

                            <Stack
                                key={a.applicationId}
                                direction="row"
                                spacing={2}
                                onClick={() => navigate(`/employer/applicants?jobId=${a.jobId}`)}
                                sx={{
                                    alignItems: "center",
                                    p: 1.5,
                                    borderRadius: 2,
                                    cursor: "pointer",
                                    "&:hover": { bgcolor: "action.hover" }
                                }}
                            >

                                <Box sx={{ flex: 1, minWidth: 0 }}>

                                    <Typography sx={{ fontWeight: 700 }}>{a.name}</Typography>

                                    <Typography variant="body2" color="text.secondary">
                                        {a.jobTitle} · {new Date(a.appliedDate).toLocaleDateString()}
                                    </Typography>

                                </Box>

                                <Chip size="small" label={a.status} color={statusColor[a.status] || "default"} />

                            </Stack>

                        ))}

                    </Stack>

                ) : (

                    <Typography color="text.secondary">
                        {summary ? "No applicants yet. Post an opportunity and matching students will be alerted." : error ? "" : "Loading..."}
                    </Typography>

                )}

            </Paper>

            <Paper
                sx={{
                    mt: 4,
                    p: 4
                }}
            >

                <Typography
                    variant="h5"
                    sx={{ fontWeight: 600 }}
                    gutterBottom
                >
                    Quick Actions
                </Typography>

                <Grid container spacing={2}>

                    <Grid>

                        <Button
                            variant="contained"
                            onClick={() => navigate("/employer/post-job")}
                        >
                            Post Opportunity
                        </Button>

                    </Grid>

                    <Grid>

                        <Button
                            variant="outlined"
                            onClick={() => navigate("/employer/jobs")}
                        >
                            Manage Opportunities
                        </Button>

                    </Grid>

                    <Grid>

                        <Button
                            variant="outlined"
                            onClick={() => navigate("/employer/applicants")}
                        >
                            View Applicants
                        </Button>

                    </Grid>

                    <Grid>

                        <Button
                            variant="outlined"
                            onClick={() => navigate("/employer/candidates")}
                        >
                            Find Candidates
                        </Button>

                    </Grid>

                    <Grid>

                        <Button
                            variant="outlined"
                            onClick={() => navigate("/employer/profile")}
                        >
                            Company Profile
                        </Button>

                    </Grid>

                </Grid>

            </Paper>

        </Box>

    );

}

export default EmployerDashboard;