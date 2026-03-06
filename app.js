// app.js
require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const path = require("path");
const connectDb = require("./config/db");

// Import routes
const userRoutes = require("./routes/userRoutes");
const venueRoutes = require("./routes/VenueRoute");
const bookingRoutes = require("./routes/BookingRoute");
const contactRoutes = require("./routes/contactRoute");
const storyRoutes = require("./routes/StoryRoute");
const dashboardRoutes = require("./routes/dashboardRoutes.JS"); // ensure exact filename

const app = express();

// ✅ Connect to DB
connectDb();

// ✅ CORS (must be BEFORE routes)
app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// ✅ Preflight
app.options("*", cors());

// ✅ Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(helmet());
app.use(morgan("dev"));

// ✅ Static uploads
app.use(
  "/uploads",
  express.static(path.join(__dirname, "uploads"), {
    setHeaders: (res) => {
      res.set("Access-Control-Allow-Origin", "*");
      res.set("Cross-Origin-Resource-Policy", "cross-origin");
    },
  })
);

// ✅ Routes
app.use("/api/users", userRoutes);
app.use("/api/venues", venueRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/contact", contactRoutes);
app.use("/api/stories", storyRoutes);
app.use("/api/dashboard", dashboardRoutes);

// ✅ Root Route
app.get("/", (req, res) => {
  res.send("Welcome to the Venue Booking API!");
});

// ✅ Global Error Handling Middleware (WITH STACK)
app.use((err, req, res, next) => {
  console.error("UNHANDLED ERROR:", err);

  return res.status(500).json({
    error: "Something went wrong!",
    details: err?.message || "Unknown error",
    stack: err?.stack, // ✅ THIS WILL SHOW FILE + LINE
  });
});

module.exports = app;