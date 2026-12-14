// Shared helpers. Files starting with "_" are not exposed as routes by Vercel.
const mysql = require('mysql2/promise');
const jwt = require('jsonwebtoken');

// Aiven uses its own certificate authority, which Node does not trust by default.
// If DB_CA (the CA certificate text) is set, the server is verified against it.
// Otherwise the connection is still encrypted, but the server's identity is not checked.
function sslConfig() {
  if (process.env.DB_SSL === 'false') return undefined;
  if (process.env.DB_CA) return { ca: process.env.DB_CA, rejectUnauthorized: true };
  return { rejectUnauthorized: false };
}

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  ssl: sslConfig(),
  waitForConnections: true,
  connectionLimit: 5,
  decimalNumbers: true,
  dateStrings: true // dates come back as plain text, so time zones cannot shift them
});

// Lets the frontend (a different Vercel project) call this API from the browser.
// Returns true if the request was a preflight that has already been answered.
const ALLOWED_ORIGIN = process.env.FRONTEND_ORIGIN || 'https://stockwise-smart-inventory.vercel.app';
function cors(req, res) {
  res.setHeader('Access-Control-Allow-Origin', ALLOWED_ORIGIN);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return true;
  }
  return false;
}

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

module.exports = { pool, requireAuth, cors };