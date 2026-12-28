import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api";

import {
    Box,
    Typography,
    Paper,
    Button,
    CircularProgress,
    Alert,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Chip
} from "@mui/material";

function EmployerJobs() {

    const navigate = useNavigate();

    const [jobs, setJobs] = useState([]);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");

    const [notice, setNotice] = useState("");

    const fetchJobs = async () => {

        try {

            const token = localStorage.getItem("employerToken");

            const res = await API.get(
                "/employer/jobs",
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            setJobs(res.data.jobs);

        } catch (err) {

            setError(
                err.response?.data?.message ||
                "Unable to load opportunities."
            );

        } finally {

            setLoading(false);

        }

    };

    useEffect(() => {

        fetchJobs();

    }, []);

    // Close, reopen or publish without opening the form
    const setStatus = async (id, status) => {

        setError("");
        setNotice("");

        try {

            const token = localStorage.getItem("employerToken");

            const res = await API.put(
                `/employer/jobs/${id}`,
                { status },
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            setNotice(
                status === "Closed"
                    ? "Closed. Students can no longer see or apply to it."
                    : `Now open to students.${res.data.alerted ? ` ${res.data.alerted} matching student${res.data.alerted > 1 ? "s" : ""} alerted.` : ""}`
            );

            fetchJobs();

        } catch (err) {

            setError(
                err.response?.data?.message ||
                "Failed to update opportunity."
            );

        }

    };

    const deleteJob = async (id) => {

        if (!window.confirm("Delete this opportunity?")) return;

        try {

            const token = localStorage.getItem("employerToken");

            await API.delete(
                `/employer/jobs/${id}`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            fetchJobs();

        } catch (err) {

            alert(
                err.response?.data?.message ||
                "Failed to delete opportunity."
            );

        }

    };

    if (loading) {

        return (

            <Box
                sx={{
                    display: "flex",
                    justifyContent: "center",
                    mt: 8
                }}
            >

                <CircularProgress />

            </Box>

        );

    }

    return (

        <Box sx={{ p: 4 }}>

            <Box
                sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 3 }}
            >

                <Typography
                    variant="h4"
                    sx={{ fontWeight: 700 }}
                >

                    My Opportunities

                </Typography>

                <Button
                    variant="contained"
                    onClick={() =>
                        navigate("/employer/post-job")
                    }
                >

                    Post Opportunity

                </Button>

            </Box>

            {error && (

                <Alert
                    severity="error"
                    sx={{ mb: 2 }}
                >

                    {error}

                </Alert>

            )}

            {notice && (

                <Alert
                    severity="success"
                    sx={{ mb: 2 }}
                    onClose={() => setNotice("")}
                >

                    {notice}

                </Alert>

            )}

            <TableContainer component={Paper}>

                <Table>

                    <TableHead>

                        <TableRow>

                            <TableCell>
                                Type
                            </TableCell>

                            <TableCell>
                                Title
                            </TableCell>

                            <TableCell>
                                Location
                            </TableCell>

                            <TableCell>
                                Employment
                            </TableCell>

                            <TableCell>
                                Status
                            </TableCell>

                            <TableCell>
                                Applicants
                            </TableCell>

                            <TableCell>
                                Created
                            </TableCell>

                            <TableCell align="center">
                                Actions
                            </TableCell>

                        </TableRow>

                    </TableHead>

                    <TableBody>

                        {

                            jobs.length === 0 ?

                                (

                                    <TableRow>

                                        <TableCell
                                            colSpan={8}
                                            align="center"
                                        >

                                            No opportunities posted yet.

                                        </TableCell>

                                    </TableRow>

                                )

                                :

                                jobs.map((job) => (

                                    <TableRow
                                        key={job._id}
                                    >

                                        <TableCell>

                                            <Chip
                                                label={job.opportunityType || "Job"}
                                                color={
                                                    (job.opportunityType || "Job") === "Job"
                                                        ? "primary"
                                                        : job.opportunityType === "Internship"
                                                            ? "success"
                                                            : "secondary"
                                                }
                                            />

                                        </TableCell>

                                        <TableCell>

                                            {job.title}

                                        </TableCell>

                                        <TableCell>

                                            {job.location}

                                        </TableCell>

                                        <TableCell>

                                            {job.employmentType}

                                        </TableCell>

                                        <TableCell>

                                            <Chip
                                                label={job.expired && job.status === "Open" ? "Expired" : job.status || "Open"}
                                                color={
                                                    job.visibleToStudents
                                                        ? "success"
                                                        : "default"
                                                }
                                            />

                                        </TableCell>

                                        <TableCell>

                                            <Button
                                                size="small"
                                                sx={{ whiteSpace: "nowrap" }}
                                                onClick={() =>
                                                    navigate(`/employer/applicants?jobId=${job._id}`)
                                                }
                                            >

                                                {job.applicantCount || 0} view

                                            </Button>

                                        </TableCell>

                                        <TableCell>

                                            {new Date(
                                                job.createdAt
                                            ).toLocaleDateString()}

                                        </TableCell>

                                        <TableCell
                                            align="center"
                                        >

                                            <Button
                                                size="small"
                                                sx={{ mr: 1 }}
                                                onClick={() =>
                                                    navigate(`/employer/jobs/edit/${job._id}`)
                                                }
                                            >

                                                Edit

                                            </Button>

                                            <Button
                                                size="small"
                                                sx={{ mr: 1 }}
                                                onClick={() =>
                                                    navigate(`/employer/candidates?jobId=${job._id}`)
                                                }
                                            >

                                                Candidates

                                            </Button>

                                            <Button
                                                size="small"
                                                color={["Draft", "Closed"].includes(job.status) ? "success" : "warning"}
                                                sx={{ mr: 1 }}
                                                onClick={() =>
                                                    setStatus(job._id, ["Draft", "Closed"].includes(job.status) ? "Open" : "Closed")
                                                }
                                            >

                                                {job.status === "Draft" ? "Publish" : job.status === "Closed" ? "Reopen" : "Close"}

                                            </Button>

                                            <Button
                                                size="small"
                                                color="error"
                                                onClick={() =>
                                                    deleteJob(job._id)
                                                }
                                            >

                                                Delete

                                            </Button>

                                        </TableCell>

                                    </TableRow>

                                ))

                        }

                    </TableBody>

                </Table>

            </TableContainer>

        </Box>

    );

}

export default EmployerJobs;