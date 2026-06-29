/**
 * routes/voice.js — Voice chat routes (JWT protected).
 * Uses multer to handle audio file uploads for Whisper processing.
 */

const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { transcribe, voiceRespond } = require('../controllers/voiceController');
const { protect } = require('../middleware/auth');

// ── Multer config: save audio to /uploads/audio ───────────────────────────────
const uploadDir = path.join(__dirname, '..', 'uploads', 'audio');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const uniqueName = `audio_${Date.now()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  },
});

const fileFilter = (req, file, cb) => {
  // Accept common audio MIME types
  const allowed = ['audio/webm', 'audio/wav', 'audio/mp3', 'audio/mpeg', 'audio/ogg', 'audio/mp4'];
  if (allowed.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error(`Unsupported audio format: ${file.mimetype}`), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 25 * 1024 * 1024 }, // 25MB max
});

// POST /api/voice/transcribe — multipart/form-data with 'audio' field
router.post('/transcribe', protect, upload.single('audio'), transcribe);

// POST /api/voice/respond — JSON body with transcript
router.post('/respond', protect, voiceRespond);

module.exports = router;
