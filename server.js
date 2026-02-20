require("dotenv").config();
const express = require("express");
const { createProxyMiddleware } = require("http-proxy-middleware");
const cors = require("cors");

const app = express();

/* ================= CORS ================= */

const allowedOrigins = [
  "http://localhost:5173",
  "https://task-management-frontend-2pz.pages.dev",
];

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);

/* ================= IAM ================= */

app.use(
  "/auth",
  createProxyMiddleware({
    target: `${process.env.IAM_BASE_URL}/api/auth`,
    changeOrigin: true,
    pathRewrite: {
      "^/auth": "",
    },
  })
);

app.use(
  "/iam",
  createProxyMiddleware({
    target: process.env.IAM_BASE_URL,
    changeOrigin: true,
    pathRewrite: {
      "^/iam": "/api",
    },
  })
);

/* ================= PIS ================= */

app.use(
  "/pis",
  createProxyMiddleware({
    target: process.env.PIS_BASE_URL,
    changeOrigin: true,
    pathRewrite: {
      "^/pis": "/api",
    },
  })
);

/* ================= TMS ================= */

app.use(
  "/tasks",
  createProxyMiddleware({
    target: process.env.TASK_BASE_URL,
    changeOrigin: true,
    pathRewrite: {
      "^/tasks": "/api/tasks",
    },
  })
);

app.get("/", (req, res) => {
  res.send("Gateway running...");
});

const PORT = process.env.PORT || 8080;

app.listen(PORT, () => {
  console.log(`🚀 Gateway running on port ${PORT}`);
});