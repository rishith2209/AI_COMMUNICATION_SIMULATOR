/* ============================================
   chat.js — Text Chat page logic
   ============================================ */

let currentConversationId = null;

// Roleplay State
let isRoleplayActive = false;
let rpRole = '';
let rpTone = '';
let rpScenario = '';

// Movie State
let isMovieActive = false;
let movieScene = '';
let movieRole = '';
let movieMode = '';

document.addEventListener('DOMContentLoaded', () => {
  if (!requireAuth()) return;
  initSidebar();

  const input   = document.getElementById('chat-input');
  const sendBtn = document.getElementById('send-btn');

  const micBtn  = document.getElementById('mic-btn');

  sendBtn.addEventListener('click', sendMessage);
  micBtn.addEventListener('click', toggleMic);

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  });
  input.addEventListener('input', () => {
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, 120) + 'px';
    sendBtn.disabled = !input.value.trim();
  });

  sendBtn.disabled = true;
  appendWelcome();

  // Roleplay & Movie UI Setup
  const rpToggleBtn = document.getElementById('rp-toggle-btn');
  const rpPanel = document.getElementById('rp-panel');
  const startRpBtn = document.getElementById('start-rp-btn');
  const exitRpBtn = document.getElementById('exit-rp-btn');

  const movieToggleBtn = document.getElementById('movie-toggle-btn');
  const moviePanel = document.getElementById('movie-panel');
  const startMovieBtn = document.getElementById('start-movie-btn');
  const exitMovieBtn = document.getElementById('exit-movie-btn');

  if (rpToggleBtn) {
    rpToggleBtn.addEventListener('click', () => {
      rpPanel.classList.toggle('hidden');
      if (!rpPanel.classList.contains('hidden') && moviePanel) moviePanel.classList.add('hidden');
    });
  }

  if (movieToggleBtn) {
    movieToggleBtn.addEventListener('click', () => {
      moviePanel.classList.toggle('hidden');
      if (!moviePanel.classList.contains('hidden') && rpPanel) rpPanel.classList.add('hidden');
    });
  }

  if (startRpBtn) {
    startRpBtn.addEventListener('click', () => {
      rpRole = document.getElementById('rp-role-sel').value;
      rpTone = document.getElementById('rp-tone-sel').value;
      rpScenario = document.getElementById('rp-scenario-input').value.trim() || 'A casual conversation.';
      
      isRoleplayActive = true;
      isMovieActive = false;
      rpPanel.classList.add('hidden');
      
      document.getElementById('rp-banner-role').textContent = rpRole;
      document.getElementById('rp-banner-scene').textContent = rpScenario;
      document.getElementById('rp-active-banner').classList.remove('hidden');
      if (document.getElementById('movie-active-banner')) document.getElementById('movie-active-banner').classList.add('hidden');
      
      // Start fresh chat
      document.getElementById('messages-wrap').innerHTML = '';
      currentConversationId = null; 
      appendMessage('ai', `🎭 Starting roleplay as a ${rpTone} ${rpRole}. Let's begin!`);
    });
  }

  if (startMovieBtn) {
    startMovieBtn.addEventListener('click', () => {
      movieScene = document.getElementById('movie-scene-sel').value;
      movieRole = document.getElementById('movie-role-sel').value;
      movieMode = document.getElementById('movie-mode-sel').value;
      
      isMovieActive = true;
      isRoleplayActive = false;
      moviePanel.classList.add('hidden');
      
      const selSceneText = document.getElementById('movie-scene-sel').options[document.getElementById('movie-scene-sel').selectedIndex].text;
      document.getElementById('movie-banner-scene').textContent = selSceneText;
      document.getElementById('movie-banner-role').textContent = movieRole;
      document.getElementById('movie-active-banner').classList.remove('hidden');
      if (document.getElementById('rp-active-banner')) document.getElementById('rp-active-banner').classList.add('hidden');
      
      document.getElementById('messages-wrap').innerHTML = '';
      currentConversationId = null; 
      appendMessage('ai', `🎬 Action! The scene begins (${movieMode} Mode). You are the ${movieRole}. Say your opening line!`);
    });
  }

  if (exitRpBtn) {
    exitRpBtn.addEventListener('click', () => {
      isRoleplayActive = false;
      document.getElementById('rp-active-banner').classList.add('hidden');
      document.getElementById('messages-wrap').innerHTML = '';
      currentConversationId = null;
      appendWelcome();
    });
  }

  if (exitMovieBtn) {
    exitMovieBtn.addEventListener('click', () => {
      isMovieActive = false;
      document.getElementById('movie-active-banner').classList.add('hidden');
      document.getElementById('messages-wrap').innerHTML = '';
      currentConversationId = null;
      appendWelcome();
    });
  }

  // Load voices for TTS
  if ('speechSynthesis' in window) {
    speechSynthesis.onvoiceschanged = () => speechSynthesis.getVoices();
  }
});

function appendWelcome() {
  appendMessage('ai', '👋 Hello! I\'m your AI language learning companion. Send me a message in English (or any language) and I\'ll help you practice and improve your communication skills!');
}

async function sendMessage() {
  // Stop speaking if user sends a new message
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  
  const input   = document.getElementById('chat-input');
  const sendBtn = document.getElementById('send-btn');
  const text    = input.value.trim();
  if (!text) return;

  input.value = '';
  input.style.height = 'auto';
  sendBtn.disabled = true;

  appendMessage('user', text);
  const typingId = showTyping();

  try {
    let modeOptions = null;
    if (isRoleplayActive) {
      modeOptions = { role: rpRole, scenario: rpScenario, tone: rpTone };
    } else if (isMovieActive) {
      modeOptions = { movieScene, movieRole, movieMode };
    }
    const data = await apiChat(text, currentConversationId, modeOptions);
    
    currentConversationId = data.conversationId || currentConversationId;
    removeTyping(typingId);
    // Remove "Processing..." text if voice chat was used
    document.getElementById('voice-status').textContent = '';
    
    appendMessage('ai', data.reply || data.message, data.emotion, data.feedback, data.metrics);
    speakText(data.reply || data.message);
  } catch (err) {
    removeTyping(typingId);
    appendMessage('ai', '⚠️ Sorry, I couldn\'t process that. Please make sure Ollama is running and try again.');
    showToast(err.message, 'error');
  }
}

function appendMessage(role, text, emotion, feedback = null, metrics = null) {
  const wrap  = document.getElementById('messages-wrap');
  const user  = getUser();
  const initials = ((user && user.name) || 'U')[0].toUpperCase();

  const row = document.createElement('div');
  row.className = `msg-row ${role}`;
  
  let feedbackHtml = '';
  if (role === 'ai' && feedback) {
    if (feedback.tone || feedback.correction || feedback.suggestion) {
      feedbackHtml = `
        <div class="feedback-card">
          <div class="feedback-header">💡 Feedback</div>
          ${feedback.tone && feedback.tone !== 'none' ? `<div class="feedback-item"><strong>Tone:</strong> ${escapeHtml(feedback.tone)}</div>` : ''}
          ${feedback.correction && feedback.correction !== 'none' ? `<div class="feedback-item"><strong>Improvement:</strong> ${escapeHtml(feedback.correction)}</div>` : ''}
          ${feedback.suggestion && feedback.suggestion !== 'none' ? `<div class="feedback-item"><strong>Suggestion:</strong> ${escapeHtml(feedback.suggestion)}</div>` : ''}
        </div>
      `;
    }
  }

  // Score card (only for AI messages with metrics)
  let scoreHtml = '';
  if (role === 'ai' && metrics && metrics.overallScore != null) {
    const scoreColor = (s) => s >= 80 ? 'good' : s >= 50 ? 'average' : 'poor';
    const scoreBar = (s) => `<div class="score-bar-wrap"><div class="score-bar ${scoreColor(s)}" style="width:${s}%"></div></div>`;
    scoreHtml = `
      <div class="score-card">
        <div class="score-header">⭐ Score: <span class="score-overall ${scoreColor(metrics.overallScore)}">${metrics.overallScore}</span></div>
        <div class="score-row">${scoreBar(metrics.grammarScore)}<span class="score-label">Grammar</span><span class="score-val ${scoreColor(metrics.grammarScore)}">${metrics.grammarScore}</span></div>
        <div class="score-row">${scoreBar(metrics.clarityScore)}<span class="score-label">Clarity</span><span class="score-val ${scoreColor(metrics.clarityScore)}">${metrics.clarityScore}</span></div>
        <div class="score-row">${scoreBar(metrics.toneScore)}<span class="score-label">Tone</span><span class="score-val ${scoreColor(metrics.toneScore)}">${metrics.toneScore}</span></div>
      </div>
    `;
  }

  row.innerHTML = `
    <div class="msg-avatar-sm ${role === 'ai' ? 'ai-av' : 'user-av'}">${role === 'ai' ? '🤖' : initials}</div>
    <div class="msg-bubble-container" style="display:flex; flex-direction:column; max-width:85%;">
      <div class="msg-bubble" style="max-width:100%;">
        <div class="bubble">${escapeHtml(text)}</div>
        ${emotion ? `<div class="emotion-tag">Emotion: ${emotion}</div>` : ''}
        <div class="bubble-time">${formatTime(new Date())}</div>
      </div>
      ${feedbackHtml}
      ${scoreHtml}
    </div>`;
  wrap.appendChild(row);
  wrap.scrollTop = wrap.scrollHeight;
}

function showTyping() {
  const wrap = document.getElementById('messages-wrap');
  const id = 'typing-' + Date.now();
  const row = document.createElement('div');
  row.className = 'msg-row ai typing-row';
  row.id = id;
  row.innerHTML = `
    <div class="msg-avatar-sm ai-av">🤖</div>
    <div class="msg-bubble">
      <div class="bubble">
        <span class="typing-dot"></span>
        <span class="typing-dot"></span>
        <span class="typing-dot"></span>
      </div>
    </div>`;
  wrap.appendChild(row);
  wrap.scrollTop = wrap.scrollHeight;
  return id;
}

function removeTyping(id) {
  const el = document.getElementById(id);
  if (el) el.remove();
}

/* ============================================
   Voice Chat Logic (Premium Upgrade)
   ============================================ */
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition = null;
let isListening = false;
let isSpeaking = false;
let isProcessing = false;
let silenceTimer = null;

if (SpeechRecognition) {
  recognition = new SpeechRecognition();
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.lang = 'en-US';

  recognition.onstart = () => {
    isListening = true;
    updateVoiceUI('listening', '🎙️ Listening...');
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    
    // Initial 5s silence timer
    resetSilenceTimer();
  };

  recognition.onresult = (event) => {
    let finalTranscript = '';
    let interimTranscript = '';

    for (let i = 0; i < event.results.length; ++i) {
      if (event.results[i].isFinal) {
        finalTranscript += event.results[i][0].transcript;
      } else {
        interimTranscript += event.results[i][0].transcript;
      }
    }

    const input = document.getElementById('chat-input');
    input.value = finalTranscript + interimTranscript;
    if (input.value.trim()) input.dispatchEvent(new Event('input')); // enables send btn

    // Reset silence timer on every new speech piece
    resetSilenceTimer();
  };

  recognition.onspeechend = () => {
    // With continuous=true, onspeechend shouldn't immediately stop, 
    // we rely on silenceTimer for smart auto-stop.
  };

  recognition.onend = () => {
    isListening = false;
    clearTimeout(silenceTimer);
    
    const input = document.getElementById('chat-input');
    // Auto send if there's text
    if (input.value.trim().length > 0) {
      updateVoiceUI('processing', '⏳ Processing...');
      sendMessage();
    } else {
      updateVoiceUI('idle', '');
    }
  };

  recognition.onerror = (event) => {
    const skipErrors = ['no-speech', 'aborted', 'audio-capture'];
    if (!skipErrors.includes(event.error)) {
      showToast(`Microphone error: ${event.error}`, 'error');
    }
    stopListening();
  };
}

function resetSilenceTimer() {
  clearTimeout(silenceTimer);
  silenceTimer = setTimeout(() => {
    if (isListening) {
      stopListening();
    }
  }, 5000); // 5 seconds of silence
}

function startListening() {
  if (!recognition) return showToast('Speech recognition is not supported in this browser.', 'error');
  if (isSpeaking) window.speechSynthesis.cancel();
  document.getElementById('chat-input').value = '';
  recognition.start();
}

function stopListening() {
  if (recognition && isListening) recognition.stop();
  clearTimeout(silenceTimer);
  if (!document.getElementById('chat-input').value.trim()) {
    updateVoiceUI('idle', '');
  }
}

function toggleMic() {
  if (isProcessing) return; // Prevent clicking while sending
  if (isListening) stopListening();
  else startListening();
}

function speakText(text) {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel(); // Guarantee clean start
  
  // Clean up markdown/emojis for speech
  const cleanText = text.replace(/[\u1F60-\u1F64|\u2702-\u27B0|\u1F68-\u1F6C|\u1F30-\u1F70]/g, '').replace(/[*#_]/g, '');
  const utterance = new SpeechSynthesisUtterance(cleanText);
  
  // Find a natural soft/female voice
  const voices = speechSynthesis.getVoices();
  const preferredVoice = voices.find(v => v.name.toLowerCase().includes('female') || v.name.toLowerCase().includes('woman')) ||
                         voices.find(v => v.lang.includes('en-IN') && v.name.toLowerCase().includes('neerja')) ||
                         voices.find(v => v.name.includes('Google') || v.name.includes('Natural')) ||
                         voices.find(v => v.lang.startsWith('en')) || 
                         voices[0];
                         
  if (preferredVoice) utterance.voice = preferredVoice;
  
  // Pitch and rate for soft, calm conversational feel
  utterance.rate = 0.9;
  utterance.pitch = 1.1;
  
  utterance.onstart = () => {
    isSpeaking = true;
    updateVoiceUI('speaking', '🔊 AI is speaking...');
  };
  
  utterance.onend = () => {
    isSpeaking = false;
    updateVoiceUI('idle', '');
  };

  // Slight delay for smooth transition
  setTimeout(() => window.speechSynthesis.speak(utterance), 100);
}

function updateVoiceUI(state, text) {
  const micBtn = document.getElementById('mic-btn');
  const statusLabel = document.getElementById('voice-status');
  
  if (!micBtn || !statusLabel) return;

  micBtn.className = 'mic-btn ' + state;
  isProcessing = (state === 'processing');
  
  if (text !== undefined) {
    statusLabel.style.animation = 'none';
    statusLabel.offsetHeight; 
    statusLabel.style.animation = 'fadeIn 0.3s ease forwards';
    statusLabel.textContent = text;
  }
}
