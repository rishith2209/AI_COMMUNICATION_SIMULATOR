/**
 * models/Conversation.js — Stores full conversation history per session.
 * Each document represents one conversation session (chat, roleplay, movie).
 */

const mongoose = require('mongoose');

// Individual message within a conversation
const MessageSchema = new mongoose.Schema(
  {
    sender: {
      type: String,
      enum: ['user', 'ai'],
      required: true,
    },
    text: {
      type: String,
      required: true,
    },
    // Optional fields populated by AI
    correction: {
      type: String,
      default: null,
    },
    suggestion: {
      type: String,
      default: null,
    },
    emotion_detected: {
      type: String,
      default: null,
    },
    metrics: {
      grammarScore: { type: Number, default: null },
      clarityScore:  { type: Number, default: null },
      toneScore:     { type: Number, default: null },
      overallScore:  { type: Number, default: null },
    },
  },
  { timestamps: true }
);

const ConversationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true, // Fast lookup by user
    },
    mode: {
      type: String,
      enum: ['chat', 'voice', 'roleplay', 'movie'],
      default: 'chat',
    },
    role: {
      type: String,
      default: null, // e.g., "girlfriend", "doctor", "Gladiator"
    },
    scenario: {
      type: String,
      default: null, // Full scenario text from user
    },
    tone: {
      type: String,
      default: null, // e.g., "angry", "romantic", "formal"
    },
    messages: [MessageSchema],
    // Movie mode specific
    scene_id: {
      type: String,
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Conversation', ConversationSchema);
