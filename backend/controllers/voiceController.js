/**
 * controllers/voiceController.js — Voice pipeline: audio → Whisper → Ollama → response.
 *
 * Routes:
 *   POST /api/voice/transcribe   — Audio file → transcribed text
 *   POST /api/voice/respond      — Transcribed text → AI response (text for frontend TTS)
 */

const path = require('path');
const { transcribeAudio } = require('../services/whisperService');
const { sendToOllama, buildSystemPrompt, buildMemoryContext } = require('../services/ollamaService');
const { detectEmotion, toneInstructionForEmotion } = require('../utils/emotionEngine');
const Conversation = require('../models/Conversation');
const User = require('../models/User');

// ── POST /api/voice/transcribe ────────────────────────────────────────────────
// Accepts: multipart/form-data with field 'audio'
// Returns: { transcript: string }
const transcribe = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No audio file provided.' });
  }

  try {
    const audioPath = path.resolve(req.file.path);
    const transcript = await transcribeAudio(audioPath);

    if (!transcript || transcript.trim() === '') {
      return res.status(422).json({ error: 'Could not transcribe audio. Please speak clearly.' });
    }

    res.json({ success: true, transcript });
  } catch (err) {
    console.error('[VoiceController] Transcribe error:', err.message);
    res.status(500).json({ error: err.message });
  }
};

// ── POST /api/voice/respond ───────────────────────────────────────────────────
// Accepts: { transcript: string, conversationId?: string }
// Returns: { reply: string, conversationId: string } — frontend reads reply aloud via TTS
const voiceRespond = async (req, res) => {
  const { transcript, conversationId } = req.body;

  if (!transcript || transcript.trim() === '') {
    return res.status(400).json({ error: 'Transcript is required.' });
  }

  try {
    const user = req.user;

    // Load or create voice conversation
    let conversation;
    if (conversationId) {
      conversation = await Conversation.findOne({ _id: conversationId, userId: user._id });
    }
    if (!conversation) {
      conversation = new Conversation({ userId: user._id, mode: 'voice', messages: [] });
    }

    const emotion = detectEmotion(transcript);
    const emotionHint = toneInstructionForEmotion(emotion);
    const memoryCtx = buildMemoryContext(user.common_mistakes, user.last_scenario);

    const systemContent =
      buildSystemPrompt('chat', { language: user.preferred_language, level: user.level }) +
      memoryCtx +
      `\n\nEMOTION NOTE: ${emotionHint}` +
      '\n\nIMPORTANT: This is a VOICE conversation. Keep responses SHORT (1-2 sentences). No markdown or bullet points.';

    const historyMessages = conversation.messages.slice(-8).map((m) => ({
      role: m.sender === 'user' ? 'user' : 'assistant',
      content: m.text,
    }));

    const messages = [
      { role: 'system', content: systemContent },
      ...historyMessages,
      { role: 'user', content: transcript },
    ];

    const aiReply = await sendToOllama(messages);

    // Strip any correction block from voice reply (keep it clean for TTS)
    const cleanReply = aiReply.replace(/📝\s*Correction:[\s\S]*?(?:\n\n|$)/i, '').trim();

    // Save to DB
    conversation.messages.push({ sender: 'user', text: transcript, emotion_detected: emotion });
    conversation.messages.push({ sender: 'ai', text: cleanReply });
    await conversation.save();

    await User.findByIdAndUpdate(user._id, { $inc: { xp: 2 } }); // Voice = 2x XP

    res.json({
      success: true,
      reply: cleanReply,
      conversationId: conversation._id,
    });
  } catch (err) {
    console.error('[VoiceController] Respond error:', err.message);
    res.status(500).json({ error: err.message || 'Voice response failed.' });
  }
};

module.exports = { transcribe, voiceRespond };
