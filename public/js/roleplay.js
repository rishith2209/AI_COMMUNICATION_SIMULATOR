/* ============================================
   roleplay.js — Roleplay page logic
   ============================================ */

let rpConversationId = null;
let rpActive = false;

document.addEventListener('DOMContentLoaded', () => {
  if (!requireAuth()) return;
  initSidebar();

  document.getElementById('start-btn').addEventListener('click', startRoleplay);
  document.getElementById('rp-send-btn').addEventListener('click', sendRoleplayMessage);
  document.getElementById('rp-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendRoleplayMessage(); }
  });
  document.getElementById('rp-input').addEventListener('input', function() {
    this.style.height = 'auto';
    this.style.height = Math.min(this.scrollHeight, 120) + 'px';
  });

  /* Quick scenario chips */
  document.querySelectorAll('.scenario-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      document.getElementById('scenario-input').value = chip.dataset.scenario;
    });
  });

  document.getElementById('new-scenario-btn').addEventListener('click', () => {
    rpConversationId = null;
    rpActive = false;
    document.getElementById('rp-messages').innerHTML = '';
    document.getElementById('scenario-box').classList.remove('hidden');
    document.getElementById('active-bar').classList.add('hidden');
    document.getElementById('rp-input-area').classList.add('hidden');
  });
});

async function startRoleplay() {
  const scenario = document.getElementById('scenario-input').value.trim();
  if (!scenario) { showToast('Please enter a scenario first', 'error'); return; }

  const btn = document.getElementById('start-btn');
  setLoading(btn, true);

  try {
    const data = await apiRoleplayStart(scenario);
    rpConversationId = data.conversationId;
    rpActive = true;

    document.getElementById('active-scenario-text').textContent = scenario;
    document.getElementById('scenario-box').classList.add('hidden');
    document.getElementById('active-bar').classList.remove('hidden');
    document.getElementById('rp-input-area').classList.remove('hidden');

    appendRpMessage('ai', data.reply || data.message);
    showToast('Roleplay started! Respond in character 🎭', 'success');
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    setLoading(btn, false);
  }
}

async function sendRoleplayMessage() {
  const input = document.getElementById('rp-input');
  const text  = input.value.trim();
  if (!text || !rpConversationId) return;

  input.value = '';
  input.style.height = 'auto';
  appendRpMessage('user', text);
  const typingId = showRpTyping();

  try {
    const data = await apiRoleplayReply(rpConversationId, text);
    removeRpTyping(typingId);
    appendRpMessage('ai', data.reply || data.message, data.emotion);
  } catch (err) {
    removeRpTyping(typingId);
    appendRpMessage('ai', '⚠️ Something went wrong. Please try again.');
    showToast(err.message, 'error');
  }
}

function appendRpMessage(role, text, emotion) {
  const wrap = document.getElementById('rp-messages');
  const user = getUser();
  const initials = ((user && user.name) || 'U')[0].toUpperCase();

  const row = document.createElement('div');
  row.className = `msg-row ${role}`;
  row.innerHTML = `
    <div class="msg-avatar-sm ${role === 'ai' ? 'ai-av' : 'user-av'}">${role === 'ai' ? '🎭' : initials}</div>
    <div class="msg-bubble">
      <div class="bubble">${escapeHtml(text)}</div>
      ${emotion ? `<div class="emotion-tag">Emotion detected: ${emotion}</div>` : ''}
      <div class="bubble-time">${formatTime(new Date())}</div>
    </div>`;
  wrap.appendChild(row);
  wrap.scrollTop = wrap.scrollHeight;
}

function showRpTyping() {
  const wrap = document.getElementById('rp-messages');
  const id = 'rp-typing-' + Date.now();
  const row = document.createElement('div');
  row.id = id;
  row.className = 'msg-row ai typing-row';
  row.innerHTML = `
    <div class="msg-avatar-sm ai-av">🎭</div>
    <div class="msg-bubble">
      <div class="bubble">
        <span class="typing-dot"></span><span class="typing-dot"></span><span class="typing-dot"></span>
      </div>
    </div>`;
  wrap.appendChild(row);
  wrap.scrollTop = wrap.scrollHeight;
  return id;
}

function removeRpTyping(id) {
  const el = document.getElementById(id);
  if (el) el.remove();
}
