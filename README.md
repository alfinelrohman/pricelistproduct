PrintOS - Sistem Manajemen & Kalkulator Digital Printing
PrintOS adalah aplikasi web modern yang dirancang khusus untuk bisnis percetakan digital. Aplikasi ini memudahkan pengelolaan daftar harga (pricelist), perhitungan biaya cetak secara otomatis, serta menampilkan katalog produk yang interaktif kepada pelanggan.

🚀 Fitur Utama

1. Halaman Publik (Katalog Pelanggan)
    •	Daftar Harga Real-time: Menampilkan harga cetak A3, Indoor, Outdoor, Merchandise, dll.
    •  	Pencarian Cepat: Pelanggan dapat mencari produk berdasarkan nama.Filter Kategori: Navigasi mudah antar kategori (A3, Banner, Kalender, dll).
    •	Sticky Navigation: Menu kategori tetap terlihat saat digulir (responsive di HP).
    •	Tombol WhatsApp: Pelanggan dapat langsung menghubungi admin via WA.
    •	Info Toko Dinamis: Menampilkan Logo, Nama, Alamat, dan No. HP sesuai pengaturan admin.
    •	Preview Gambar: Klik thumbnail produk untuk melihat gambar dalam ukuran besar (Lightbox).

2. Panel Admin (Manajemen Toko)
    •	Dashboard Ringkas: Statistik jumlah produk per kategori dengan visualisasi warna-warni.
    •	Master Data Produk (CRUD):
    •	Tambah/Hapus Produk.
    •	Upload Gambar Produk.
    •	Input Harga Bertingkat: Harga Umum (Retail) & Harga Reseller.
    •	Import Excel Otomatis:
    •	Mode Standar: Import Nama | Harga Retail | Harga Reseller.
    •	Mode Matrix (Kalender): Import tabel harga bertingkat berdasarkan jumlah (Qty 50, 100, dst).
    •	Kalkulator Cetak Pintar:
    •	Hitung otomatis berdasarkan Satuan (Lembar/Meter/Pcs).
    •	Mode Harga Ganda: Switch antara Harga Umum atau Reseller.
    •	Input Biaya Finishing (Mata ayam, lipat, dll).
    •	Tombol "Kirim WA" dengan rincian pesanan otomatis.
    •	Pengaturan Toko: Ubah Logo, Nama Usaha, Alamat, dan No. WA tanpa coding.

3. Keamanan & Teknis
    •	Autentikasi Admin: Login sederhana untuk mengakses panel admin
    •	Database MySQL: Penyimpanan data yang persisten dan cepat.
    •	Upload Gambar: Dukungan upload file gambar lokal untuk produk dan logo.
    •	Responsive Design: Tampilan optimal di Desktop, Tablet, dan Mobile.

🛠️ Teknologi yang Digunakan (Tech Stack)
    •	Frontend (Client)
    •	React + Vite: Framework UI modern yang super cepat.
    •	Tailwind CSS: Styling responsif dan estetis.
    •	Lucide React: Ikon vektor yang ringan dan tajam.
    •	Axios: Komunikasi data ke Backend API.
    •	Backend (Server)
    •	Node.js + Express: Server API yang ringan dan fleksibel.
    •	MySQL (via mysql2): Database relasional untuk data produk dan user.
    •	Multer: Middleware untuk menangani upload file gambar.
    •	Dotenv: Manajemen konfigurasi server yang aman.
    
📦 Panduan Instalasi (Lokal)

Ikuti langkah ini untuk menjalankan aplikasi di komputer Anda (misal: Mac M1/Windows).
1. Persiapan Database
    Pastikan MySQL (XAMPP/MAMP) sudah berjalan.
    Buat database baru bernama print_os.
    Import file print_os_v3.sql (tersedia di folder root) ke phpMyAdmin.
2. Setup Backend (Server)
    cd server
    npm install
    # Pastikan file .env sudah disesuaikan dengan kredensial DB Anda
    node server.js
    Server akan berjalan di http://localhost:3000

3. Setup Frontend (Client)
    Buka terminal baru:
    cd client
    npm install
    npm run de
    Aplikasi akan terbuka di http://localhost:5173

📂 Struktur Project

    print-os/
    ├── client/                 # Frontend React
    │   ├── src/
    │   │   ├── App.jsx         # Logika Utama Aplikasi
    │   │   └── ...
    │   ├── public/
    │   └── package.json
    ├── server/                 # Backend Node.js
    │   ├── uploads/            # Folder penyimpanan gambar
    │   ├── server.js           # Entry point server API
    │   ├── .env                # Konfigurasi Database & Port
    │   └── package.json
    └── print_os_v3.sql         # Script Database

📝 Catatan Penting
Mac M1 User: Gunakan port selain 5000 (misal 3000 atau 5001) untuk server, karena port 5000 sering digunakan oleh AirPlay Receiver.
Deploy: Untuk online, pastikan Anda mengubah API_URL di Frontend sesuai domain hosting Anda.


seting dicyberpanel
rules
# Force HTTPS
RewriteEngine On
RewriteCond %{HTTPS} !=on
RewriteRule ^ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]

# Proxy ke Node.js (Port 3002)
RewriteRule ^(.*)$ [http://127.0.0.1:3002/$1](http://127.0.0.1:3002/$1) [P,L,E=Proxy-Host:%{HTTP_HOST}]


vhost
extprocessor printos_node {
  type                    proxy
  address                 127.0.0.1:3002
  maxConns                100
  pcKeepAliveTimeout      60
  initTimeout             60
  retryTimeout            0
  respBuffer              0
}

context / {
  type                    proxy
  handler                 printos_node
  addDefaultCharset       off
}

==require('dotenv').config();
const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
const port = process.env.PORT || 3002; // Default ke 3002 sesuai request

// =======================
// MIDDLEWARE
// =======================
// Penting untuk CyberPanel/Nginx/OpenLiteSpeed Reverse Proxy
app.enable('trust proxy'); 

app.use(cors()); // Izinkan akses dari domain mana saja (bisa diperketat nanti)
app.use(express.json());

// =======================
// UPLOADS SETUP (ABSOLUTE PATH)
// =======================
const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}
app.use('/uploads', express.static(uploadDir));

// Multer config
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => {
        // Nama file aman: timestamp-namaasli
        cb(null, Date.now() + '-' + file.originalname.replace(/\s+/g, '-'));
    }
});
const upload = multer({ storage });

// =======================
// DATABASE CONFIG
// =======================
const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306, // Default MySQL Port standard
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'print_os',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
};

let pool;

// =======================
// INIT DATABASE
// =======================
const initializeApp = async () => {
    try {
        // Coba koneksi pool
        pool = mysql.createPool(dbConfig);
        await pool.query(`SELECT 1`); // Test connection

        // Create Tables
        await pool.query(`
            CREATE TABLE IF NOT EXISTS products (
                id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                category VARCHAR(50), 
                unit_type VARCHAR(50),
                price_retail DECIMAL(10,2) DEFAULT 0,
                price_reseller DECIMAL(10,2) DEFAULT 0,
                image_url VARCHAR(255),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        await pool.query(`
            CREATE TABLE IF NOT EXISTS users (
                id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(100),
                email VARCHAR(100) UNIQUE,
                password VARCHAR(255),
                role VARCHAR(20) DEFAULT 'admin',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        await pool.query(`
            CREATE TABLE IF NOT EXISTS settings (
                id INT PRIMARY KEY,
                app_name VARCHAR(100),
                app_logo VARCHAR(255),
                address TEXT,
                description TEXT,
                phone VARCHAR(20),
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            )
        `);

        // Insert Default Settings (Insert Ignore agar tidak error jika sudah ada)
        await pool.query(`
            INSERT IGNORE INTO settings (id, app_name, address, description, phone) 
            VALUES (1, 'PrintOS Digital', 'Jl. Percetakan No. 1', 'Solusi Cetak Cepat & Berkualitas', '081234567890')
        `);

        // Insert Default Admin
        const [admin] = await pool.query("SELECT id FROM users WHERE email = 'admin@print.com'");
        if (admin.length === 0) {
            await pool.query(
                "INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)",
                ['Admin', 'admin@print.com', 'admin123', 'admin']
            );
        }

        console.log(`✅ DB Connected: ${dbConfig.database}`);
        console.log(`🚀 Server ready on port ${port}`);

    } catch (err) {
        console.error("❌ INIT ERROR:", err.message);
        console.error("Pastikan konfigurasi .env benar dan Database sudah dibuat di CyberPanel/phpMyAdmin.");
        // Jangan process.exit(1) di dev agar nodemon tidak crash loop
    }
};

// Jalankan Init
initializeApp();

// =======================
// DB READY GUARD
// =======================
app.use((req, res, next) => {
    if (!pool) {
        return res.status(503).json({ error: 'Database not ready yet' });
    }
    next();
});

// =======================
// ROUTES
// =======================

// 1. ROOT ROUTE (PENTING: Agar saat domain dibuka tidak 404)
app.get('/', (req, res) => {
    res.json({
        status: "success",
        message: "PrintOS API is Running!",
        domain: "apipricelist.abataprinting.com",
        timestamp: new Date()
    });
});

// Settings
app.get('/api/settings', async (req, res) => {
    try {
        const [rows] = await pool.query("SELECT * FROM settings WHERE id=1");
        res.json(rows[0] || {});
    } catch (err) { res.status(500).json({error: err.message}); }
});

app.post('/api/settings', upload.single('logo'), async (req, res) => {
    const { app_name, address, description, phone } = req.body;
    let logoUrl = req.body.existing_logo;
    if (req.file) logoUrl = `/uploads/${req.file.filename}`;

    try {
        await pool.query(
            `UPDATE settings SET app_name=?, app_logo=?, address=?, description=?, phone=? WHERE id=1`,
            [app_name, logoUrl, address, description, phone]
        );
        res.json({ success: true });
    } catch (err) { res.status(500).json({error: err.message}); }
});

// Products
app.get('/api/products', async (req, res) => {
    try {
        const [rows] = await pool.query("SELECT * FROM products ORDER BY id DESC");
        res.json(rows);
    } catch (err) { res.status(500).json({error: err.message}); }
});

app.post('/api/products', upload.single('image'), async (req, res) => {
    const { name, category, unit_type, price_retail, price_reseller } = req.body;
    const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;

    try {
        const [result] = await pool.query(
            `INSERT INTO products (name, category, unit_type, price_retail, price_reseller, image_url)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [name, category, unit_type, price_retail || 0, price_reseller || 0, imageUrl]
        );
        res.json({ id: result.insertId });
    } catch (err) { res.status(500).json({error: err.message}); }
});

app.delete('/api/products/:id', async (req, res) => {
    try {
        await pool.query("DELETE FROM products WHERE id = ?", [req.params.id]);
        res.json({ message: "Deleted" });
    } catch (err) { res.status(500).json({error: err.message}); }
});

// Login
app.post('/api/login', async (req, res) => {
    const { email, password } = req.body;
    try {
        const [rows] = await pool.query(
            "SELECT id,name,email,role FROM users WHERE email=? AND password=?",
            [email, password]
        );

        if (!rows.length) {
            return res.status(401).json({ success: false });
        }
        res.json({ success: true, user: rows[0] });
    } catch (err) { res.status(500).json({error: err.message}); }
});

app.listen(port, () => {
    console.log(`🌐 Server Listening on port ${port}`);
    console.log(`   Local URL: http://localhost:${port}`);
});
# pricelistproduct