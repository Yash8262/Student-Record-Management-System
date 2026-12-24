// Load environment variables from .env file FIRST
require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');

const studentRoutes = require('./routes/studentRoutes');

// ─── App Setup ──────────────────────────────────────────────────────────────
const app = express();
const PORT = process.env.PORT || 3000;

// ─── Middleware ──────────────────────────────────────────────────────────────
app.use(cors());                           // Allow cross-origin requests
app.use(express.json());                   // Parse JSON request bodies
app.use(express.urlencoded({ extended: true })); // Parse URL-encoded bodies

// Serve static files from the 'public' folder
app.use(express.static(path.join(__dirname, 'public')));

// ─── API Routes ──────────────────────────────────────────────────────────────
app.use('/api/students', studentRoutes);

// ─── Health Check ────────────────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'Student Record Management System API is running',
    dbStatus: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString(),
  });
});

// ─── Catch-all: Serve index.html for any non-API route ──────────────────────
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ─── MongoDB Connection ───────────────────────────────────────────────────────
const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  console.error('❌  MONGODB_URI is not defined in your .env file!');
  console.error('    Please create a .env file based on .env.example');
  process.exit(1);
}

mongoose
  .connect(MONGODB_URI)
  .then(() => {
    console.log('✅  MongoDB connected successfully');
    // Start the server only after a successful DB connection
    app.listen(PORT, () => {
      console.log(`🚀  Server running at http://localhost:${PORT}`);
      console.log(`📋  API available at http://localhost:${PORT}/api/students`);
      console.log('    Press Ctrl+C to stop the server\n');
    });
  })
  .catch((err) => {
    console.error('❌  MongoDB connection failed:', err.message);
    console.error('\n📌  Troubleshooting tips:');
    console.error('    • Make sure MongoDB is running locally (mongod command)');
    console.error('    • Or replace MONGODB_URI in .env with your Atlas connection string');
    process.exit(1);
  });

// ─── Graceful Shutdown ────────────────────────────────────────────────────────
process.on('SIGINT', async () => {
  console.log('\n🛑  Shutting down server...');
  await mongoose.connection.close();
  console.log('✅  MongoDB connection closed.');
  process.exit(0);
});
