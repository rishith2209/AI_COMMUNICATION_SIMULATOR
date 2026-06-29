/**
 * routes/movie.js — Movie mode routes (JWT protected).
 */

const express = require('express');
const router = express.Router();
const { getScenes, getScene, startMovieSession, evaluateLine } = require('../controllers/movieController');
const { protect } = require('../middleware/auth');

// GET  /api/movie/scenes
router.get('/scenes', protect, getScenes);

// GET  /api/movie/scene/:id
router.get('/scene/:id', protect, getScene);

// POST /api/movie/start     — body: { sceneId, userRole }
router.post('/start', protect, startMovieSession);

// POST /api/movie/evaluate  — body: { conversationId, userLine, expectedLine, lineIndex, actingMode }
router.post('/evaluate', protect, evaluateLine);

module.exports = router;
