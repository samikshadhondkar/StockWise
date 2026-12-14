const { pool, requireAuth, cors } = require('./_db');

// Stock is not a column on products: it is the sum of the inventory table.
const LIST_SQL = `
  SELECT p.product_id AS id, p.product_name AS name, p.sku, p.barcode,
         p.category_id, c.category_name AS category,
         p.supplier_id, s.supplier_name AS supplier,
         p.purchase_price, p.selling_price AS price, p.unit, p.reorder_level,
         p.description, p.status,
         (SELECT COALESCE(SUM(i.quantity), 0) FROM inventory i WHERE i.product_id = p.product_id) AS stock
  FROM products p
  LEFT JOIN categories c ON c.category_id = p.category_id
  LEFT JOIN suppliers  s ON s.supplier_id  = p.supplier_id
  ORDER BY p.product_id`;

module.exports = async (req, res) => {
  if (cors(req, res)) return;
  if (!requireAuth(req, res)) return;
  const b = req.body || {};
  const id = req.query.id;

  try {
    if (req.method === 'GET') {
      const [rows] = await pool.query(LIST_SQL);
      return res.json(rows);
    }

    if (req.method === 'POST') {
      if (!b.name) return res.status(400).json({ error: 'name is required' });
      const conn = await pool.getConnection();
      try {
        await conn.beginTransaction();
        const [r] = await conn.execute(
          `INSERT INTO products (product_name, sku, category_id, supplier_id, purchase_price,
                                 selling_price, unit, reorder_level, description)
           VALUES (?,?,?,?,?,?,?,?,?)`,
          [b.name, b.sku ?? `SKU-${Date.now()}`, b.category_id ?? null, b.supplier_id ?? null,
           b.purchase_price ?? 0, b.price ?? 0, b.unit ?? 'pcs', b.reorder_level ?? 15,
           b.description ?? null]
        );
        // Optional opening stock: write inventory + a stock movement together.
        const qty = Number(b.quantity || 0);
        if (qty > 0 && b.warehouse_id) {
          await conn.execute(
            'INSERT INTO inventory (product_id, warehouse_id, quantity) VALUES (?,?,?)',
            [r.insertId, b.warehouse_id, qty]
          );
          await conn.execute(
            `INSERT INTO stock_movements (product_id, warehouse_id, transaction_type, quantity_change,
                                          quantity_before, quantity_after, reference_type, transaction_date, remarks)
             VALUES (?,?,?,?,?,?,?,NOW(),?)`,
            [r.insertId, b.warehouse_id, 'IN', qty, 0, qty, 'MANUAL', 'Opening stock']
          );
        }
        await conn.commit();
        return res.status(201).json({ id: r.insertId });
      } catch (e) {
        await conn.rollback();
        throw e;
      } finally {
        conn.release();
      }
    }

    if (req.method === 'PUT') {
      if (!id) return res.status(400).json({ error: 'id is required' });
      await pool.execute(
        `UPDATE products SET product_name = ?, sku = ?, category_id = ?, supplier_id = ?,
                purchase_price = ?, selling_price = ?, unit = ?, reorder_level = ?,
                description = ?, status = ?
         WHERE product_id = ?`,
        [b.name, b.sku ?? null, b.category_id ?? null, b.supplier_id ?? null,
         b.purchase_price ?? 0, b.price ?? 0, b.unit ?? 'pcs', b.reorder_level ?? 15,
         b.description ?? null, b.status ?? 'ACTIVE', id]
      );
      return res.json({ ok: true });
    }

    if (req.method === 'DELETE') {
      if (!id) return res.status(400).json({ error: 'id is required' });
      await pool.execute('DELETE FROM products WHERE product_id = ?', [id]);
      return res.json({ ok: true });
    }

    res.status(405).end();
  } catch (err) {
    console.error(err);
    if (err.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(409).json({ error: 'Product is used by sales/purchases. Set it to INACTIVE instead.' });
    }
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'SKU or barcode already exists' });
    }
    res.status(500).json({ error: 'Server error' });
  }
};