/* ═══════════════════════════════════════════════════
   BENZ TRICK — app.js
   Frontend Logic: Splash → Channel Verify → Login → Main / Admin
═══════════════════════════════════════════════════ */

const API = '/api';

/* ─────────────────────────────────────────────────
   STATE
───────────────────────────────────────────────── */
let currentUser = null;

/* ─────────────────────────────────────────────────
   PAGE HELPERS
───────────────────────────────────────────────── */
function showPage(id) {
  document.querySelectorAll('.page').forEach(p => p.classList.add('hidden'));
  const el = document.getElementById(id);
  if (el) el.classList.remove('hidden');
}

function showToast(msg, type = '') {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = 'toast show ' + type;
  setTimeout(() => { t.className = 'toast hidden'; }, 2800);
}

/* ─────────────────────────────────────────────────
   SPLASH
───────────────────────────────────────────────── */
(function runSplash() {
  const fill   = document.getElementById('splashFill');
  const status = document.getElementById('splashStatus');
  const steps  = ['Initializing...', 'Loading assets...', 'Checking session...', 'Ready!'];
  let pct = 0;

  const iv = setInterval(() => {
    pct += Math.random() * 18 + 8;
    if (pct > 100) pct = 100;
    fill.style.width = pct + '%';
    status.textContent = steps[Math.min(Math.floor(pct / 25), 3)];
    if (pct >= 100) {
      clearInterval(iv);
      setTimeout(afterSplash, 400);
    }
  }, 220);
})();

async function afterSplash() {
  // Check stored session
  const token = localStorage.getItem('bt_token');
  if (token) {
    const ok = await verifyToken(token);
    if (ok) return; // verifyToken calls showPage internally
  }
  // Check channel join flag
  if (localStorage.getItem('bt_channel_joined') === '1') {
    showPage('login-page');
  } else {
    showPage('channel-page');
  }
}

/* ─────────────────────────────────────────────────
   TOKEN VERIFY
───────────────────────────────────────────────── */
async function verifyToken(token) {
  try {
    const res = await fetch(`${API}/me`, {
      headers: { Authorization: 'Bearer ' + token }
    });
    if (!res.ok) throw new Error();
    const data = await res.json();
    currentUser = data.user;
    enterApp();
    return true;
  } catch {
    localStorage.removeItem('bt_token');
    return false;
  }
}

/* ─────────────────────────────────────────────────
   CHANNEL VERIFY
───────────────────────────────────────────────── */
document.getElementById('verifyBtn').addEventListener('click', () => {
  // Mark as joined (in real app this could check Telegram API)
  localStorage.setItem('bt_channel_joined', '1');
  showToast('✅ Verifikasi berhasil!', 'success');
  setTimeout(() => showPage('login-page'), 800);
});

/* ─────────────────────────────────────────────────
   TABS
───────────────────────────────────────────────── */
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const tab = btn.dataset.tab;
    document.querySelectorAll('.auth-form').forEach(f => f.classList.add('hidden'));
    document.getElementById('form-' + tab).classList.remove('hidden');
  });
});

/* ─────────────────────────────────────────────────
   LOGIN
───────────────────────────────────────────────── */
document.getElementById('loginBtn').addEventListener('click', async () => {
  const username = document.getElementById('loginUser').value.trim();
  const password = document.getElementById('loginPass').value.trim();
  const errEl    = document.getElementById('loginError');

  errEl.classList.add('hidden');
  if (!username || !password) { errEl.textContent = 'Username & password wajib diisi!'; errEl.classList.remove('hidden'); return; }

  try {
    const res = await fetch(`${API}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Login gagal');
    localStorage.setItem('bt_token', data.token);
    currentUser = data.user;
    showToast('⚡ Welcome, ' + currentUser.username + '!', 'success');
    setTimeout(enterApp, 600);
  } catch (e) {
    errEl.textContent = '❌ ' + e.message;
    errEl.classList.remove('hidden');
  }
});

/* ─────────────────────────────────────────────────
   REGISTER
───────────────────────────────────────────────── */
document.getElementById('registerBtn').addEventListener('click', async () => {
  const username = document.getElementById('regUser').value.trim();
  const password = document.getElementById('regPass').value.trim();
  const pass2    = document.getElementById('regPass2').value.trim();
  const errEl    = document.getElementById('regError');

  errEl.classList.add('hidden');
  if (!username || !password) { errEl.textContent = 'Semua field wajib diisi!'; errEl.classList.remove('hidden'); return; }
  if (password !== pass2)     { errEl.textContent = 'Password tidak cocok!'; errEl.classList.remove('hidden'); return; }
  if (password.length < 6)   { errEl.textContent = 'Password minimal 6 karakter!'; errEl.classList.remove('hidden'); return; }

  try {
    const res = await fetch(`${API}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Gagal daftar');
    showToast('✅ Akun dibuat! Silakan login.', 'success');
    // Switch to login tab
    document.querySelector('[data-tab="login"]').click();
    document.getElementById('loginUser').value = username;
  } catch (e) {
    errEl.textContent = '❌ ' + e.message;
    errEl.classList.remove('hidden');
  }
});

/* ─────────────────────────────────────────────────
   ENTER APP
───────────────────────────────────────────────── */
function enterApp() {
  if (!currentUser) return;
  if (currentUser.role === 'admin') {
    loadAdminPanel();
    showPage('admin-page');
  } else {
    loadMainApp();
    showPage('main-page');
  }
}

/* ─────────────────────────────────────────────────
   LOGOUT
───────────────────────────────────────────────── */
function doLogout() {
  localStorage.removeItem('bt_token');
  currentUser = null;
  showToast('👋 Logout berhasil');
  setTimeout(() => showPage('login-page'), 600);
}
document.getElementById('logoutBtn').addEventListener('click', doLogout);
document.getElementById('adminLogoutBtn').addEventListener('click', doLogout);

/* ─────────────────────────────────────────────────
   MAIN APP — LOAD FEATURES
───────────────────────────────────────────────── */
async function loadMainApp() {
  document.getElementById('userBadge').textContent = '👤 ' + currentUser.username;
  const grid = document.getElementById('featuresGrid');
  grid.innerHTML = '<div class="feat-empty">⏳ Memuat fitur...</div>';

  try {
    const res = await fetch(`${API}/features`, {
      headers: { Authorization: 'Bearer ' + localStorage.getItem('bt_token') }
    });
    const features = await res.json();
    renderFeatures(features);
  } catch {
    grid.innerHTML = '<div class="feat-empty">❌ Gagal memuat fitur. Cek koneksi server.</div>';
  }
}

function renderFeatures(features) {
  const grid = document.getElementById('featuresGrid');
  if (!features.length) {
    grid.innerHTML = '<div class="feat-empty">📦 Belum ada fitur tersedia.</div>';
    return;
  }
  grid.innerHTML = features.map((f, i) => `
    <div class="feature-card" style="animation-delay:${i * 0.07}s">
      <span class="feat-icon">${f.icon || '⚡'}</span>
      <div class="feat-name">${f.name}</div>
      <div class="feat-desc">${f.description}</div>
      <span class="feat-status ${f.status}">${statusLabel(f.status)}</span>
    </div>
  `).join('');
}

function statusLabel(s) {
  return { active:'✅ Aktif', beta:'🔬 Beta', soon:'🔜 Soon', disabled:'❌ Nonaktif' }[s] || s;
}

/* ─────────────────────────────────────────────────
   ADMIN PANEL
───────────────────────────────────────────────── */
async function loadAdminPanel() {
  loadAdminFeatures();
  loadAdminUsers();
}

async function loadAdminFeatures() {
  const token = localStorage.getItem('bt_token');
  try {
    const res = await fetch(`${API}/features`, { headers: { Authorization: 'Bearer ' + token } });
    const features = await res.json();
    document.getElementById('statFeatures').textContent = features.length;
    const list = document.getElementById('adminFeatList');
    if (!features.length) { list.innerHTML = '<div style="color:var(--text-dim);font-size:13px;text-align:center;padding:16px">Belum ada fitur</div>'; return; }
    list.innerHTML = features.map(f => `
      <div class="feat-list-item" data-id="${f.id}">
        <span class="fli-icon">${f.icon || '⚡'}</span>
        <div class="fli-info">
          <div class="fli-name">${f.name}</div>
          <div class="fli-desc">${f.description}</div>
        </div>
        <span class="feat-status ${f.status}" style="font-size:9px">${statusLabel(f.status)}</span>
        <div class="fli-actions">
          <button class="btn-sm btn-edit" onclick="editFeature('${f.id}')">✏️</button>
          <button class="btn-sm btn-del"  onclick="deleteFeature('${f.id}')">🗑️</button>
        </div>
      </div>
    `).join('');
  } catch {
    document.getElementById('adminFeatList').innerHTML = '<div style="color:var(--danger);font-size:13px">Gagal memuat</div>';
  }
}

async function loadAdminUsers() {
  const token = localStorage.getItem('bt_token');
  try {
    const res = await fetch(`${API}/admin/users`, { headers: { Authorization: 'Bearer ' + token } });
    const users = await res.json();
    document.getElementById('statUsers').textContent = users.length;
    const list = document.getElementById('adminUserList');
    list.innerHTML = users.map(u => `
      <div class="user-list-item">
        <div class="uli-avatar">${u.username[0].toUpperCase()}</div>
        <div class="uli-info">
          <div class="uli-name">${u.username}</div>
          <div class="uli-role ${u.role === 'admin' ? 'badge-admin' : ''}">
            ${u.role === 'admin' ? '👑 Admin' : '👤 User'}
          </div>
        </div>
      </div>
    `).join('');
  } catch {
    document.getElementById('adminUserList').innerHTML = '<div style="color:var(--danger);font-size:13px">Gagal memuat</div>';
  }
}

/* SAVE FEATURE */
document.getElementById('saveFeatBtn').addEventListener('click', async () => {
  const id     = document.getElementById('featId').value.trim();
  const name   = document.getElementById('featName').value.trim();
  const desc   = document.getElementById('featDesc').value.trim();
  const icon   = document.getElementById('featIcon').value.trim();
  const status = document.getElementById('featStatus').value;
  const errEl  = document.getElementById('featError');
  const sucEl  = document.getElementById('featSuccess');

  errEl.classList.add('hidden');
  sucEl.classList.add('hidden');
  if (!id || !name) { errEl.textContent = '❌ ID dan nama fitur wajib diisi!'; errEl.classList.remove('hidden'); return; }

  try {
    const token = localStorage.getItem('bt_token');
    const res = await fetch(`${API}/admin/features`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify({ id, name, description: desc, icon, status })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message);
    sucEl.textContent = '✅ Fitur berhasil disimpan!';
    sucEl.classList.remove('hidden');
    // Reset form
    ['featId','featName','featDesc','featIcon'].forEach(f => document.getElementById(f).value = '');
    loadAdminFeatures();
    showToast('💾 Fitur disimpan!', 'success');
  } catch (e) {
    errEl.textContent = '❌ ' + (e.message || 'Gagal menyimpan');
    errEl.classList.remove('hidden');
  }
});

/* EDIT FEATURE */
window.editFeature = async function(id) {
  try {
    const token = localStorage.getItem('bt_token');
    const res   = await fetch(`${API}/features`, { headers: { Authorization: 'Bearer ' + token } });
    const features = await res.json();
    const f = features.find(x => x.id === id);
    if (!f) return;
    document.getElementById('featId').value     = f.id;
    document.getElementById('featName').value   = f.name;
    document.getElementById('featDesc').value   = f.description;
    document.getElementById('featIcon').value   = f.icon;
    document.getElementById('featStatus').value = f.status;
    document.getElementById('featId').scrollIntoView({ behavior:'smooth' });
    showToast('✏️ Data fitur dimuat untuk diedit');
  } catch { showToast('❌ Gagal memuat data', 'error'); }
};

/* DELETE FEATURE */
window.deleteFeature = async function(id) {
  if (!confirm(`Hapus fitur "${id}"?`)) return;
  try {
    const token = localStorage.getItem('bt_token');
    const res   = await fetch(`${API}/admin/features?id=${id}`, {
      method: 'DELETE',
      headers: { Authorization: 'Bearer ' + token }
    });
    if (!res.ok) throw new Error();
    showToast('🗑️ Fitur dihapus', 'success');
    loadAdminFeatures();
  } catch { showToast('❌ Gagal menghapus', 'error'); }
};

/* ─────────────────────────────────────────────────
   BOTTOM NAV
───────────────────────────────────────────────── */
document.querySelectorAll('.nav-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    showToast('🔧 ' + btn.querySelector('span:last-child').textContent + ' — segera hadir!');
  });
});
