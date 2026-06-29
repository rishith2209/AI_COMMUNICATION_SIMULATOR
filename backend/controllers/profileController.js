/**
 * controllers/profileController.js — User profile and conversation history.
 *
 * Routes:
 *   GET /api/profile              — Get current user profile + stats
 *   PUT /api/profile              — Update preferred_language, level
 *   GET /api/profile/conversations — Get user's conversation history
 */

const User = require('../models/User');
const Conversation = require('../models/Conversation');

// ── GET /api/profile ──────────────────────────────────────────────────────────
const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    const convCount = await Conversation.countDocuments({ userId: user._id });

    res.json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        username: user.username,
        email: user.email,
        preferred_language: user.preferred_language,
        level: user.level,
        xp: user.xp,
        common_mistakes: user.common_mistakes,
        last_scenario: user.last_scenario,
        createdAt: user.createdAt,
      },
      stats: {
        total_conversations: convCount,
        // XP level milestones
        next_level_xp: getNextLevelXP(user.level, user.xp),
        rank: getRank(user.xp),
      },
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch profile.' });
  }
};

// ── PUT /api/profile ──────────────────────────────────────────────────────────
const updateProfile = async (req, res) => {
  const { preferred_language, level, name } = req.body;

  const allowedLanguages = ['English', 'Hindi', 'Spanish', 'French', 'German', 'Japanese', 'Other'];
  const allowedLevels = ['Beginner', 'Intermediate', 'Advanced'];

  const updates = {};
  if (name) updates.name = name;
  if (preferred_language && allowedLanguages.includes(preferred_language)) {
    updates.preferred_language = preferred_language;
  }
  if (level && allowedLevels.includes(level)) {
    updates.level = level;
  }

  try {
    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    });
    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ error: 'Profile update failed.' });
  }
};

// ── GET /api/profile/conversations ────────────────────────────────────────────
const getConversations = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const conversations = await Conversation.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .select('mode role scenario createdAt messages'); // Exclude full message content for list view

    const total = await Conversation.countDocuments({ userId: req.user._id });

    res.json({
      success: true,
      conversations: conversations.map((c) => ({
        id: c._id,
        mode: c.mode,
        role: c.role,
        scenario: c.scenario,
        messageCount: c.messages.length,
        createdAt: c.createdAt,
      })),
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch conversations.' });
  }
};

// ── XP Helpers ────────────────────────────────────────────────────────────────
const getNextLevelXP = (level, currentXP) => {
  const thresholds = { Beginner: 100, Intermediate: 300, Advanced: Infinity };
  return thresholds[level] - currentXP;
};

const getRank = (xp) => {
  if (xp < 50) return '🌱 Seeds';
  if (xp < 150) return '🌿 Sprout';
  if (xp < 300) return '🌳 Thinker';
  if (xp < 600) return '🗣️ Communicator';
  if (xp < 1000) return '⚡ Orator';
  return '🏆 Master Linguist';
};

// ── GET /api/profile/scores ──────────────────────────────────────────────────
const getScores = async (req, res) => {
  try {
    // Fetch most recent conversations with messages
    const conversations = await Conversation.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(10)
      .select('messages createdAt mode');

    // Collect AI message metrics (which store per-turn scores)
    const scores = [];
    for (const conv of conversations) {
      for (const msg of conv.messages) {
        if (msg.sender === 'ai' && msg.metrics && msg.metrics.overallScore != null) {
          scores.push({
            grammarScore:  msg.metrics.grammarScore,
            clarityScore:  msg.metrics.clarityScore,
            toneScore:     msg.metrics.toneScore,
            overallScore:  msg.metrics.overallScore,
            createdAt:     msg.createdAt,
            mode:          conv.mode,
          });
        }
      }
    }

    // Sort oldest→newest for the chart, keep last 20
    scores.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    const recent = scores.slice(-20);

    // Compute averages
    const avg = (field) => {
      const vals = recent.filter(s => s[field] != null);
      if (!vals.length) return null;
      return Math.round(vals.reduce((sum, s) => sum + s[field], 0) / vals.length);
    };
    const averages = {
      grammarScore:  avg('grammarScore'),
      clarityScore:  avg('clarityScore'),
      toneScore:     avg('toneScore'),
      overallScore:  avg('overallScore'),
    };

    // Generate simple motivational insight
    let insight = '💪 Keep practising — every message makes you better!';
    if (recent.length >= 3) {
      const lowest = Object.entries(averages)
        .filter(([k]) => k !== 'overallScore')
        .sort((a, b) => a[1] - b[1])[0];
      const labelMap = { grammarScore: 'grammar', clarityScore: 'clarity', toneScore: 'tone' };
      const trend = recent.length >= 5
        ? recent.slice(-3).reduce((s, r) => s + r.overallScore, 0) / 3 -
          recent.slice(0, 3).reduce((s, r) => s + r.overallScore, 0) / 3
        : 0;
      if (trend > 3) insight = '📈 Great progress! Your overall score is improving.';
      else if (lowest[1] < 65) insight = `📖 Focus on ${labelMap[lowest[0]]} — it's your biggest growth area.`;
      else if (averages.overallScore >= 80) insight = '⭐ Excellent work! You are communicating very well.';
      else insight = `🎯 You are doing well. Try to sharpen your ${labelMap[lowest[0]]} a bit more.`;
    }

    res.json({ success: true, scores: recent, averages, insight });
  } catch (err) {
    console.error('[ProfileController] Scores error:', err.message);
    res.status(500).json({ error: 'Failed to fetch scores.' });
  }
};

module.exports = { getProfile, updateProfile, getConversations, getScores };
