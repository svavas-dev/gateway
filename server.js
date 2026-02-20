require("dotenv").config();
const express = require("express");
const { createProxyMiddleware } = require("http-proxy-middleware");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

/* ================= IAM ================= */

// /auth → /api/auth
app.use("/auth", createProxyMiddleware({
  target: process.env.IAM_BASE_URL,
  changeOrigin: true,
  pathRewrite: {
    "^/auth": "/api/auth",
  },
}));

// /iam → other IAM routes
app.use("/iam", createProxyMiddleware({
  target: process.env.IAM_BASE_URL,
  changeOrigin: true,
  pathRewrite: {
    "^/iam": "/api",
  },
}));

/* ================= PIS ================= */

app.use("/pis", createProxyMiddleware({
  target: process.env.PIS_BASE_URL,
  changeOrigin: true,
  pathRewrite: {
    "^/pis": "/api",
  },
}));

/* ================= TMS ================= */

app.use("/tasks", createProxyMiddleware({
  target: process.env.TASK_BASE_URL,
  changeOrigin: true,
  pathRewrite: {
    "^/tasks": "/api/tasks",
  },
}));

app.get("/", (req, res) => {
  res.send("API Gateway is running...");
});

const PORT = process.env.PORT || 8080;

app.listen(PORT, () => {
  console.log(`🚀 Gateway running on port ${PORT}`);
});