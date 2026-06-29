/**
 * controllers/roleplayController.js — Dynamic roleplay engine.
 *
 * Routes:
 *   POST /api/roleplay/start   — Parse scenario, build persona, start session
 *   POST /api/roleplay/reply   — Continue roleplay conversation
 *   GET  /api/roleplay/session/:id — Get conversation history
 */

const { sendToOllama, buildSystemPrompt, buildMemoryContext } = require('../services/ollamaService');
const { detectEmotion, toneInstructionForEmotion } = require('../utils/emotionEngine');
const Conversation = require('../models/Conversation');
const User = require('../models/User');

/**
 * parseScenario — uses simple NLP heuristics to extract role, situation, tone.
 *
 * Examples:
 *   "Act like my girlfriend, I am late" → { role: 'girlfriend', situation: 'I am late', tone: 'concerned' }
 *   "You are a strict boss, I missed deadline" → { role: 'boss', situation: 'I missed deadline', tone: 'strict' }
 */
const parseScenario = (scenarioText) => {
  const lower = scenarioText.toLowerCase();

  // Role detection
  const roleKeywords = {
    girlfriend: ['girlfriend', 'gf', 'lover', 'partner', 'romantic'],
    boss: ['boss', 'manager', 'supervisor', 'director', 'employer'],
    doctor: ['doctor', 'physician', 'dr.', 'surgeon', 'medic'],
    friend: ['friend', 'buddy', 'pal', 'bro', 'bestie', 'mate'],
    stranger: ['stranger', 'unknown', 'random person', 'foreigner'],
    judge: ['judge', 'magistrate', 'court'],
    teacher: ['teacher', 'professor', 'instructor', 'tutor'],
    customer: ['customer', 'client', 'buyer'],
    police: ['police', 'officer', 'cop', 'detective'],
  };

  let detectedRole = 'character';
  for (const [role, keywords] of Object.entries(roleKeywords)) {
    if (keywords.some((kw) => lower.includes(kw))) {
      detectedRole = role;
      break;
    }
  }

  // Tone detection
  const toneKeywords = {
    angry: ['angry', 'furious', 'strict', 'arrogant', 'rude', 'serious'],
    romantic: ['romantic', 'loving', 'tender', 'sweet', 'cute'],
    formal: ['formal', 'professional', 'official', 'business'],
    friendly: ['friendly', 'casual', 'relaxed', 'fun', 'playful'],
    sad: ['sad', 'upset', 'worried', 'concerned', 'emotional'],
  };

  let detectedTone = 'neutral';
  for (const [tone, keywords] of Object.entries(toneKeywords)) {
    if (keywords.some((kw) => lower.includes(kw))) {
      detectedTone = tone;
      break;
    }
  }

  return {
    role: detectedRole,
    situation: scenarioText,
    tone: detectedTone,
  };
};

// ── POST /api/roleplay/start ─────────────────────────────────────────────────
const startRoleplay = async (req, res) => {
  const { scenario } = req.body;

  if (!scenario || scenario.trim() === '') {
    return res.status(400).json({ error: 'Scenario description is required.' });
  }

  try {
    const user = req.user;
    const parsed = parseScenario(scenario);

    // Create a fresh conversation for this session
    const conversation = new Conversation({
      userId: user._id,
      mode: 'roleplay',
      role: parsed.role,
      scenario: parsed.situation,
      tone: parsed.tone,
      messages: [],
    });

    // Memory context
    const memoryCtx = buildMemoryContext(user.common_mistakes, user.last_scenario);

    // Build the opening system prompt
    const systemContent =
      buildSystemPrompt('roleplay', {
        role: parsed.role,
        scenario: parsed.situation,
        tone: parsed.tone,
        language: user.preferred_language,
        level: user.level,
      }) + memoryCtx;

    // First AI message — AI initiates the scene
    const openingMessages = [
      { role: 'system', content: systemContent },
      {
        role: 'user',
        content: `[Scene starts now. You are the ${parsed.role}. Open the scene with your first line based on the scenario: "${parsed.situation}". Make it realistic and emotionally charged.]`,
      },
    ];

    const firstReply = await sendToOllama(openingMessages);

    // Save to DB
    conversation.messages.push({ sender: 'ai', text: firstReply });
    await conversation.save();

    // Update user's last scenario for memory system
    await User.findByIdAndUpdate(user._id, { last_scenario: parsed.situation });

    res.status(201).json({
      success: true,
      conversationId: conversation._id,
      parsed,
      opening: firstReply,
    });
  } catch (err) {
    console.error('[RoleplayController] Start error:', err.message);
    res.status(500).json({ error: err.message || 'Failed to start roleplay.' });
  }
};

// ── POST /api/roleplay/reply ──────────────────────────────────────────────────
const replyRoleplay = async (req, res) => {
  const { conversationId, message } = req.body;

  if (!conversationId || !message) {
    return res.status(400).json({ error: 'conversationId and message are required.' });
  }

  try {
    const user = req.user;
    const conversation = await Conversation.findOne({
      _id: conversationId,
      userId: user._id,
      mode: 'roleplay',
    });

    if (!conversation) {
      return res.status(404).json({ error: 'Roleplay session not found.' });
    }

    // Detect user emotion for adaptive AI response
    const emotion = detectEmotion(message);
    const emotionHint = toneInstructionForEmotion(emotion);
    const memoryCtx = buildMemoryContext(user.common_mistakes, user.last_scenario);

    // Rebuild system prompt for this session
    const systemContent =
      buildSystemPrompt('roleplay', {
        role: conversation.role,
        scenario: conversation.scenario,
        tone: conversation.tone,
        language: user.preferred_language,
        level: user.level,
      }) +
      memoryCtx +
      `\n\nUSER EMOTION: ${emotionHint}`;

    // Build full context window (last 12 messages)
    const historyMessages = conversation.messages.slice(-12).map((m) => ({
      role: m.sender === 'user' ? 'user' : 'assistant',
      content: m.text,
    }));

    const messages = [
      { role: 'system', content: systemContent },
      ...historyMessages,
      { role: 'user', content: message },
    ];

    const aiReply = await sendToOllama(messages);

    // Extract correction if present
    let cleanReply = aiReply;
    let correction = null;
    const correctionMatch = aiReply.match(/📝\s*Correction:([\s\S]*?)(?:\n\n|$)/i);
    if (correctionMatch) {
      correction = correctionMatch[1].trim();
      cleanReply = aiReply.replace(correctionMatch[0], '').trim();
    }

    // Save messages
    conversation.messages.push({ sender: 'user', text: message, emotion_detected: emotion });
    conversation.messages.push({ sender: 'ai', text: aiReply, correction });
    await conversation.save();

    await User.findByIdAndUpdate(user._id, { $inc: { xp: 3 } }); // Roleplay = 3x XP

    res.json({
      success: true,
      reply: cleanReply,
      correction,
      emotion,
      conversationId: conversation._id,
    });
  } catch (err) {
    console.error('[RoleplayController] Reply error:', err.message);
    res.status(500).json({ error: err.message || 'Roleplay reply failed.' });
  }
};

// ── GET /api/roleplay/session/:id ─────────────────────────────────────────────
const getSession = async (req, res) => {
  try {
    const conversation = await Conversation.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!conversation) {
      return res.status(404).json({ error: 'Session not found.' });
    }

    res.json({ success: true, conversation });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch session.' });
  }
};

module.exports = { startRoleplay, replyRoleplay, getSession };
