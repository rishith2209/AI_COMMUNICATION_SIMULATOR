/**
 * server.js — Main entry point for the AI Communication Simulator backend.
 * Initializes Express, connects to MongoDB, and registers all routes.
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const connectDB = require('./config/db');

// ── Route imports ────────────────────────────────────────────────────────────
const authRoutes = require('./routes/auth');
const chatRoutes = require('./routes/chat');
const voiceRoutes = require('./routes/voice');
// const roleplayRoutes = require('./routes/roleplay'); // Disabled as integrated into chat
// const movieRoutes = require('./routes/movie'); // Disabled as integrated into chat
const profileRoutes = require('./routes/profile');

// ── Initialize Express ───────────────────────────────────────────────────────
const app = express();

// ── Connect to MongoDB ───────────────────────────────────────────────────────
connectDB();

// ── Global Middleware ────────────────────────────────────────────────────────
app.use(cors({
  origin: '*', // In production, restrict to your frontend domain
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Parse JSON bodies (up to 10mb for audio chunks)
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Serve uploaded audio files temporarily
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ── Serve Frontend ────────────────────────────────────────────────────────────
app.use(express.static(path.join(__dirname, '..', 'public')));

// ── API Routes ───────────────────────────────────────────────────────────────
app.use('/api/auth', authRoutes);         // POST /register, /login
app.use('/api/chat', chatRoutes);         // POST /
app.use('/api/voice', voiceRoutes);       // POST /transcribe, POST /respond
// app.use('/api/roleplay', roleplayRoutes); // Disabled as integrated into chat
// app.use('/api/movie', movieRoutes);       // Disabled as integrated into chat
app.use('/api/profile', profileRoutes);   // GET /, GET /conversations

// ── Health Check ─────────────────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'AI Communication Simulator API is running',
    timestamp: new Date().toISOString(),
  });
});

// ── 404 Handler ───────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// ── Global Error Handler ──────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('[Server Error]', err.stack);
  res.status(err.status || 500).json({
    error: err.message || 'Internal Server Error',
  });
});

// ── Start Server ──────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
  console.log(`🤖 Ollama endpoint: ${process.env.OLLAMA_BASE_URL}`);
  console.log(`🗃️  MongoDB: ${process.env.MONGO_URI}`);
});

module.exports = app;
