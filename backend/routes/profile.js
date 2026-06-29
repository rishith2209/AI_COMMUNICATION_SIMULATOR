/**
 * routes/profile.js — User profile routes (JWT protected).
 */

const express = require('express');
const router = express.Router();
const { getProfile, updateProfile, getConversations, getScores } = require('../controllers/profileController');
const { protect } = require('../middleware/auth');

// GET /api/profile
router.get('/', protect, getProfile);

// PUT /api/profile
router.put('/', protect, updateProfile);

// GET /api/profile/conversations?page=1&limit=10
router.get('/conversations', protect, getConversations);

// GET /api/profile/scores
router.get('/scores', protect, getScores);

module.exports = router;
