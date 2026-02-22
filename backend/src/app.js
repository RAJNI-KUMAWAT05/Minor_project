// backend/src/app.js
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');

const app = express();

// ---------- MIDDLEWARE ----------
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(morgan("dev"));

// CORS CONFIG
const FRONTEND = process.env.FRONTEND_URL || "http://localhost:5173";

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      if (origin === FRONTEND) return callback(null, true);
      return callback(new Error("CORS BLOCKED: Origin not allowed"), false);
    },
    credentials: true,
  })
);

// ---------- ROUTES ----------
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/patients", require("./routes/patientRoutes"));
app.use("/api/alerts", require("./routes/alertRoutes"));
app.use("/api/settings", require("./routes/settingsRoutes"));
app.use("/api/ai-summary", require("./routes/aiRoutes"));


// Health Check
app.get("/api/health", (req, res) => res.json({ status: "ok" }));

// ---------- ERROR HANDLER ----------
app.use((err, req, res, next) => {
  console.error("❌ ERROR:", err.message);
  res.status(res.statusCode !== 200 ? res.statusCode : 500).json({
    message: err.message,
    stack: process.env.NODE_ENV === "production" ? "🥞" : err.stack,
  });
});

module.exports = app;
