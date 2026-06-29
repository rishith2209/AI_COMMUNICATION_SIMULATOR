/**
 * controllers/chatController.js — Text chat with Ollama.
 *
 * Routes:
 *   POST /api/chat  (protected)
 *
 * Request body:
 *   { message: string, conversationId?: string }
 *
 * Response:
 *   { reply: string, conversationId: string, correction?: string }
 */

const { sendToOllama, buildSystemPrompt, buildMemoryContext } = require('../services/ollamaService');
const { detectEmotion, toneInstructionForEmotion } = require('../utils/emotionEngine');
const Conversation = require('../models/Conversation');
const User = require('../models/User');

// ── POST /api/chat ───────────────────────────────────────────────────────────
const textChat = async (req, res) => {
  const { message, conversationId, role, scenario, tone, movieScene, movieRole, movieMode } = req.body;

  if (!message || message.trim() === '') {
    return res.status(400).json({ error: 'Message cannot be empty.' });
  }

  try {
    const user = req.user;

    // ── 1. Load or create a conversation session ──────────────────────────
    let conversation;
    if (conversationId) {
      conversation = await Conversation.findOne({ _id: conversationId, userId: user._id });
    }
    if (!conversation) {
      conversation = new Conversation({ userId: user._id, mode: 'chat', messages: [] });
    }

    // ── 2. Detect emotion from user's message ─────────────────────────────
    const emotion = detectEmotion(message);
    const emotionHint = toneInstructionForEmotion(emotion);

    // ── 3. Build system prompt with user context + memory ─────────────────
    const memoryCtx = buildMemoryContext(user.common_mistakes, user.last_scenario);
    
    // Determine mode based on whether roleplay or movie parameters were passed
    let mode = 'chat';
    if (role) mode = 'roleplay';
    else if (movieScene) mode = 'movie';
    
    const systemContent =
      buildSystemPrompt(mode, {
        role,
        scenario,
        tone,
        movieScene,
        movieRole,
        movieMode,
        language: user.preferred_language,
        level: user.level,
      }) +
      memoryCtx +
      `\n\nEMOTION NOTE: ${emotionHint}`;

    // ── 4. Build the full messages array (system + history + new message) ──
    const historyMessages = conversation.messages.slice(-10).map((m) => ({
      // Use last 10 messages as context window
      role: m.sender === 'user' ? 'user' : 'assistant',
      content: m.text,
    }));

    const messages = [
      { role: 'system', content: systemContent },
      ...historyMessages,
      { role: 'user', content: message },
    ];

    // ── 5. Call Ollama ─────────────────────────────────────────────────────
    const aiReply = await sendToOllama(messages);

    // ── 6. Parse JSON from AI reply ───────────────────────────────────────
    let cleanReply = aiReply;
    let feedback = null;
    let metrics = { grammarScore: 70, clarityScore: 70, toneScore: 70, overallScore: 70 };
    
    try {
      const jsonStart = aiReply.indexOf('{');
      const jsonEnd = aiReply.lastIndexOf('}');
      if (jsonStart !== -1 && jsonEnd !== -1 && jsonEnd > jsonStart) {
        const jsonBlock = aiReply.substring(jsonStart, jsonEnd + 1);
        const parsed = JSON.parse(jsonBlock);
        if (parsed.reply) cleanReply = parsed.reply;
        if (parsed.feedback) feedback = parsed.feedback;
        if (parsed.metrics) {
          // Ensure all scores are integers, apply fallback of 70 for missing/invalid
          const m = parsed.metrics;
          metrics = {
            grammarScore: Number.isFinite(+m.grammarScore) ? Math.round(+m.grammarScore) : 70,
            clarityScore:  Number.isFinite(+m.clarityScore)  ? Math.round(+m.clarityScore)  : 70,
            toneScore:     Number.isFinite(+m.toneScore)     ? Math.round(+m.toneScore)     : 70,
            overallScore:  Number.isFinite(+m.overallScore)  ? Math.round(+m.overallScore)  : 70,
          };
        }
      }
    } catch (err) {
      console.warn('[ChatController] Failed to parse JSON response from Ollama.');
      // Fallback: use raw response
    }

    // ── 7. Save messages to conversation ──────────────────────────────────
    conversation.messages.push({ sender: 'user', text: message, emotion_detected: emotion });
    conversation.messages.push({ sender: 'ai', text: cleanReply, feedback, metrics });
    await conversation.save();

    // ── 8. Award XP for engagement (1 XP per message) ────────────────────
    await User.findByIdAndUpdate(user._id, { $inc: { xp: 1 } });

    res.json({
      success: true,
      reply: cleanReply,
      feedback,
      metrics,
      emotion,
      conversationId: conversation._id,
    });
  } catch (err) {
    console.error('[ChatController]', err.message);
    res.status(500).json({ error: err.message || 'Chat failed.' });
  }
};

module.exports = { textChat };
