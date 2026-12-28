import { Button, Container, Paper, Stack, Typography } from "@mui/material";
import ErrorOutlinedIcon from "@mui/icons-material/ErrorOutlined";
import HomeIcon from "@mui/icons-material/Home";
import { useNavigate } from "react-router-dom";

function NotFound() {
    const navigate = useNavigate();

    return (
        <Container maxWidth="md">
            <Paper
                elevation={0}
                sx={{
                    mt: 10,
                    p: 8,
                    textAlign: "center",
                    borderRadius: 6,
                    background:
                        "linear-gradient(135deg,#2563eb,#4f46e5,#7c3aed)",
                    color: "#fff"
                }}
            >
                <ErrorOutlinedIcon
                    sx={{
                        fontSize: 120,
                        mb: 3,
                        opacity: 0.95
                    }}
                />

                <Typography variant="h1" sx={{ fontWeight: 800 }}>
                    404
                </Typography>

                <Typography
                    variant="h4"
                    sx={{ mt: 2, fontWeight: 700 }}
                >
                    Page Not Found
                </Typography>

                <Typography
                    variant="h6"
                    sx={{ mt: 2, opacity: 0.9,
                        maxWidth: 650,
                        mx: "auto"
                    }}
                >
                    Sorry, the page you're looking for doesn't exist or may have
                    been moved.
                </Typography>

                <Stack
                    direction={{
                        xs: "column",
                        sm: "row"
                    }}
                    spacing={2}
                    sx={{ justifyContent: "center", mt: 6 }}
                >
                    <Button
                        variant="contained"
                        color="inherit"
                        startIcon={<HomeIcon />}
                        size="large"
                        onClick={() => navigate("/")}
                        sx={{
                            color: "#1d4ed8",
                            bgcolor: "#fff",
                            "&:hover": { bgcolor: "#e2e8f0" },
                            px: 5,
                            borderRadius: 3,
                            fontWeight: 700
                        }}
                    >
                        Go to Home
                    </Button>

                    <Button
                        variant="outlined"
                        size="large"
                        onClick={() => navigate(-1)}
                        sx={{
                            color: "var(--eh-ink)",
                            borderColor: "#fff",
                            px: 5,
                            borderRadius: 3,
                            "&:hover": {
                                borderColor: "#fff",
                                backgroundColor: "rgb(var(--eh-line) / 0.12)"
                            }
                        }}
                    >
                        Go Back
                    </Button>
                </Stack>
            </Paper>
        </Container>
    );
}

export default NotFound;