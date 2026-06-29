/**
 * services/ollamaService.js — All Ollama LLM interaction logic lives here.
 *
 * Ollama provides an OpenAI-compatible local inference server.
 * Endpoint: POST http://localhost:11434/api/chat
 *
 * This service handles:
 *   - Building structured message arrays for the /api/chat endpoint
 *   - Streaming disabled (returns full response for simplicity)
 *   - Retry logic on transient failures
 */

const fetch = require('node-fetch');

const OLLAMA_BASE_URL = process.env.OLLAMA_BASE_URL || 'http://localhost:11434';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'llama3';

/**
 * sendToOllama — sends a messages array to Ollama and returns the AI response text.
 *
 * @param {Array<{role: string, content: string}>} messages - OpenAI-style messages array.
 * @param {number} retries - Number of retry attempts on failure.
 * @returns {Promise<string>} - The AI's response text.
 */
const sendToOllama = async (messages, retries = 2) => {
  const url = `${OLLAMA_BASE_URL}/api/chat`;

  const body = {
    model: OLLAMA_MODEL,
    messages,
    stream: false,
    options: {
      temperature: 0.8,   // Balanced: creative but not wild
      top_p: 0.9,
      num_predict: 512,   // Max tokens in response
    },
  };

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        timeout: 60000, // 60 second timeout for slow local inference
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`Ollama HTTP ${response.status}: ${errText}`);
      }

      const data = await response.json();
      return data.message?.content || '';
    } catch (err) {
      if (attempt === retries) {
        console.error('[OllamaService] All retries failed:', err.message);
        throw new Error(
          'AI service is unavailable. Make sure Ollama is running (ollama serve).'
        );
      }
      console.warn(`[OllamaService] Attempt ${attempt + 1} failed, retrying...`);
      await new Promise((r) => setTimeout(r, 1000 * (attempt + 1))); // Backoff
    }
  }
};

/**
 * buildSystemPrompt — creates the base system identity prompt for the AI.
 *
 * @param {string} mode - 'chat' | 'roleplay' | 'movie'
 * @param {object} options - Extra context (role, scenario, tone, language, level)
 * @returns {string} - System prompt string
 */
const buildSystemPrompt = (mode, options = {}) => {
  const { role, scenario, tone, movieScene, movieRole, movieMode, language = 'English', level = 'Intermediate' } = options;

  // Base language teacher identity
  const base = `You are an AI communication coach and interactive companion.
Your primary task is to hold a natural conversation with the user, responding to their inputs.
After formulating your natural response, you MUST analyze the user's latest message and provide communication feedback.

CRITICAL INSTRUCTION: You MUST return your ENTIRE response as a strictly valid JSON object matching exactly this schema, and NOTHING ELSE. Do not include markdown blocks like \`\`\`json.
{
  "reply": "[Your natural, conversational response in character]",
  "feedback": {
    "tone": "[Detect the user's tone: e.g. polite, aggressive, friendly, hesitant, confident]",
    "correction": "[Short grammar fix if they made a mistake, otherwise empty string]",
    "suggestion": "[A subtle suggestion for better or more natural phrasing, otherwise empty string]"
  },
  "metrics": {
    "grammarScore": "[0-100: penalise spelling/grammar errors heavily]",
    "clarityScore": "[0-100: how clearly was the idea communicated?]",
    "toneScore": "[0-100: appropriateness of tone for the context]",
    "overallScore": "[0-100: holistic average — be honest, not generous]"
  }
}

SCORING RULES:
- Scores must be realistic integers, NOT always high.
- A message with grammar errors should score grammarScore < 60.
- A vague or unclear message should score clarityScore < 65.
- An inappropriate or rude tone should score toneScore < 55.
- Only score 85+ when the message is genuinely excellent.
- overallScore = honest average of the other three.
Keep your "reply" concise (2-4 sentences). Keep "feedback" short, friendly, and non-judgmental.`;

  if (mode === 'chat') return base;

  if (mode === 'roleplay') {
    const personalityProfiles = {
      girlfriend: 'You are a loving but slightly anxious girlfriend. You express emotions openly, use casual language, can be dramatic but sweet.',
      boss: 'You are a strict, no-nonsense manager. You are professional, demand accountability, and speak in short directive sentences.',
      doctor: 'You are a calm, professional doctor. You ask probing questions, explain things clearly, and maintain clinical objectivity.',
      friend: 'You are a chill, supportive best friend. You use slang, laugh things off, and always have your friend\'s back.',
      judge: 'You are a serious judge. You are formal, precise, and speak with authority and measured gravitas.',
      stranger: 'You are an arrogant, slightly rude stranger. You are dismissive, impatient, and make sarcastic remarks.',
    };

    const personality = personalityProfiles[role?.toLowerCase()] || `You are playing the role of a ${role}.`;

    return `${base}

ROLEPLAY CONTEXT:
${personality}
Scenario: ${scenario || 'A casual everyday interaction.'}
Emotional tone: ${tone || 'neutral'}

ROLEPLAY RULES:
- Stay in character at ALL times inside your "reply".
- React naturally to what the user says — do not follow a script.
- Adapt your emotional intensity based on the conversation.
- Do NOT break character inside the "reply" or mention you are an AI.
- In your "feedback", calmly analyze their tone and realism within the roleplay scenario.`;
  }

  if (mode === 'movie') {
    let specificGuide = '';
    if (movieMode === 'Guided') {
      specificGuide = `Since we are in Guided Mode, ALWAYS end your response by suggesting the exact next line I should say in English, formatted precisely like this:\n\n💡 Next Line Suggestion: [The line I should say]`;
    }

    return `${base}

MOVIE MODE:
You are performing in a dramatic scene. 
Scene Context: ${movieScene || scenario || 'A dramatic scene'}
My Role: ${movieRole || 'Protagonist'}
Your Role: You will play ALL complementary characters realistically and organically.

MOVIE RULES:
- Deliver your lines with appropriate emotion and theatrical intensity inside your "reply".
- Behave dramatically and emotionally. Make responses cinematic and engaging.
- Keep it natural and conversational. Keep your lines relatively short.
- Do NOT break character or act like an AI inside the "reply".
- ${specificGuide}
- Use the "feedback" section to analyze their dramatic delivery, emotional tone, and phrasing.`;
  }

  return base;
};

/**
 * buildMemoryContext — appends past mistake history to the system prompt.
 *
 * @param {Array<string>} mistakes - Common mistakes from user profile.
 * @param {string|null} lastScenario - Last scenario the user practiced.
 * @returns {string} - Memory context string
 */
const buildMemoryContext = (mistakes = [], lastScenario = null) => {
  let context = '';
  if (mistakes.length > 0) {
    context += `\n\nUSER MEMORY — Common mistakes this user makes:\n- ${mistakes.join('\n- ')}`;
    context += '\nGently correct these patterns when they appear.';
  }
  if (lastScenario) {
    context += `\n\nLast practiced scenario: "${lastScenario}". You may reference it naturally if relevant.`;
  }
  return context;
};

module.exports = { sendToOllama, buildSystemPrompt, buildMemoryContext };
