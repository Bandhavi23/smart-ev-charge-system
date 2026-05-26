const express = require("express");
const cors = require("cors");
const http = require("http");
require("dotenv").config();

const connectDB = require("./config/db");
const socketUtil = require("./utils/socket");
const seedDB = require("./utils/seedStations");

const app = express();
const server = http.createServer(app);

// Initialize socket.io
const io = socketUtil.init(server);

// Connect database and run seed script
connectDB().then(() => {
  seedDB();
});

// Middleware
app.use(cors());
app.use(express.json());

// Routes
const authRoutes = require("./routes/authRoutes");
const stationRoutes = require("./routes/stationRoutes");
const bookingRoutes = require("./routes/bookingRoutes");

app.use("/api/auth", authRoutes);
app.use("/api/stations", stationRoutes);
app.use("/api/bookings", bookingRoutes);

// Seed route for manual trigger
app.post("/api/seed", async (req, res) => {
  try {
    await seedDB();
    res.json({ message: "Seed script executed successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Test route
app.get("/", (req, res) => {
  res.send("EV Charging API Running with Real-Time WebSockets...");
});

const PORT = 5000;

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});