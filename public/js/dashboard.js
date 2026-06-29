/* ============================================
   dashboard.js — Dashboard page logic
   ============================================ */

const RANKS = [
  { name: '🌱 Seeds',         xp: 0   },
  { name: '🌿 Sprout',        xp: 50  },
  { name: '🌳 Thinker',       xp: 150 },
  { name: '🗣️ Communicator',  xp: 300 },
  { name: '⚡ Orator',        xp: 600 },
  { name: '🏆 Master Linguist', xp: 1000 },
];

function getRankInfo(xp) {
  let current = RANKS[0], next = RANKS[1];
  for (let i = 0; i < RANKS.length; i++) {
    if (xp >= RANKS[i].xp) { current = RANKS[i]; next = RANKS[i+1] || null; }
  }
  const pct = next
    ? Math.min(100, Math.round(((xp - current.xp) / (next.xp - current.xp)) * 100))
    : 100;
  return { current, next, pct };
}

document.addEventListener('DOMContentLoaded', async () => {
  if (!requireAuth()) return;
  initSidebar();

  try {
    const [profileData, convsData, scoresData] = await Promise.all([
      apiGetProfile(),
      apiGetConversations(),
      apiGetScores().catch(() => null),
    ]);

    const profile = profileData.user || profileData;
    const xp  = profile.xp || 0;
    const rank = getRankInfo(xp);

    /* Update sidebar */
    const user = getUser();
    if (user) {
      const updated = { ...user, rank: rank.current.name };
      localStorage.setItem('user', JSON.stringify(updated));
    }

    /* Stats */
    document.getElementById('stat-xp').textContent = xp;
    document.getElementById('stat-rank').textContent = rank.current.name;
    document.getElementById('stat-convs').textContent = profile.totalConversations || 0;
    document.getElementById('stat-streak').textContent = (profile.streak || 0) + ' 🔥';

    /* XP Bar */
    document.getElementById('xp-rank-name').textContent  = rank.current.name;
    document.getElementById('xp-next-rank').textContent  = rank.next ? `Next: ${rank.next.name}` : 'Max Rank!';
    document.getElementById('xp-current').textContent    = xp + ' XP';
    document.getElementById('xp-bar-fill').style.width   = rank.pct + '%';
    document.getElementById('xp-next-amt').textContent   = rank.next ? `/ ${rank.next.xp} XP` : '';

    /* Conversations */
    const convs = (convsData.conversations || []).slice(0, 5);
    renderConversations(convs);

    /* Progress / Scores */
    renderProgress(scoresData);

    /* Greeting */
    const hours = new Date().getHours();
    const greeting = hours < 12 ? 'Good morning' : hours < 18 ? 'Good afternoon' : 'Good evening';
    document.getElementById('greeting').textContent = `${greeting}, ${profile.name || 'Learner'}! 👋`;

  } catch (err) {
    console.error(err);
    showToast('Could not load profile data', 'error');
  }
});

function renderConversations(convs) {
  const list = document.getElementById('conv-list');
  if (!convs.length) {
    list.innerHTML = `<div class="empty-state"><div class="empty-icon">💬</div><p>No conversations yet. Start chatting!</p></div>`;
    return;
  }
  const typeMap = { chat: '💬', roleplay: '🎭', movie: '🎬' };
  list.innerHTML = convs.map((c, i) => `
    <div class="conv-item animate-fade" style="animation-delay:${i*0.05}s">
      <div class="conv-avatar ${c.type || 'chat'}">${typeMap[c.type] || '💬'}</div>
      <div class="conv-info">
        <div class="conv-title">${escapeHtml(c.title || c.scenario || 'Conversation')}</div>
        <div class="conv-sub">${c.messageCount || 0} messages · ${c.type || 'chat'}</div>
      </div>
      <div class="conv-meta">
        <div class="conv-time">${timeAgo(c.updatedAt || c.createdAt)}</div>
        ${c.xpEarned ? `<div class="conv-xp">+${c.xpEarned} XP</div>` : ''}
      </div>
    </div>
  `).join('');
}

function renderProgress(data) {
  const insightEl = document.getElementById('insight-text');
  if (!data || !data.scores || !data.scores.length) {
    if (insightEl) insightEl.textContent = 'Send some messages to start tracking your progress!';
    return;
  }
  if (insightEl) insightEl.textContent = data.insight || 'Keep practising!';

  const colorCls = (v) => v == null ? '' : v >= 80 ? 'score-good' : v >= 50 ? 'score-avg' : 'score-poor';
  const setCard = (id, val) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = val == null ? '-' : val;
    el.className = 'score-stat-value ' + colorCls(val);
  };
  const av = data.averages || {};
  setCard('avg-overall', av.overallScore);
  setCard('avg-grammar', av.grammarScore);
  setCard('avg-clarity', av.clarityScore);
  setCard('avg-tone',    av.toneScore);

  const scores = data.scores.map(s => s.overallScore);
  const svg = document.getElementById('score-chart');
  if (!svg || scores.length < 2) return;

  const W = 600, H = 120, PAD = 14;
  const minV = Math.max(0, Math.min(...scores) - 8);
  const maxV = Math.min(100, Math.max(...scores) + 8);
  const span = maxV - minV || 1;
  const toX = (i) => PAD + (i / (scores.length - 1)) * (W - PAD * 2);
  const toY = (v) => H - PAD - ((v - minV) / span) * (H - PAD * 2);

  const linePts = scores.map((s, i) => toX(i).toFixed(1) + ',' + toY(s).toFixed(1)).join(' ');
  const closePts = toX(scores.length-1).toFixed(1) + ',' + (H-PAD).toFixed(1) + ' ' + toX(0).toFixed(1) + ',' + (H-PAD).toFixed(1);
  const areaPts = linePts + ' ' + closePts;

  const dots = scores.map((s, i) =>
    '<circle cx="' + toX(i).toFixed(1) + '" cy="' + toY(s).toFixed(1) + '" r="3.5" fill="#3b82f6" stroke="#0f172a" stroke-width="1.5"/>'
  ).join('');

  svg.innerHTML =
    '<defs><linearGradient id="cg" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0%" stop-color="#3b82f6" stop-opacity="0.28"/>' +
    '<stop offset="100%" stop-color="#3b82f6" stop-opacity="0"/>' +
    '</linearGradient></defs>' +
    '<polyline points="' + areaPts + '" fill="url(#cg)" stroke="none"/>' +
    '<polyline points="' + linePts + '" fill="none" stroke="#3b82f6" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>' +
    dots +
    '<text x="' + PAD + '" y="' + (toY(maxV)-3).toFixed(0) + '" font-size="9" fill="#64748b">' + maxV + '</text>' +
    '<text x="' + PAD + '" y="' + (toY(minV)+11).toFixed(0) + '" font-size="9" fill="#64748b">' + minV + '</text>';
}
