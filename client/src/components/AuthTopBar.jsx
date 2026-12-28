import { Box, Button } from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { Link } from "react-router-dom";

import ThemeToggle from "./ThemeToggle";

// Shown above every login and register page: a way back to the home page, and the light/dark switch
export default function AuthTopBar({ children }) {
  return (
    <Box sx={{ position: "relative" }}>
      <Box
        sx={{
          position: "absolute", top: 16, left: 16, right: 16, zIndex: 2,
          display: "flex", justifyContent: "space-between", alignItems: "center", pointerEvents: "none",
          "& > *": { pointerEvents: "auto" },
        }}
      >
        <Button
          component={Link}
          to="/"
          startIcon={<ArrowBackIcon />}
          sx={{
            bgcolor: "background.paper", color: "text.primary", px: 2, py: 1,
            "&:hover": { bgcolor: "background.default" },
          }}
        >
          Home
        </Button>
        <ThemeToggle />
      </Box>
      {children}
    </Box>
  );
}
