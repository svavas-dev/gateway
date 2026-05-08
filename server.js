require("dotenv").config();
const express = require("express");
const { createProxyMiddleware } = require("http-proxy-middleware");
const cors = require("cors");

const app = express();

/* ================= TRUST PROXY ================= */
// Because Railway sits behind a reverse proxy
app.set("trust proxy", 1);

/* ================= CORS ================= */

const allowedOrigins = [
  "http://localhost:5173",
  "https://sthitih.com",
];

app.use(
  cors({
    origin: function (origin, callback) {
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
    credentials: true,
  })
);

/* ================= IAM AUTH ================= */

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

/* ================= IAM OTHER ROUTES ================= */

app.use(
  "/iam",
  createProxyMiddleware({
    target: `${process.env.IAM_BASE_URL}/api`,
    changeOrigin: true,
    pathRewrite: {
      "^/iam": "",
    },
  })
);

/* ================= PIS ================= */

app.use(
  "/pis",
  createProxyMiddleware({
    target: `${process.env.PIS_BASE_URL}/api`,
    changeOrigin: true,
    pathRewrite: {
      "^/pis": "",
    },
  })
);

/* ================= TASK MANAGER ================= */

app.use(
  "/tasks",
  createProxyMiddleware({
    target: `${process.env.TASK_BASE_URL}/api/tasks`,
    changeOrigin: true,
    pathRewrite: {
      "^/tasks": "",
    },
  })
);

/* ================= Form Builder ================= */

app.use(
  "/forms",
  createProxyMiddleware({
    target: `${process.env.FORM_BUILDER_BASE_URL}/api/forms`,
    changeOrigin: true,
    pathRewrite: {
      "^/forms": "",
    },
  })
);

/* ================= ANALYTICS ================= */

app.use(
  "/analytics",
  createProxyMiddleware({
    target: `${process.env.TASK_BASE_URL}/api/analytics`,
    changeOrigin: true,
    pathRewrite: {
      "^/analytics": "",
    },
  })
);
/* ================= HEALTH ================= */

app.get("/", (req, res) => {
  res.send("🚀 API Gateway is running...");
});

/* ================= START ================= */

const PORT = process.env.PORT || 8080;

app.listen(PORT, () => {
  console.log(`🚀 Gateway running on port ${PORT}`);
});