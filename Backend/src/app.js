// Express app only: no DB connection and no listen(), so tests can import it.
const express = require("express");
const cors = require("cors");
const { UPLOAD_DIR, ensureUploadDir } = require("./config/paths");

const NotFoundMiddleware = require("./middleware/NotFoundMiddleware");
const ErrorMiddleware = require("./middleware/ErrorMiddleware");

const app = express();

// multer writes avatars here, and it is served statically below
ensureUploadDir();

app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" }));
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

app.use("/uploads", express.static(UPLOAD_DIR));

app.get("/", (req, res) => {
  res.status(200).json({ success: true, data: null, message: "Career Guidance Portal Backend is running" });
});

app.use("/api/auth", require("./routes/AuthRoutes"));
app.use("/api/profile", require("./routes/ProfileRoutes"));
app.use("/api/uploads", require("./routes/UploadRoutes"));
app.use("/api/dsa", require("./routes/DSARoutes"));
app.use("/api/interview", require("./routes/InterviewRoutes"));
app.use("/api/bookmarks", require("./routes/BookmarkRoutes"));
app.use("/api/resumes", require("./routes/ResumeRoutes"));
app.use("/api/placement", require("./routes/PlacementRoutes"));
app.use("/api/jobs", require("./routes/JobRoutes"));
app.use("/api/practice", require("./routes/PracticeRoutes"));
app.use("/api/learning", require("./routes/LearningRoutes"));
app.use("/api/dashboard", require("./routes/DashboardRoutes"));
app.use("/api/admin", require("./routes/AdminRoutes"));

app.use(NotFoundMiddleware);
app.use(ErrorMiddleware);

module.exports = app;
