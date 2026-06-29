/**
 * routes/chat.js — Text chat routes (JWT protected).
 */

const express = require('express');
const router = express.Router();
const { textChat } = require('../controllers/chatController');
const { protect } = require('../middleware/auth');

// POST /api/chat
// body: { message: string, conversationId?: string }
router.post('/', protect, textChat);

module.exports = router;
