const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const fs = require("fs");
const path = require("path");

dotenv.config();

const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoute");
const summarizeRoutes = require("./routes/summarizeRoute");

const app = express();

// Render/other proxies sit in front of the app; needed for correct req.ip etc.
app.set("trust proxy", 1);

// Make sure the folders used for temp uploads and generated downloads exist.
["uploads", "downloads"].forEach((dir) => {
  const fullPath = path.join(__dirname, dir);
  if (!fs.existsSync(fullPath)) {
    fs.mkdirSync(fullPath, { recursive: true });
  }
});

// CORS: allow the deployed frontend origin. Supports a comma-separated list
// in FRONTEND_URL for previewing multiple environments (e.g. local + prod).
const allowedOrigins = (process.env.FRONTEND_URL || "http://localhost:3000")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow non-browser requests (no Origin header), e.g. health checks/curl.
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin)) return callback(null, true);
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  })
);

app.use(express.json());

app.get("/", (req, res) => {
  res.json({ status: "ok", service: "AI Summarizer API" });
});

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

connectDB();

app.use("/api/auth", authRoutes);
app.use("/api/summarize", summarizeRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: "Route not found" });
});

// Central error handler — keeps stack traces out of API responses.
app.use((err, req, res, next) => {
  console.error("Unhandled error:", err.message);
  if (err.message === "Not allowed by CORS") {
    return res.status(403).json({ error: "Not allowed by CORS" });
  }
  res.status(err.status || 500).json({ error: "Internal server error" });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
