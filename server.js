require("dotenv").config();

const express = require("express");
const cors = require("cors");
const {
  createProxyMiddleware,
  fixRequestBody,
} = require("http-proxy-middleware");

const AuthController = require("./controller/auth.controller");

const app = express();

/* ===========================================================
   TRUST PROXY
=========================================================== */

app.set("trust proxy", 1);

/* ===========================================================
   MIDDLEWARE
=========================================================== */

app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

/* ===========================================================
   CORS
=========================================================== */

const allowedOrigins = [
  "http://localhost:5174",
  "http://localhost:5175",
  "http://localhost:5173",
  "https://sthitih.com",
  "https://events.sthitih.com",
  "https://svavas-super-admin-frontend.pages.dev",
];

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);

      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  }),
);

/* ===========================================================
   AUTH ORCHESTRATION
=========================================================== */

app.post("/auth/signup", AuthController.signup);

app.post("/auth/verify-otp", AuthController.verifyOTP);

app.post(
  "/auth/accept-invite",

  AuthController.acceptInvite,
);

/* ===========================================================
   IAM AUTH PROXY
=========================================================== */

app.use(
  "/auth",
  createProxyMiddleware({
    target: process.env.IAM_BASE_URL,
    changeOrigin: true,

    pathRewrite: (path) => `/api/auth${path}`,

    on: {
      proxyReq: (proxyReq, req) => {
        // Browser CORS is handled by the Gateway.
        // Do not forward the browser Origin to IAM.
        proxyReq.removeHeader("origin");

        console.log(
          "➡️ AUTH PROXY:",
          req.method,
          req.originalUrl,
          "=>",
          proxyReq.path,
        );

        fixRequestBody(proxyReq, req);
      },

      proxyRes: (proxyRes, req) => {
        console.log("⬅️ AUTH RESPONSE:", proxyRes.statusCode, req.originalUrl);
      },

      error: (err) => {
        console.error("AUTH PROXY ERROR");
        console.error(err);
      },
    },
  }),
);

/* ===========================================================
   IAM DIRECT APIs
=========================================================== */

app.use(
  "/iam",
  createProxyMiddleware({
    target: `${process.env.IAM_BASE_URL}/api`,
    changeOrigin: true,
    pathRewrite: {
      "^/iam": "",
    },
    on: {
      proxyReq: fixRequestBody,
    },
  }),
);

/* ===========================================================
   PROGRAM MANAGER
=========================================================== */

app.use(
  "/program",
  createProxyMiddleware({
    target: `${process.env.PROGRAM_MANAGER_BASE_URL}/api`,
    changeOrigin: true,
    pathRewrite: {
      "^/program": "",
    },
    on: {
      proxyReq: fixRequestBody,
    },
  }),
);

/* ===========================================================
   EVENT MANAGER
=========================================================== */

app.use(
  "/events-api",
  createProxyMiddleware({
    target: `${process.env.EVENT_MANAGER_BASE_URL}/api`,
    changeOrigin: true,

    pathRewrite: {
      "^/events-api": "",
    },

    on: {
      proxyReq: (proxyReq, req) => {
        console.log("================================");
        console.log("➡️ EVENTS PROXY REQUEST");
        console.log("Method:", req.method);
        console.log("Original URL:", req.originalUrl);
        console.log("Target:", process.env.EVENT_MANAGER_BASE_URL);
        console.log("Proxy Path:", proxyReq.path);
        console.log("================================");

        fixRequestBody(proxyReq, req);
      },

      proxyRes: (proxyRes, req) => {
        console.log("================================");
        console.log("⬅️ EVENTS PROXY RESPONSE");
        console.log("Status:", proxyRes.statusCode);
        console.log("URL:", req.originalUrl);
        console.log("================================");
      },

      error: (err, req) => {
        console.error("================================");
        console.error("❌ EVENTS PROXY ERROR");
        console.error("URL:", req.originalUrl);
        console.error("Method:", req.method);
        console.error("Target:", process.env.EVENT_MANAGER_BASE_URL);
        console.error("Error:", err);
        console.error("================================");
      },
    },
  })
);

/* ===========================================================
   BILLING
=========================================================== */

console.log("================================");
console.log("BILLING_BASE_URL:", process.env.BILLING_BASE_URL);
console.log("Billing Target:", `${process.env.BILLING_BASE_URL}/api`);
console.log("================================");

app.use(
  "/billing",
  createProxyMiddleware({
    target: `${process.env.BILLING_BASE_URL}/api`,
    changeOrigin: true,
    pathRewrite: {
      "^/billing": "",
    },
    on: {
      proxyReq: fixRequestBody,
    },
  }),
);

/* ===========================================================
   PROJECT INITIATION SERVICE
=========================================================== */

app.use(
  "/pis",
  createProxyMiddleware({
    target: `${process.env.PIS_BASE_URL}/api`,
    changeOrigin: true,
    pathRewrite: {
      "^/pis": "",
    },
    on: {
      proxyReq: fixRequestBody,
    },
  }),
);

/* ===========================================================
   TASK MANAGER
=========================================================== */

app.use(
  "/tasks",
  createProxyMiddleware({
    target: `${process.env.TASK_BASE_URL}/api/tasks`,
    changeOrigin: true,
    pathRewrite: {
      "^/tasks": "",
    },
    on: {
      proxyReq: fixRequestBody,
    },
  }),
);

/* ===========================================================
   FORM BUILDER
=========================================================== */

app.use(
  "/forms",
  createProxyMiddleware({
    target: `${process.env.FORM_BUILDER_BASE_URL}/api/forms`,
    changeOrigin: true,
    pathRewrite: {
      "^/forms": "",
    },
    on: {
      proxyReq: fixRequestBody,
    },
  }),
);

/* ===========================================================
   ANALYTICS
=========================================================== */

app.use(
  "/analytics",
  createProxyMiddleware({
    target: `${process.env.TASK_BASE_URL}/api/analytics`,
    changeOrigin: true,
    pathRewrite: {
      "^/analytics": "",
    },
    on: {
      proxyReq: fixRequestBody,
    },
  }),
);

/* ===========================================================
   CHATROOM SERVICE
=========================================================== */

app.use(
  "/chat",
  createProxyMiddleware({
    target: `${process.env.CHATROOM_BASE_URL || "http://localhost:5001"}/api`,
    changeOrigin: true,
    pathRewrite: {
      "^/chat": "",
    },
    on: {
      proxyReq: fixRequestBody,
    },
  }),
);

/* ===========================================================
   HEALTH CHECK
=========================================================== */

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "🚀 API Gateway is running",
  });
});

/* ===========================================================
   START SERVER
=========================================================== */

const PORT = process.env.PORT || 8080;

app.listen(PORT, () => {
  console.log(`🚀 API Gateway running on port ${PORT}`);
});
