/**
 * routes/roleplay.js — Dynamic roleplay routes (JWT protected).
 */

const express = require('express');
const router = express.Router();
const { startRoleplay, replyRoleplay, getSession } = require('../controllers/roleplayController');
const { protect } = require('../middleware/auth');

// POST /api/roleplay/start  — body: { scenario: string }
router.post('/start', protect, startRoleplay);

// POST /api/roleplay/reply  — body: { conversationId, message }
router.post('/reply', protect, replyRoleplay);

// GET /api/roleplay/session/:id
router.get('/session/:id', protect, getSession);

module.exports = router;
