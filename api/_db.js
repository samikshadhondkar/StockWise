// Shared helpers. Files starting with "_" are not exposed as routes by Vercel.
const mysql = require('mysql2/promise');
const jwt = require('jsonwebtoken');

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  ssl: process.env.DB_SSL === 'false' ? undefined : { rejectUnauthorized: true },
  waitForConnections: true,
  connectionLimit: 3,
  decimalNumbers: true
});

// Returns the decoded token, or sends 401 and returns null.
function requireAuth(req, res) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    res.status(401).json({ error: 'Unauthorized' });
    return null;
  }
}

module.exports = { pool, requireAuth };
