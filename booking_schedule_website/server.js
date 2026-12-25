const express = require('express');
const Database = require('better-sqlite3');
const path = require('path');
const app = express();
const db = new Database(process.env.DB_FILE || 'bookings.sqlite');
const PORT = process.env.PORT || 3000;
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || 'change-this-admin-token';

db.exec(`
CREATE TABLE IF NOT EXISTS bookings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT NOT NULL,
  time TEXT NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  notes TEXT DEFAULT '',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(date, time)
);
`);
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

function admin(req,res,next) {
  if (req.get('x-admin-token') !== ADMIN_TOKEN) return res.status(401).json({error:'Unauthorized'});
  next();
}
app.get('/api/booked', (req,res) => {
  const date = req.query.date;
  if (!date) return res.status(400).json({error:'date is required'});
  res.json(db.prepare('SELECT time FROM bookings WHERE date=? ORDER BY time').all(date));
});
app.post('/api/bookings', (req,res) => {
  const {date,time,name,email,notes=''} = req.body || {};
  if (![date,time,name,email].every(v => typeof v === 'string' && v.trim())) return res.status(400).json({error:'Please provide date, time, name, and email.'});
  if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(date) || !/^([01]\\d|2[0-3]):[0-5]\\d$/.test(time)) return res.status(400).json({error:'Invalid date or time.'});
  try {
    const result = db.prepare('INSERT INTO bookings(date,time,name,email,notes) VALUES(?,?,?,?,?)').run(date,time,name.trim(),email.trim(),String(notes).slice(0,1000));
    res.status(201).json({ok:true,id:result.lastInsertRowid});
  } catch (e) {
    if (String(e).includes('UNIQUE')) return res.status(409).json({error:'That time has just been booked. Please choose another.'});
    res.status(500).json({error:'Could not save booking.'});
  }
});
app.get('/api/admin/bookings', admin, (req,res) => {
  res.json(db.prepare('SELECT * FROM bookings ORDER BY date,time').all());
});
app.delete('/api/admin/bookings/:id', admin, (req,res) => {
  db.prepare('DELETE FROM bookings WHERE id=?').run(req.params.id);
  res.json({ok:true});
});
app.listen(PORT, () => console.log(`Booking site running on port ${PORT}`));
