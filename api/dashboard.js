const { pool, requireAuth, cors } = require('./_db');

const RESTOCK_LEVEL = 15; // matches "at or below 15 units" on the site

module.exports = async (req, res) => {
  if (cors(req, res)) return;
  if (!requireAuth(req, res)) return;
  if (req.method !== 'GET') return res.status(405).end();
  const days = Math.min(Math.max(parseInt(req.query.days || '7', 10) || 0, 0), 3650); // 0 = all time

  try {
    const [[{ total }]] = await pool.query(
      "SELECT COUNT(*) AS total FROM products WHERE status = 'ACTIVE'");

    const [lowStock] = await pool.query(
      `SELECT p.product_id AS id, p.product_name AS name,
              COALESCE(SUM(i.quantity), 0) AS stock
       FROM products p
       LEFT JOIN inventory i ON i.product_id = p.product_id
       WHERE p.status = 'ACTIVE'
       GROUP BY p.product_id, p.product_name
       HAVING stock <= ?
       ORDER BY stock`, [RESTOCK_LEVEL]);

    // Cancelled sales are excluded, as the site describes.
    const [revenue] = await pool.query(
      `SELECT DATE(sale_date) AS day, SUM(total_amount) AS revenue
       FROM sales
       WHERE sale_status = 'COMPLETED'
         AND (? = 0 OR sale_date >= DATE_SUB(CURDATE(), INTERVAL ? DAY))
       GROUP BY DATE(sale_date) ORDER BY day`, [days, days]);

    const [categoryValue] = await pool.query(
      `SELECT c.category_name AS category,
              COALESCE(SUM(i.quantity * p.purchase_price), 0) AS value
       FROM categories c
       LEFT JOIN products p ON p.category_id = c.category_id
       LEFT JOIN inventory i ON i.product_id = p.product_id
       GROUP BY c.category_id, c.category_name
       ORDER BY value DESC`);

    const [recentMovements] = await pool.query(
      `SELECT m.transaction_id, p.product_name, m.transaction_type, m.quantity_change,
              m.quantity_after, m.transaction_date
       FROM stock_movements m JOIN products p ON p.product_id = m.product_id
       ORDER BY m.transaction_date DESC LIMIT 10`);

    res.json({ totalProducts: total, restockAlerts: lowStock.length, lowStock,
               revenue, categoryValue, recentMovements });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};