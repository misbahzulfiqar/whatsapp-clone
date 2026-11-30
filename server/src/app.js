const path = require("path");
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const cookieParser = require("cookie-parser");

const env = require("./config/env");
const apiRoutes = require("./routes");
const {
  notFoundHandler,
  errorHandler,
} = require("./middleware/error.middleware");

const app = express();

app.use((req, res, next) => {
  const ready = global.__waReady;
  if (!ready) {
    next();
    return;
  }
  Promise.resolve(ready)
    .then(() => next())
    .catch((error) => {
      console.error("Startup failed:", error);
      if (!res.headersSent) {
        res.status(500).json({
          success: false,
          message: error?.message || "Server failed to start",
        });
      }
    });
});

app.use(
  cors({
    origin: env.clientUrl,
    credentials: true,
  })
);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);
app.use(morgan("dev"));
app.use(express.json());
app.use(
  express.urlencoded({
    extended: true,
  })
);
app.use(cookieParser());

// Phase 25 — local uploads
app.use("/uploads", express.static(path.join(__dirname, "../uploads")));

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "WhatsApp Clone API is running",
  });
});

app.get("/health", (req, res) => {
  res.json({
    success: true,
    message: "OK",
    pid: process.pid,
  });
});

app.use("/api", apiRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
