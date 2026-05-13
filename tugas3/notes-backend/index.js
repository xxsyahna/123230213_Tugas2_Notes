const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const db = mysql.createConnection({
    host: '34.172.113.167',
    user: 'admin',
    password: 'mypassword',
    database: 'notes_123230213' 
});

db.connect(err => {
    if (err) { console.error('❌ DB Error:', err); return; }
    console.log('✅ Database terhubung!');
});

const query = (sql, params) => new Promise((resolve, reject) => {
    db.query(sql, params, (err, results) => {
        if (err) reject(err);
        else resolve(results);
    });
});

// ── USERS ──────────────────────────────────────

// GET semua user
app.get('/users', async (req, res) => {
    try {
        const users = await query('SELECT id, nama, email, created_at FROM users');
        res.json(users);
    } catch (e) { res.status(500).json({ error: e.message }); }
});

// POST register
app.post('/users/register', async (req, res) => {
    const { nama, email, password } = req.body;
    if (!nama || !email || !password)
        return res.status(400).json({ message: 'Semua field wajib diisi' });
    try {
        const existing = await query('SELECT id FROM users WHERE email = ?', [email]);
        if (existing.length > 0)
            return res.status(409).json({ message: 'Email sudah terdaftar' });
        const result = await query(
            'INSERT INTO users (nama, email, password) VALUES (?, ?, ?)',
            [nama, email, password]
        );
        res.status(201).json({ message: 'Registrasi berhasil', id: result.insertId });
    } catch (e) { res.status(500).json({ error: e.message }); }
});

// POST login
app.post('/users/login', async (req, res) => {
    const { email, password } = req.body;
    try {
        const users = await query(
            'SELECT id, nama, email FROM users WHERE email = ? AND password = ?',
            [email, password]
        );
        if (users.length === 0)
            return res.status(401).json({ message: 'Email atau password salah' });
        res.json({ message: 'Login berhasil', user: users[0] });
    } catch (e) { res.status(500).json({ error: e.message }); }
});

// ── NOTES ──────────────────────────────────────

// GET semua notes milik user
app.get('/users/:user_id/notes', async (req, res) => {
    try {
        const notes = await query(
            'SELECT * FROM notes WHERE user_id = ? ORDER BY is_pinned DESC, tanggal_dibuat DESC',
            [req.params.user_id]
        );
        res.json(notes);
    } catch (e) { res.status(500).json({ error: e.message }); }
});

// GET notes by kategori
app.get('/users/:user_id/notes/kategori/:kategori', async (req, res) => {
    try {
        const notes = await query(
            'SELECT * FROM notes WHERE user_id = ? AND kategori = ? ORDER BY is_pinned DESC, tanggal_dibuat DESC',
            [req.params.user_id, req.params.kategori]
        );
        res.json(notes);
    } catch (e) { res.status(500).json({ error: e.message }); }
});

// POST tambah note
app.post('/users/:user_id/notes', async (req, res) => {
    const { judul, isi, kategori = 'Umum' } = req.body;
    if (!judul) return res.status(400).json({ message: 'Judul wajib diisi' });
    try {
        const result = await query(
            'INSERT INTO notes (user_id, judul, isi, kategori) VALUES (?, ?, ?, ?)',
            [req.params.user_id, judul, isi, kategori]
        );
        res.status(201).json({ message: 'Catatan ditambahkan', id: result.insertId });
    } catch (e) { res.status(500).json({ error: e.message }); }
});

// PUT edit note
app.put('/notes/:id', async (req, res) => {
    const { judul, isi, kategori } = req.body;
    try {
        const old = await query('SELECT * FROM notes WHERE id = ?', [req.params.id]);
        if (old.length === 0) return res.status(404).json({ message: 'Note tidak ditemukan' });
        await query(
            'UPDATE notes SET judul = ?, isi = ?, kategori = ? WHERE id = ?',
            [judul, isi, kategori, req.params.id]
        );
        res.json({ message: 'Catatan diupdate' });
    } catch (e) { res.status(500).json({ error: e.message }); }
});

// PATCH pin/unpin
app.patch('/notes/:id/pin', async (req, res) => {
    try {
        await query('UPDATE notes SET is_pinned = NOT is_pinned WHERE id = ?', [req.params.id]);
        res.json({ message: 'Status pin diubah' });
    } catch (e) { res.status(500).json({ error: e.message }); }
});

// DELETE hapus note
app.delete('/notes/:id', async (req, res) => {
    try {
        await query('DELETE FROM notes WHERE id = ?', [req.params.id]);
        res.json({ message: 'Catatan dihapus' });
    } catch (e) { res.status(500).json({ error: e.message }); }
});

// ── FAVORITES ──────────────────────────────────

// GET semua favorit milik user
app.get('/users/:user_id/favorites', async (req, res) => {
    try {
        const favs = await query(
            `SELECT n.*, f.ditambah_pada as favorit_sejak
             FROM favorites f
             JOIN notes n ON f.note_id = n.id
             WHERE f.user_id = ?
             ORDER BY f.ditambah_pada DESC`,
            [req.params.user_id]
        );
        res.json(favs);
    } catch (e) { res.status(500).json({ error: e.message }); }
});

// POST tambah favorit
app.post('/users/:user_id/favorites/:note_id', async (req, res) => {
    try {
        await query(
            'INSERT IGNORE INTO favorites (user_id, note_id) VALUES (?, ?)',
            [req.params.user_id, req.params.note_id]
        );
        await query('UPDATE notes SET is_favorit = 1 WHERE id = ?', [req.params.note_id]);
        res.status(201).json({ message: 'Ditambahkan ke favorit' });
    } catch (e) { res.status(500).json({ error: e.message }); }
});

// DELETE hapus favorit
app.delete('/users/:user_id/favorites/:note_id', async (req, res) => {
    try {
        await query(
            'DELETE FROM favorites WHERE user_id = ? AND note_id = ?',
            [req.params.user_id, req.params.note_id]
        );
        await query('UPDATE notes SET is_favorit = 0 WHERE id = ?', [req.params.note_id]);
        res.json({ message: 'Dihapus dari favorit' });
    } catch (e) { res.status(500).json({ error: e.message }); }
});

// ── STATS ──────────────────────────────────────

app.get('/users/:user_id/stats', async (req, res) => {
    try {
        const uid = req.params.user_id;
        const [total] = await query('SELECT COUNT(*) as total FROM notes WHERE user_id = ?', [uid]);
        const [pinned] = await query('SELECT COUNT(*) as total FROM notes WHERE user_id = ? AND is_pinned = 1', [uid]);
        const [favorit] = await query('SELECT COUNT(*) as total FROM favorites WHERE user_id = ?', [uid]);
        const byKat = await query(
            'SELECT kategori, COUNT(*) as jumlah FROM notes WHERE user_id = ? GROUP BY kategori',
            [uid]
        );
        res.json({
            total_notes: total.total,
            total_pinned: pinned.total,
            total_favorit: favorit.total,
            per_kategori: byKat
        });
    } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/', (req, res) => res.json({ status: '✅ Notes API Running!' }));

const PORT = process.env.PORT || 8080;
app.listen(PORT, () => console.log(`🚀 Server di port ${PORT}`));