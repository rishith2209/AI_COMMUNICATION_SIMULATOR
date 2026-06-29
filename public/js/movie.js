/* ============================================
   movie.js — Movie Mode page logic
   ============================================ */

let scenes = [];
let activeScene = null;
let activeConversationId = null;
let currentLineIndex = 0;

document.addEventListener('DOMContentLoaded', async () => {
  if (!requireAuth()) return;
  initSidebar();
  await loadScenes();

  document.getElementById('start-scene-btn').addEventListener('click', startScene);
  document.getElementById('evaluate-btn').addEventListener('click', evaluateLine);
  document.getElementById('next-line-btn').addEventListener('click', nextLine);
  document.getElementById('movie-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); evaluateLine(); }
  });
});

async function loadScenes() {
  try {
    const data = await apiGetScenes();
    scenes = data.scenes || data;
    renderSceneList(scenes);
  } catch (err) {
    showToast('Could not load scenes', 'error');
  }
}

function renderSceneList(scenes) {
  const list = document.getElementById('scenes-list');
  list.innerHTML = scenes.map((s, i) => `
    <div class="scene-item" data-id="${s._id || s.id || i}" onclick="selectScene('${s._id || s.id || i}')">
      <div class="scene-title">${escapeHtml(s.title || s.name)}</div>
      <div class="scene-desc">${escapeHtml(s.description || s.genre || '')}</div>
    </div>
  `).join('');
}

function selectScene(id) {
  document.querySelectorAll('.scene-item').forEach(el => el.classList.remove('active'));
  const item = document.querySelector(`.scene-item[data-id="${id}"]`);
  if (item) item.classList.add('active');

  activeScene = scenes.find(s => (s._id || s.id || scenes.indexOf(s)).toString() === id.toString()) || scenes[parseInt(id)];
  if (!activeScene) return;

  /* Show scene info */
  document.getElementById('scene-panel').classList.remove('hidden');
  document.getElementById('scene-title-display').textContent = activeScene.title || activeScene.name;
  document.getElementById('scene-genre').textContent = activeScene.genre || 'Drama';
  document.getElementById('scene-desc-display').textContent = activeScene.description || '';

  /* Roles dropdown */
  const roleSelect = document.getElementById('user-role');
  const characters = activeScene.characters || (activeScene.lines || []).map(l => l.character).filter((v,i,a) => a.indexOf(v) === i);
  roleSelect.innerHTML = characters.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');

  /* Script preview */
  const lines = activeScene.lines || [];
  document.getElementById('script-preview').innerHTML = lines.slice(0,6).map(l => `
    <div class="script-line">
      <span class="line-char">${escapeHtml(l.character)}</span>
      <span class="line-text">${escapeHtml(l.line || l.text)}</span>
    </div>
  `).join('');

  /* Hide practice area */
  document.getElementById('practice-area').classList.add('hidden');
  activeConversationId = null;
  currentLineIndex = 0;
}

async function startScene() {
  const userRole = document.getElementById('user-role').value;
  if (!activeScene || !userRole) return;

  const btn = document.getElementById('start-scene-btn');
  setLoading(btn, true);
  try {
    const sceneId = activeScene._id || activeScene.id;
    const data = await apiMovieStart(sceneId, userRole);
    activeConversationId = data.conversationId;
    currentLineIndex = data.lineIndex || 0;

    document.getElementById('practice-area').classList.remove('hidden');
    showNextLine(data);
    showToast(`Scene started! You are playing ${userRole} 🎬`, 'success');
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    setLoading(btn, false);
  }
}

function showNextLine(data) {
  const lines = activeScene.lines || [];
  const userRole = document.getElementById('user-role').value;

  /* Find next user line */
  while (currentLineIndex < lines.length && lines[currentLineIndex].character !== userRole) {
    document.getElementById('ai-line-display').textContent = `${lines[currentLineIndex].character}: "${lines[currentLineIndex].line || lines[currentLineIndex].text}"`;
    currentLineIndex++;
  }
  if (currentLineIndex < lines.length) {
    const line = lines[currentLineIndex];
    document.getElementById('expected-line-display').textContent = `"${line.line || line.text}"`;
    document.getElementById('your-line-label').textContent = `Your line as ${userRole}:`;
    document.getElementById('movie-input').value = '';
    document.getElementById('eval-result').style.display = 'none';
    document.getElementById('next-line-btn').classList.add('hidden');
  } else {
    document.getElementById('expected-line-display').textContent = 'Scene complete! Well done! 🎉';
    document.getElementById('evaluate-btn').disabled = true;
  }
}

async function evaluateLine() {
  const userLine = document.getElementById('movie-input').value.trim();
  if (!userLine) return;

  const btn = document.getElementById('evaluate-btn');
  const lines = activeScene.lines || [];
  const expectedLine = lines[currentLineIndex] ? (lines[currentLineIndex].line || lines[currentLineIndex].text) : '';

  setLoading(btn, true);
  try {
    const data = await apiMovieEvaluate({
      conversationId: activeConversationId,
      userLine,
      expectedLine,
      lineIndex: currentLineIndex,
    });
    showEvalResult(data);
    currentLineIndex++;
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    setLoading(btn, false);
  }
}

function showEvalResult(data) {
  const result = document.getElementById('eval-result');
  const score  = data.score || data.similarity || 0;
  const pct    = Math.round(score * 100);
  const feedback = data.feedback || data.evaluation || '';

  result.style.display = 'block';
  result.innerHTML = `
    <div class="eval-score">${pct}% match ${pct >= 80 ? '⭐' : pct >= 50 ? '👍' : '💪'}</div>
    <div class="eval-feedback">${escapeHtml(feedback)}</div>
    ${data.xpEarned ? `<div style="margin-top:8px;font-size:0.8rem;color:var(--accent-emerald);font-weight:600">+${data.xpEarned} XP earned!</div>` : ''}
  `;
  document.getElementById('next-line-btn').classList.remove('hidden');
}

function nextLine() {
  const lines = activeScene.lines || [];
  if (currentLineIndex < lines.length) {
    showNextLine({});
  } else {
    showToast('Scene complete! 🎬🎉', 'success');
  }
}
