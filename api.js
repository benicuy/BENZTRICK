/* ═══════════════════════════════════════════════════
   BENZ TRICK — api.js
   Single Serverless Function (Vercel)
   Semua endpoint dalam 1 file
═══════════════════════════════════════════════════ */

const jwt    = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const SECRET = process.env.JWT_SECRET || 'benztrick_secret_2025';

/* ─── IN-MEMORY DATABASE ─────────────────────────── */
// Catatan: data reset setiap cold start di Vercel.
// Untuk data permanen, sambungkan Vercel KV / PlanetScale.

const DB = {
  users: [],
  features: [
    { id:'fps_booster',  name:'FPS Booster',       description:'Tingkatkan frame rate game secara otomatis', icon:'🎮', status:'active' },
    { id:'cpu_opt',      name:'CPU Optimizer',      description:'Optimasi performa CPU untuk gaming',          icon:'💻', status:'active' },
    { id:'gpu_boost',    name:'GPU Boost',           description:'Maksimalkan performa GPU',                    icon:'🔥', status:'beta'   },
    { id:'cache_clean',  name:'Cache Cleaner',       description:'Bersihkan cache untuk performa optimal',      icon:'🗑️', status:'active' },
    { id:'crosshair',    name:'Custom Crosshair',    description:'Overlay crosshair custom untuk FPS game',     icon:'🎯', status:'active' },
    { id:'net_boost',    name:'Network Booster',     description:'Kurangi lag dan ping tinggi',                 icon:'📡', status:'beta'   },
    { id:'temp_mon',     name:'Temp Monitor',        description:'Monitor suhu CPU & GPU real-time',            icon:'🌡️', status:'active' },
    { id:'gfx_tweak',   name:'GFX Tweaker',         description:'Ubah setting grafis game secara mendalam',    icon:'⚙️', status:'soon'   },
  ],
  seeded: false
};

function seedAdmin() {
  if (DB.seeded) return;
  DB.seeded = true;
  if (!DB.users.find(u => u.username === 'admin')) {
    DB.users.push({
      id: 'admin',
      username: 'admin',
      password: bcrypt.hashSync('admin123', 10),
      role: 'admin',
      createdAt: new Date().toISOString()
    });
  }
}

/* ─── HELPERS ────────────────────────────────────── */
function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
}

function getUser(req) {
  const h = (req.headers.authorization || '').replace('Bearer ', '');
  if (!h) return null;
  try { return jwt.verify(h, SECRET); } catch { return null; }
}

function json(res, code, data) {
  res.status(code).json(data);
}

/* ─── MAIN HANDLER ───────────────────────────────── */
module.exports = async (req, res) => {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(200).end();

  seedAdmin();

  // Ambil path setelah /api/
  const url    = req.url.replace(/^\/api\/?/, '').replace(/\?.*$/, '');
  const method = req.method;
  const body   = req.body || {};
  const query  = req.query || {};

  /* ══ POST /api/register ══════════════════════════ */
  if (url === 'register' && method === 'POST') {
    const { username, password } = body;
    if (!username || !password)  return json(res, 400, { message: 'Username & password wajib diisi' });
    if (username.length < 3)     return json(res, 400, { message: 'Username minimal 3 karakter' });
    if (password.length < 6)     return json(res, 400, { message: 'Password minimal 6 karakter' });
    if (DB.users.find(u => u.username === username)) return json(res, 409, { message: 'Username sudah digunakan' });

    const user = { id: Date.now().toString(), username, password: bcrypt.hashSync(password, 10), role: 'user', createdAt: new Date().toISOString() };
    DB.users.push(user);
    return json(res, 201, { message: 'Akun berhasil dibuat', username });
  }

  /* ══ POST /api/login ═════════════════════════════ */
  if (url === 'login' && method === 'POST') {
    const { username, password } = body;
    if (!username || !password) return json(res, 400, { message: 'Username & password wajib diisi' });
    const user = DB.users.find(u => u.username === username);
    if (!user)                              return json(res, 401, { message: 'Username tidak ditemukan' });
    if (!bcrypt.compareSync(password, user.password)) return json(res, 401, { message: 'Password salah' });
    const token = jwt.sign({ id: user.id, username: user.username, role: user.role }, SECRET, { expiresIn: '7d' });
    return json(res, 200, { token, user: { id: user.id, username: user.username, role: user.role } });
  }

  /* ══ GET /api/me ═════════════════════════════════ */
  if (url === 'me' && method === 'GET') {
    const decoded = getUser(req);
    if (!decoded) return json(res, 401, { message: 'Token tidak valid' });
    const user = DB.users.find(u => u.id === decoded.id);
    if (!user)   return json(res, 404, { message: 'User tidak ditemukan' });
    return json(res, 200, { user: { id: user.id, username: user.username, role: user.role } });
  }

  /* ══ GET /api/features ═══════════════════════════ */
  if (url === 'features' && method === 'GET') {
    const decoded = getUser(req);
    if (!decoded) return json(res, 401, { message: 'Token tidak valid' });
    const features = decoded.role === 'admin'
      ? DB.features
      : DB.features.filter(f => f.status !== 'disabled');
    return json(res, 200, features);
  }

  /* ══ POST /api/admin/features ════════════════════ */
  if (url === 'admin/features' && method === 'POST') {
    const decoded = getUser(req);
    if (!decoded)                   return json(res, 401, { message: 'Token tidak valid' });
    if (decoded.role !== 'admin')   return json(res, 403, { message: 'Admin only' });
    const { id, name, description, icon, status } = body;
    if (!id || !name)               return json(res, 400, { message: 'ID & nama wajib diisi' });

    const idx  = DB.features.findIndex(f => f.id === id);
    const feat = { id, name, description: description || '', icon: icon || '⚡', status: status || 'active', updatedAt: new Date().toISOString() };
    if (idx >= 0) {
      DB.features[idx] = feat;
      return json(res, 200, { message: 'Fitur diupdate', feature: feat });
    }
    DB.features.push({ ...feat, createdAt: feat.updatedAt });
    return json(res, 201, { message: 'Fitur ditambahkan', feature: feat });
  }

  /* ══ DELETE /api/admin/features?id=xxx ══════════ */
  if (url === 'admin/features' && method === 'DELETE') {
    const decoded = getUser(req);
    if (!decoded)                 return json(res, 401, { message: 'Token tidak valid' });
    if (decoded.role !== 'admin') return json(res, 403, { message: 'Admin only' });
    const { id } = query;
    if (!id)                      return json(res, 400, { message: 'ID wajib diisi' });
    const idx = DB.features.findIndex(f => f.id === id);
    if (idx < 0)                  return json(res, 404, { message: 'Fitur tidak ditemukan' });
    DB.features.splice(idx, 1);
    return json(res, 200, { message: 'Fitur dihapus' });
  }

  /* ══ GET /api/admin/users ════════════════════════ */
  if (url === 'admin/users' && method === 'GET') {
    const decoded = getUser(req);
    if (!decoded)                 return json(res, 401, { message: 'Token tidak valid' });
    if (decoded.role !== 'admin') return json(res, 403, { message: 'Admin only' });
    const users = DB.users.map(u => ({ id: u.id, username: u.username, role: u.role, createdAt: u.createdAt }));
    return json(res, 200, users);
  }

  /* ══ DELETE /api/admin/users?id=xxx ═════════════ */
  if (url === 'admin/users' && method === 'DELETE') {
    const decoded = getUser(req);
    if (!decoded)                 return json(res, 401, { message: 'Token tidak valid' });
    if (decoded.role !== 'admin') return json(res, 403, { message: 'Admin only' });
    const { id } = query;
    if (!id)                      return json(res, 400, { message: 'ID wajib diisi' });
    if (id === 'admin')           return json(res, 403, { message: 'Admin tidak bisa dihapus' });
    const idx = DB.users.findIndex(u => u.id === id);
    if (idx < 0)                  return json(res, 404, { message: 'User tidak ditemukan' });
    DB.users.splice(idx, 1);
    return json(res, 200, { message: 'User dihapus' });
  }

  /* ══ 404 ═════════════════════════════════════════ */
  return json(res, 404, { message: 'Endpoint tidak ditemukan' });
};
