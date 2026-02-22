const dotenv = require('dotenv');
dotenv.config();
console.log("ENV MONGO URI:", process.env.MONGO_URI);


const app = require('./app');
const connectDB = require('./config/db');

const http = require("http");
const { Server } = require("socket.io");

const server = http.createServer(app);

// Import vitals simulator
const simulateVitals = require("./simulator");

// ----- FIXED SOCKET.IO -----
const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    credentials: true
  },
  transports: ["websocket", "polling"]
});

// make 'io' available inside controllers
app.set("io", io);

io.on("connection", (socket) => {
  console.log("🔌 Client connected:", socket.id);

  socket.on("disconnect", () => {
    console.log("❌ Client disconnected:", socket.id);
  });
});

// ----- START REAL-TIME VITAL SIMULATOR -----
simulateVitals(io);

// ----- START SERVER -----
const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  server.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
  });
});
