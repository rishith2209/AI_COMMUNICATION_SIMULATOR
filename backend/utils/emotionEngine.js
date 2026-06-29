/**
 * utils/emotionEngine.js — Keyword-based emotion detection from user messages.
 *
 * Detects the emotional context of a message to help the AI adapt its response tone.
 * Lightweight string analysis — no external model needed.
 */

// Keyword maps for common emotions
const EMOTION_MAP = {
  angry: ['angry', 'furious', 'mad', 'hate', 'stupid', 'idiot', 'terrible', 'worst', 'useless', 'ridiculous'],
  sad: ['sad', 'upset', 'cry', 'crying', 'depressed', 'unhappy', 'miserable', 'lonely', 'lost', 'hopeless'],
  happy: ['happy', 'great', 'awesome', 'wonderful', 'excited', 'yay', 'love', 'fantastic', 'brilliant', 'joy'],
  anxious: ['nervous', 'worried', 'scared', 'afraid', 'stress', 'stressed', 'panic', 'anxious', 'tension'],
  confused: ['confused', 'don\'t understand', 'what', 'huh', 'unclear', 'lost', 'help', 'explain'],
  formal: ['sir', 'madam', 'please', 'kindly', 'regards', 'sincerely', 'accordingly', 'therefore'],
  romantic: ['love', 'miss you', 'beautiful', 'darling', 'sweetheart', 'heart', 'kiss', 'hug'],
};

/**
 * detectEmotion — returns the dominant detected emotion from a text string.
 *
 * @param {string} text - User's message.
 * @returns {string} - Detected emotion label or 'neutral'.
 */
const detectEmotion = (text) => {
  if (!text) return 'neutral';
  const lower = text.toLowerCase();

  const scores = {};
  for (const [emotion, keywords] of Object.entries(EMOTION_MAP)) {
    scores[emotion] = keywords.filter((kw) => lower.includes(kw)).length;
  }

  const topEmotion = Object.entries(scores).sort((a, b) => b[1] - a[1])[0];
  return topEmotion && topEmotion[1] > 0 ? topEmotion[0] : 'neutral';
};

/**
 * toneInstructionForEmotion — returns an instruction string telling the AI
 * how to respond given the detected user emotion.
 *
 * @param {string} emotion
 * @returns {string}
 */
const toneInstructionForEmotion = (emotion) => {
  const instructions = {
    angry: 'The user seems angry or frustrated. Respond calmly and de-escalate if in roleplay; if tutoring, be extra supportive.',
    sad: 'The user seems sad or upset. Be empathetic, gentle, and encouraging.',
    happy: 'The user is in a great mood! Match their energy — be upbeat and enthusiastic.',
    anxious: 'The user seems anxious. Be reassuring, clear, and structured in your response.',
    confused: 'The user seems confused. Give a clear, step-by-step explanation.',
    formal: 'The user is being formal. Match with professional, polished language.',
    romantic: 'The context is romantic. Respond warmly and sentimentally.',
    neutral: 'Respond naturally and conversationally.',
  };
  return instructions[emotion] || instructions.neutral;
};

/**
 * extractGrammarMistakes — heuristic extraction of common grammar issues from text.
 * Returns an array of string descriptors for detected issues.
 *
 * @param {string} text
 * @returns {string[]}
 */
const extractGrammarMistakes = (text) => {
  const mistakes = [];
  if (!text) return mistakes;

  // Common patterns (simple heuristics — the LLM does the heavy lifting)
  if (/\bi am\b/i.test(text) && !/\bi'?m\b/i.test(text)) {
    /* correctly handled by LLM */
  }
  if (/\bhe don't\b|\bshe don't\b|\bit don't\b/i.test(text)) {
    mistakes.push("Subject-verb agreement: don't → doesn't for he/she/it");
  }
  if (/\byesterday i go\b|\byesterday i come\b/i.test(text)) {
    mistakes.push('Past tense: "go"/"come" should be "went"/"came" for past events');
  }
  if (/\bmore better\b|\bmore faster\b|\bmore easier\b/i.test(text)) {
    mistakes.push('Double comparative: "more better" → "better"');
  }
  if (/\bi has\b|\byou has\b/i.test(text)) {
    mistakes.push('Subject-verb agreement: "I has" → "I have"');
  }

  return mistakes;
};

module.exports = { detectEmotion, toneInstructionForEmotion, extractGrammarMistakes };
