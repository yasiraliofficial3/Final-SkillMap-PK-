const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const Database = require('better-sqlite3');
const path = require('path');

const app = express();
const db = new Database(path.join(__dirname, 'skillmap.db'));
app.use(cors());
app.use(express.json());

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    salt TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS user_skills (
    user_id INTEGER NOT NULL,
    skill TEXT NOT NULL,
    PRIMARY KEY (user_id, skill),
    FOREIGN KEY (user_id) REFERENCES users(id)
  );
  CREATE TABLE IF NOT EXISTS roadmap_progress (
    user_id INTEGER NOT NULL,
    step_key TEXT NOT NULL,
    done INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (user_id, step_key),
    FOREIGN KEY (user_id) REFERENCES users(id)
  );
`);

function hashPassword(password, salt) {
  return crypto.createHash('sha256').update(salt + password).digest('hex');
}

app.get('/api/health', (req, res) => res.json({ ok: true }));

app.post('/api/register', (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name || !email || !password) return res.status(400).json({ error: 'Name, email and password are required.' });
  const salt = crypto.randomBytes(16).toString('hex');
  try {
    const info = db.prepare('INSERT INTO users (name, email, password_hash, salt) VALUES (?, ?, ?, ?)')
      .run(name, email.toLowerCase(), hashPassword(password, salt), salt);
    res.status(201).json({ id: info.lastInsertRowid, name, email: email.toLowerCase() });
  } catch (e) {
    res.status(409).json({ error: 'This email is already registered.' });
  }
});

app.post('/api/login', (req, res) => {
  const { email, password } = req.body || {};
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get((email || '').toLowerCase());
  if (!user || hashPassword(password || '', user.salt) !== user.password_hash) {
    return res.status(401).json({ error: 'Wrong email or password.' });
  }
  res.json({ id: user.id, name: user.name, email: user.email });
});

app.get('/api/users/:id/skills', (req, res) => {
  const rows = db.prepare('SELECT skill FROM user_skills WHERE user_id = ?').all(req.params.id);
  res.json(rows.map(r => r.skill));
});

app.put('/api/users/:id/skills', (req, res) => {
  const skills = Array.isArray(req.body.skills) ? req.body.skills : [];
  const save = db.transaction(() => {
    db.prepare('DELETE FROM user_skills WHERE user_id = ?').run(req.params.id);
    const ins = db.prepare('INSERT INTO user_skills (user_id, skill) VALUES (?, ?)');
    skills.forEach(s => ins.run(req.params.id, s));
  });
  save();
  res.json({ saved: skills.length });
});

app.get('/api/users/:id/roadmap', (req, res) => {
  const rows = db.prepare('SELECT step_key, done FROM roadmap_progress WHERE user_id = ?').all(req.params.id);
  res.json(rows.map(r => ({ step: r.step_key, done: !!r.done })));
});

app.put('/api/users/:id/roadmap/:step', (req, res) => {
  db.prepare(`INSERT INTO roadmap_progress (user_id, step_key, done) VALUES (?, ?, ?)
              ON CONFLICT(user_id, step_key) DO UPDATE SET done = excluded.done`)
    .run(req.params.id, req.params.step, req.body.done ? 1 : 0);
  res.json({ ok: true });
});

db.exec(`CREATE TABLE IF NOT EXISTS app_state (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  data TEXT NOT NULL
);`);

app.get('/api/state', (req, res) => {
  const row = db.prepare('SELECT data FROM app_state WHERE id = 1').get();
  res.json(row ? JSON.parse(row.data) : null);
});

app.put('/api/state', (req, res) => {
  db.prepare(`INSERT INTO app_state (id, data) VALUES (1, ?)
              ON CONFLICT(id) DO UPDATE SET data = excluded.data`)
    .run(JSON.stringify(req.body || {}));
  res.json({ ok: true });
});

db.exec(`CREATE TABLE IF NOT EXISTS user_state (
  user_id TEXT PRIMARY KEY,
  data TEXT NOT NULL
);`);

// Each user gets their own saved data. "guest" is used when nobody is logged in.
app.get('/api/users/:id/state', (req, res) => {
  const row = db.prepare('SELECT data FROM user_state WHERE user_id = ?').get(req.params.id);
  res.json(row ? JSON.parse(row.data) : null);
});

app.put('/api/users/:id/state', (req, res) => {
  db.prepare(`INSERT INTO user_state (user_id, data) VALUES (?, ?)
              ON CONFLICT(user_id) DO UPDATE SET data = excluded.data`)
    .run(req.params.id, JSON.stringify(req.body || {}));
  res.json({ ok: true });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`SkillMap backend running on http://localhost:${PORT}`));
