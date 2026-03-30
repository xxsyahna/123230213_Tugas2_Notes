const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// Koneksi ke Database Lokal
const db = mysql.createConnection({
    host: '127.0.0.1',
    user: 'root', 
    password: '',
    database: 'notes_app'
});

db.connect(err => {
    if (err) throw err;
    console.log('Database MySQL Lokal Terhubung...');
});

// Endpoint 1: Lihat daftar catatan (GET)
app.get('/notes', (req, res) => {
    db.query('SELECT * FROM notes ORDER BY tanggal_dibuat DESC', (err, results) => {
        if (err) throw err;
        res.json(results);
    });
});

// Endpoint 2: Tambah catatan (POST)
app.post('/notes', (req, res) => {
    const { judul, isi } = req.body;
    db.query('INSERT INTO notes (judul, isi) VALUES (?, ?)', [judul, isi], (err, result) => {
        if (err) throw err;
        res.json({ message: 'Catatan berhasil ditambahkan', id: result.insertId });
    });
});

// Endpoint 3: Edit catatan (PUT)
app.put('/notes/:id', (req, res) => {
    const { judul, isi } = req.body;
    db.query('UPDATE notes SET judul = ?, isi = ? WHERE id = ?', [judul, isi, req.params.id], (err) => {
        if (err) throw err;
        res.json({ message: 'Catatan berhasil diedit' });
    });
});

// Endpoint 4: Hapus catatan (DELETE)
app.delete('/notes/:id', (req, res) => {
    db.query('DELETE FROM notes WHERE id = ?', [req.params.id], (err) => {
        if (err) throw err;
        res.json({ message: 'Catatan berhasil dihapus' });
    });
});

// Jalankan Server
const PORT = 3000;
app.listen(PORT, () => {
    console.log(`Server Express berjalan di http://localhost:${PORT}`);
});