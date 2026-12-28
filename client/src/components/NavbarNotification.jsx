import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Box,
  IconButton,
  Badge,
  Menu,
  MenuItem,
  Typography,
  Divider,
  Chip,
  Stack,
  Button,
} from "@mui/material";

import NotificationsIcon from "@mui/icons-material/Notifications";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import WorkIcon from "@mui/icons-material/Work";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import PersonIcon from "@mui/icons-material/Person";

import API from "../services/api";

const REFRESH_MS = 60000;

function timeAgo(date) {
  const mins = Math.max(0, Math.round((Date.now() - new Date(date)) / 60000));
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  if (mins < 1440) return `${Math.floor(mins / 60)}h ago`;
  return `${Math.floor(mins / 1440)}d ago`;
}

// tokenKey: "token" for students, "employerToken" for companies
const NavbarNotification = ({ tokenKey = "token" }) => {
  const navigate = useNavigate();
  const [anchorEl, setAnchorEl] = useState(null);
  const open = Boolean(anchorEl);

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const auth = useCallback(
    () => ({ headers: { Authorization: `Bearer ${localStorage.getItem(tokenKey)}` } }),
    [tokenKey]
  );

  const load = useCallback(() => {
    if (!localStorage.getItem(tokenKey) || document.hidden) return;
    API.get("/notifications", auth())
      .then((res) => {
        setNotifications(res.data.notifications || []);
        setUnreadCount(res.data.unread || 0);
      })
      .catch(() => {}); // the bell simply keeps what it had
  }, [auth, tokenKey]);

  useEffect(() => {
    load();
    const timer = setInterval(load, REFRESH_MS);
    return () => clearInterval(timer);
  }, [load]);

  const handleClick = (event) => {
    setAnchorEl(event.currentTarget);
    load();
  };
  const handleClose = () => setAnchorEl(null);

  const handleMarkAllRead = () => {
    setNotifications((list) => list.map((n) => ({ ...n, read: true })));
    setUnreadCount(0);
    API.put("/notifications/read", {}, auth()).catch(() => {});
  };

  const openItem = (item) => {
    handleClose();
    if (!item.read) {
      setNotifications((list) => list.map((n) => (n._id === item._id ? { ...n, read: true } : n)));
      setUnreadCount((n) => Math.max(0, n - 1));
      API.put("/notifications/read", { id: item._id }, auth()).catch(() => {});
    }
    if (item.link) navigate(item.link);
  };

  const getIcon = (type) => {
    switch (type) {
      case "interview":
        return <CalendarMonthIcon sx={{ color: "var(--eh-blue)", fontSize: 20 }} />;
      case "applicant":
        return <PersonIcon sx={{ color: "var(--eh-blue)", fontSize: 20 }} />;
      case "invite":
        return <AutoAwesomeIcon sx={{ color: "var(--eh-purple)", fontSize: 20 }} />;
      default:
        return <WorkIcon sx={{ color: "var(--eh-green)", fontSize: 20 }} />;
    }
  };

  return (
    <Box>
      <IconButton onClick={handleClick} aria-label="Notifications" sx={{ color: "text.primary" }}>
        <Badge badgeContent={unreadCount} color="error">
          <NotificationsIcon />
        </Badge>
      </IconButton>

      <Menu
        anchorEl={anchorEl}
        open={open}
        onClose={handleClose}
        transformOrigin={{ horizontal: "right", vertical: "top" }}
        anchorOrigin={{ horizontal: "right", vertical: "bottom" }}
        slotProps={{ paper: {
          sx: {
            width: 360,
            maxHeight: 480,
            bgcolor: "rgb(var(--eh-card) / 0.95)",
            backdropFilter: "blur(20px)",
            border: "1px solid rgb(var(--eh-line) / 0.1)",
            borderRadius: "16px",
            color: "var(--eh-ink)",
            mt: 1.5,
            boxShadow: "0 10px 30px rgba(0,0,0,0.5)",
          },
        } }}
      >
        <Box sx={{ p: 2, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>
              Notifications
            </Typography>
            {unreadCount > 0 && (
              <Chip
                label={`${unreadCount} New`}
                size="small"
                sx={{
                  bgcolor: "rgba(37, 99, 235, 0.2)",
                  color: "var(--eh-blue)",
                  fontWeight: 700,
                  fontSize: "0.7rem",
                }}
              />
            )}
          </Stack>
          <Button
            size="small"
            onClick={handleMarkAllRead}
            sx={{ color: "rgb(var(--eh-soft) / 0.7)", fontSize: "0.75rem", textTransform: "none" }}
          >
            Mark all read
          </Button>
        </Box>

        <Divider sx={{ borderColor: "rgb(var(--eh-line) / 0.08)" }} />

        {notifications.length === 0 ? (
          <Box sx={{ p: 3, textAlign: "center" }}>
            <Typography variant="body2" sx={{ color: "rgb(var(--eh-soft) / 0.6)" }}>
              No notifications
            </Typography>
          </Box>
        ) : (
          notifications.map((item) => (
            <MenuItem
              key={item._id}
              onClick={() => openItem(item)}
              sx={{
                p: 2,
                whiteSpace: "normal",
                bgcolor: item.read ? "transparent" : "rgba(37, 99, 235, 0.06)",
                borderBottom: "1px solid rgb(var(--eh-line) / 0.04)",
                "&:hover": { bgcolor: "rgb(var(--eh-line) / 0.05)" },
              }}
            >
              <Stack direction="row" spacing={1.5} sx={{ alignItems: "flex-start", width: "100%" }}>
                <Box
                  sx={{
                    p: 1,
                    borderRadius: "10px",
                    bgcolor: "rgb(var(--eh-line) / 0.05)",
                    display: "flex",
                  }}
                >
                  {getIcon(item.type)}
                </Box>
                <Box sx={{ flexGrow: 1 }}>
                  <Typography variant="body2" sx={{ fontWeight: 700, color: "var(--eh-ink-3)" }}>
                    {item.title}
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{ color: "rgb(var(--eh-soft) / 0.7)", display: "block", mt: 0.3 }}
                  >
                    {item.message}
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{ color: "rgb(var(--eh-soft) / max(0.4, var(--eh-soft-min)))", fontSize: "0.65rem", mt: 0.5, display: "block" }}
                  >
                    {timeAgo(item.createdAt)}
                  </Typography>
                </Box>
              </Stack>
            </MenuItem>
          ))
        )}
      </Menu>
    </Box>
  );
};

export default NavbarNotification;