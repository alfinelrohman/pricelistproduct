require('dotenv').config();
const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
const port = process.env.PORT || 3000;

app.enable('trust proxy');
app.use(cors());
app.use(express.json());

// UPLOADS SETUP
const uploadDir = path.resolve(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
app.use('/uploads', (req, res, next) => {
    res.header("Access-Control-Allow-Origin", "*");
    next();
}, express.static(uploadDir));

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname.replace(/[^a-zA-Z0-9.]/g, '-'))
});
const upload = multer({ storage });

// DB CONFIG
const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'root',
    database: process.env.DB_NAME || 'print_os',
    waitForConnections: true, connectionLimit: 10, queueLimit: 0
};

let pool;
const initializeApp = async () => {
    try {
        pool = mysql.createPool(dbConfig);
        await pool.query(`SELECT 1`);
        // (Table creation skipped for brevity - assume tables exist from previous steps)
        console.log(`✅ DB Connected: ${dbConfig.database}`);
        console.log(`🚀 Server ready on port ${port}`);
    } catch (err) { console.error("❌ INIT ERROR:", err.message); }
};
initializeApp();

app.use((req, res, next) => {
    if (!pool) return res.status(503).json({ error: 'Database not ready' });
    next();
});

// ROUTES
app.get('/', (req, res) => res.json({ status: "ok", message: "PrintOS API" }));

// GET PRODUCTS (UPDATED: Support Pagination & Search)
app.get('/api/products', async (req, res) => {
    try {
        // Ambil parameter dari URL
        const page = req.query.page ? parseInt(req.query.page) : null;
        const limit = req.query.limit ? parseInt(req.query.limit) : 20;
        const search = req.query.search || '';

        let query = "SELECT * FROM products";
        let countQuery = "SELECT COUNT(*) as total FROM products";
        let params = [];

        // Filter Pencarian
        if (search) {
            const searchClause = " WHERE name LIKE ? OR category LIKE ?";
            query += searchClause;
            countQuery += searchClause;
            params.push(`%${search}%`, `%${search}%`);
        }

        query += " ORDER BY name ASC";

        // Jika ada parameter page, aktifkan Pagination
        if (page) {
            const offset = (page - 1) * limit;
            
            // Hitung total data dulu
            const [countRows] = await pool.query(countQuery, params);
            const totalItems = countRows[0].total;

            // Ambil data sesuai halaman
            query += " LIMIT ? OFFSET ?";
            params.push(limit, offset);
            
            const [rows] = await pool.query(query, params);

            // Return format Pagination
            res.json({
                data: rows,
                pagination: {
                    totalItems,
                    totalPages: Math.ceil(totalItems / limit),
                    currentPage: page,
                    itemsPerPage: limit
                }
            });
        } else {
            // Jika tidak ada page (untuk Calculator/Dropdown), return semua array biasa
            const [rows] = await pool.query(query, params);
            res.json(rows);
        }
    } catch (err) { res.status(500).json({error: err.message}); }
});

app.post('/api/products', upload.single('image'), async (req, res) => {
    const { name, category, unit_type, price_retail, price_reseller } = req.body;
    const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;
    try {
        const [result] = await pool.query(
            `INSERT INTO products (name, category, unit_type, price_retail, price_reseller, image_url) VALUES (?, ?, ?, ?, ?, ?)`,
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

// Settings & Login routes (kept simple)
app.get('/api/settings', async (req, res) => {
    const [rows] = await pool.query("SELECT * FROM settings WHERE id=1");
    res.json(rows[0] || {});
});
app.post('/api/settings', upload.single('logo'), async (req, res) => {
    const { app_name, address, description, phone } = req.body;
    let logoUrl = req.body.existing_logo;
    if (req.file) logoUrl = `/uploads/${req.file.filename}`;
    await pool.query(`UPDATE settings SET app_name=?, app_logo=?, address=?, description=?, phone=? WHERE id=1`, [app_name, logoUrl, address, description, phone]);
    res.json({ success: true });
});
app.post('/api/login', async (req, res) => {
    const { email, password } = req.body;
    const [rows] = await pool.query("SELECT id,name,email,role FROM users WHERE email=? AND password=?", [email, password]);
    if (!rows.length) return res.status(401).json({ success: false });
    res.json({ success: true, user: rows[0] });
});

app.listen(port, () => {
    console.log(`🌐 Server Listening on port ${port}`);
});