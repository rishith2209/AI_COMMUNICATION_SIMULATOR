/**
 * controllers/movieController.js — Movie mode: guided dialogue practice.
 *
 * Routes:
 *   GET  /api/movie/scenes          — List available movie scenes
 *   GET  /api/movie/scene/:id       — Get a specific scene's full script
 *   POST /api/movie/start           — Start a movie session (pick role + scene)
 *   POST /api/movie/evaluate        — Evaluate user's delivered line
 */

const { sendToOllama } = require('../services/ollamaService');
const Conversation = require('../models/Conversation');
const User = require('../models/User');
const movieScripts = require('../data/movieScripts');

// ── GET /api/movie/scenes ────────────────────────────────────────────────────
const getScenes = (req, res) => {
  const sceneList = Object.values(movieScripts).map((scene) => ({
    id: scene.id,
    title: scene.title,
    genre: scene.genre,
    description: scene.description,
    roles: scene.roles,
    difficulty: scene.difficulty,
  }));
  res.json({ success: true, scenes: sceneList });
};

// ── GET /api/movie/scene/:id ──────────────────────────────────────────────────
const getScene = (req, res) => {
  const scene = movieScripts[req.params.id];
  if (!scene) {
    return res.status(404).json({ error: 'Scene not found.' });
  }
  res.json({ success: true, scene });
};

// ── POST /api/movie/start ─────────────────────────────────────────────────────
// body: { sceneId: string, userRole: string }
const startMovieSession = async (req, res) => {
  const { sceneId, userRole } = req.body;

  if (!sceneId || !userRole) {
    return res.status(400).json({ error: 'sceneId and userRole are required.' });
  }

  const scene = movieScripts[sceneId];
  if (!scene) {
    return res.status(404).json({ error: 'Scene not found.' });
  }

  if (!scene.roles.includes(userRole)) {
    return res.status(400).json({ error: `userRole must be one of: ${scene.roles.join(', ')}` });
  }

  try {
    const conversation = await Conversation.create({
      userId: req.user._id,
      mode: 'movie',
      scene_id: sceneId,
      role: userRole,
      scenario: scene.title,
      messages: [],
    });

    // Find the first line NOT spoken by the user's role
    const aiRoles = scene.roles.filter((r) => r !== userRole);
    const firstAiLine = scene.script.find((line) =>
      aiRoles.some((r) => r.toLowerCase() === line.role.toLowerCase())
    );

    const openingLine = firstAiLine ? firstAiLine.text : 'Action! The scene begins.';
    const nextUserLine = scene.script.find((line) =>
      line.role.toLowerCase() === userRole.toLowerCase()
    );

    res.status(201).json({
      success: true,
      conversationId: conversation._id,
      scene: {
        id: scene.id,
        title: scene.title,
        description: scene.description,
      },
      userRole,
      aiOpening: openingLine,
      yourNextLine: nextUserLine ? nextUserLine.text : null, // Guided mode hint
      scriptLength: scene.script.length,
    });
  } catch (err) {
    console.error('[MovieController] Start error:', err.message);
    res.status(500).json({ error: 'Failed to start movie session.' });
  }
};

// ── POST /api/movie/evaluate ──────────────────────────────────────────────────
// body: { conversationId, userLine, expectedLine, lineIndex, actingMode: bool }
const evaluateLine = async (req, res) => {
  const { conversationId, userLine, expectedLine, lineIndex, actingMode } = req.body;

  if (!conversationId || !userLine) {
    return res.status(400).json({ error: 'conversationId and userLine are required.' });
  }

  try {
    const conversation = await Conversation.findOne({
      _id: conversationId,
      userId: req.user._id,
    });
    if (!conversation) {
      return res.status(404).json({ error: 'Session not found.' });
    }

    const scene = movieScripts[conversation.scene_id];

    // Build evaluation prompt for the AI judge
    let evalPrompt;
    if (actingMode) {
      evalPrompt = `You are a professional acting coach and dialogue director.
Scene: "${scene?.title || conversation.scenario}"
The user is playing the role of "${conversation.role}".
User delivered this line: "${userLine}"
${expectedLine ? `The original/expected line was: "${expectedLine}"` : ''}

Evaluate in JSON format:
{
  "score": <number 1-10>,
  "naturalness": "<assessment>",
  "emotion": "<did they capture the right emotion?>",
  "pronunciation_tips": "<any language/phrasing issues>",
  "improvement": "<one specific actionable tip>",
  "director_note": "<brief encouraging director's note>",
  "ai_next_line": "<deliver the next character's line with full dramatic effect>"
}`;
    } else {
      // Guided mode — compare and score accuracy
      evalPrompt = `You are a language coach evaluating a student's line delivery.
Expected: "${expectedLine}"
Student said: "${userLine}"
Rate similarity (pronunciation, meaning, accuracy) and give a score out of 10.
Return JSON: { "score": <1-10>, "feedback": "<feedback>", "correction": "<corrected version if needed>", "next_instruction": "<what to do next>" }`;
    }

    const aiResponse = await sendToOllama([
      { role: 'user', content: evalPrompt },
    ]);

    // Try to parse JSON response
    let evaluation;
    try {
      const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
      evaluation = jsonMatch ? JSON.parse(jsonMatch[0]) : { raw: aiResponse };
    } catch {
      evaluation = { raw: aiResponse };
    }

    // Save to conversation
    conversation.messages.push({ sender: 'user', text: userLine });
    conversation.messages.push({ sender: 'ai', text: JSON.stringify(evaluation) });
    await conversation.save();

    // Get next scene line after the user's current line
    let nextLines = [];
    if (scene && typeof lineIndex === 'number') {
      const aiRoles = scene.roles.filter((r) => r !== conversation.role);
      nextLines = scene.script
        .slice(lineIndex + 1)
        .filter((l) => aiRoles.some((r) => r.toLowerCase() === l.role.toLowerCase()))
        .slice(0, 1);
    }

    await User.findByIdAndUpdate(req.user._id, { $inc: { xp: 5 } }); // Movie = 5x XP

    res.json({
      success: true,
      evaluation,
      nextAiLine: nextLines[0]?.text || null,
      conversationId: conversation._id,
    });
  } catch (err) {
    console.error('[MovieController] Evaluate error:', err.message);
    res.status(500).json({ error: err.message || 'Evaluation failed.' });
  }
};

module.exports = { getScenes, getScene, startMovieSession, evaluateLine };
