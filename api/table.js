// Read-only list endpoint for the other screens: /api/table?name=suppliers
const { pool, requireAuth, cors } = require('./_db');

const QUERIES = {
  categories: 'SELECT * FROM categories ORDER BY category_id',
  suppliers: 'SELECT * FROM suppliers ORDER BY supplier_id',
  customers: 'SELECT * FROM customers ORDER BY customer_id',
  employees: 'SELECT * FROM employees ORDER BY employee_id',
  warehouses: 'SELECT * FROM warehouses ORDER BY warehouse_id',
  inventory: `SELECT i.inventory_id, i.product_id, p.product_name, i.warehouse_id,
                     w.warehouse_name, i.quantity, i.last_updated
              FROM inventory i
              JOIN products p ON p.product_id = i.product_id
              JOIN warehouses w ON w.warehouse_id = i.warehouse_id
              ORDER BY i.inventory_id`,
  sales: `SELECT s.*, c.customer_name, CONCAT(e.first_name, ' ', e.last_name) AS employee_name
          FROM sales s
          LEFT JOIN customers c ON c.customer_id = s.customer_id
          LEFT JOIN employees e ON e.employee_id = s.employee_id
          ORDER BY s.sale_date DESC`,
  sale_items: 'SELECT * FROM sale_items ORDER BY sale_item_id',
  purchases: `SELECT pu.*, su.supplier_name
              FROM purchases pu
              LEFT JOIN suppliers su ON su.supplier_id = pu.supplier_id
              ORDER BY pu.purchase_date DESC`,
  purchase_items: 'SELECT * FROM purchase_items ORDER BY purchase_item_id',
  payments: 'SELECT * FROM payments ORDER BY payment_date DESC',
  stock_movements: `SELECT m.*, p.product_name
                    FROM stock_movements m
                    JOIN products p ON p.product_id = m.product_id
                    ORDER BY m.transaction_date DESC LIMIT 500`
};

module.exports = async (req, res) => {
  if (cors(req, res)) return;
  if (!requireAuth(req, res)) return;
  if (req.method !== 'GET') return res.status(405).end();
  const sql = QUERIES[req.query.name];
  if (!sql) return res.status(400).json({ error: 'Unknown table' });
  try {
    const [rows] = await pool.query(sql);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};