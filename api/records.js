// One endpoint for every screen:  /api/records?name=<resource>[&id=<id>]
//   GET    ?name=all            every table in one response (used when the app starts)
//   GET    ?name=<resource>     one table
//   POST   ?name=<resource>     create
//   PUT    ?name=<resource>&id= update
//   DELETE ?name=<resource>&id= delete
const { pool, requireAuth, cors } = require('./_db');

function http(status, message) {
  const e = new Error(message);
  e.status = status;
  return e;
}

const nowStr = () => new Date().toISOString().slice(0, 19).replace('T', ' ');

// '' -> null; "2026-12-14T10:30" (from the browser) -> "2026-12-14 10:30:00"
function clean(v) {
  if (v === undefined) return undefined;
  if (v === '' || v === null) return null;
  if (typeof v === 'string') {
    const m = v.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})(?::(\d{2}))?(?:\.\d+)?Z?$/);
    if (m) return m[1] + ' ' + m[2] + ':' + (m[3] || '00');
  }
  return v;
}

function pick(cols, body) {
  const out = {};
  for (const c of cols) {
    if (Object.prototype.hasOwnProperty.call(body, c)) {
      const v = clean(body[c]);
      if (v !== undefined) out[c] = v;
    }
  }
  return out;
}

const PRODUCT_COLS = ['product_name', 'sku', 'barcode', 'category_id', 'supplier_id', 'purchase_price',
  'selling_price', 'unit', 'reorder_level', 'description', 'status'];

// Stock is not a column on products: it is the total of the inventory table.
const PRODUCT_LIST = `
  SELECT p.product_id, p.product_name, p.sku, p.barcode, p.category_id, p.supplier_id,
         p.purchase_price, p.selling_price, p.unit, p.reorder_level, p.description, p.status,
         (SELECT COALESCE(SUM(i.quantity), 0) FROM inventory i WHERE i.product_id = p.product_id) AS quantity
  FROM products p ORDER BY p.product_id`;

// Columns marked "generated" in MySQL (sale_items.total_amount, purchase_items.line_total)
// are deliberately NOT in these lists: MySQL calculates them itself.
const SIMPLE = {
  categories: { pk: 'category_id', cols: ['category_name', 'category_code', 'description', 'gst_rate', 'aisle_number', 'status'] },
  suppliers: { pk: 'supplier_id', cols: ['supplier_name', 'contact_person', 'phone', 'email', 'address', 'city', 'registration_date', 'status'] },
  customers: { pk: 'customer_id', cols: ['customer_name', 'email', 'phone', 'address', 'city', 'customer_type'] },
  employees: { pk: 'employee_id', cols: ['first_name', 'last_name', 'gender', 'phone_number', 'email_address', 'salary', 'joining_date', 'status'] },
  warehouses: { pk: 'warehouse_id', cols: ['warehouse_name', 'location', 'manager_name', 'contact_number', 'capacity', 'warehouse_status'] },
  sales: { pk: 'sale_id', cols: ['invoice_number', 'customer_id', 'employee_id', 'warehouse_id', 'sale_date', 'subtotal', 'discount_amount', 'tax_amount', 'total_amount', 'sale_status'],
    defaults: { subtotal: 0, discount_amount: 0, tax_amount: 0, total_amount: 0 } },
  sale_items: { pk: 'sale_item_id', cols: ['sale_id', 'product_id', 'product_name', 'quantity', 'unit_price', 'discount', 'tax_amount'],
    defaults: { discount: 0, tax_amount: 0 } },
  purchases: { pk: 'purchase_id', cols: ['purchase_number', 'supplier_id', 'warehouse_id', 'purchase_date', 'subtotal', 'discount_amount', 'tax_amount', 'total_amount', 'purchase_status'],
    defaults: { subtotal: 0, discount_amount: 0, tax_amount: 0, total_amount: 0 } },
  purchase_items: { pk: 'purchase_item_id', cols: ['purchase_id', 'product_id', 'quantity', 'unit_cost', 'discount', 'tax_amount'],
    defaults: { discount: 0, tax_amount: 0 } },
  payments: { pk: 'payment_id', cols: ['sale_id', 'customer_id', 'payment_date', 'payment_amount', 'payment_method', 'payment_status', 'transaction_id', 'remarks'] }
};
const LISTS = {
  stock_movements: 'SELECT * FROM stock_movements ORDER BY transaction_date DESC, transaction_id DESC LIMIT 1000'
};

async function listOne(name) {
  if (name === 'products') return (await pool.query(PRODUCT_LIST))[0];
  if (LISTS[name]) return (await pool.query(LISTS[name]))[0];
  const r = SIMPLE[name];
  if (!r) throw http(400, 'Unknown table');
  return (await pool.query('SELECT * FROM `' + name + '` ORDER BY `' + r.pk + '`'))[0];
}

async function listAll() {
  const names = ['products', ...Object.keys(SIMPLE), 'stock_movements'];
  const results = await Promise.all(names.map(listOne));
  const out = {};
  names.forEach((n, i) => { out[n] = results[i]; });
  return out;
}

/* ---------- stock ---------- */
const DEFAULT_WAREHOUSE = "SELECT warehouse_id FROM warehouses WHERE warehouse_status = 'ACTIVE' ORDER BY warehouse_id LIMIT 1";

// Changes one product/warehouse balance and writes the matching ledger row. Caller owns the transaction.
async function moveStock(conn, { productId, warehouseId, type, qty, remarks }) {
  const [rows] = await conn.execute(
    'SELECT inventory_id, quantity FROM inventory WHERE product_id = ? AND warehouse_id = ? FOR UPDATE',
    [productId, warehouseId]
  );
  const before = rows[0] ? Number(rows[0].quantity) : 0;
  let after;
  if (type === 'IN') after = before + qty;
  else if (type === 'OUT') {
    after = before - qty;
    if (after < 0) throw http(400, 'Only ' + before + ' in stock in that warehouse.');
  } else after = qty; // ADJUSTMENT: set to the counted quantity

  if (rows[0]) await conn.execute('UPDATE inventory SET quantity = ? WHERE inventory_id = ?', [after, rows[0].inventory_id]);
  else await conn.execute('INSERT INTO inventory (product_id, warehouse_id, quantity) VALUES (?,?,?)', [productId, warehouseId, after]);

  const [r] = await conn.execute(
    `INSERT INTO stock_movements (product_id, warehouse_id, transaction_type, quantity_change,
       quantity_before, quantity_after, reference_type, transaction_date, remarks)
     VALUES (?,?,?,?,?,?,?,?,?)`,
    [productId, warehouseId, type, after - before, before, after, 'MANUAL', nowStr(), remarks || null]
  );
  return r.insertId;
}

async function createMovement(b) {
  const type = String(b.transaction_type || '').toUpperCase();
  const qty = Number(b.quantity);
  if (!['IN', 'OUT', 'ADJUSTMENT'].includes(type)) throw http(400, 'Choose IN, OUT or ADJUSTMENT.');
  if (!b.product_id || !b.warehouse_id) throw http(400, 'Product and warehouse are required.');
  if (!Number.isFinite(qty) || qty < 0 || (type !== 'ADJUSTMENT' && qty === 0)) throw http(400, 'Enter a valid quantity.');
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const id = await moveStock(conn, { productId: b.product_id, warehouseId: b.warehouse_id, type, qty, remarks: clean(b.remarks) });
    await conn.commit();
    return id;
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}

// Used by the product form: make the product's total stock equal `target`, using the default warehouse.
async function setProductStock(conn, productId, target, remarks) {
  const [[{ total }]] = await conn.query('SELECT COALESCE(SUM(quantity),0) AS total FROM inventory WHERE product_id = ?', [productId]);
  const delta = target - Number(total);
  if (delta === 0) return;
  const [wh] = await conn.query(DEFAULT_WAREHOUSE);
  if (!wh[0]) throw http(400, 'Create a warehouse first.');
  const warehouseId = wh[0].warehouse_id;
  const [rows] = await conn.execute('SELECT quantity FROM inventory WHERE product_id = ? AND warehouse_id = ?', [productId, warehouseId]);
  const here = rows[0] ? Number(rows[0].quantity) : 0;
  if (here + delta < 0) throw http(400, 'Stock is spread over several warehouses. Use Stock Movements to reduce it.');
  await moveStock(conn, { productId, warehouseId, type: 'ADJUSTMENT', qty: here + delta, remarks });
}

/* ---------- products ---------- */
async function saveProduct(body, id) {
  const data = pick(PRODUCT_COLS, body);
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    let productId = id;
    if (!id) {
      if (!data.product_name) throw http(400, 'Product name is required.');
      if (data.sku == null) data.sku = 'SKU-' + Date.now();
      if (data.purchase_price == null) data.purchase_price = 0;
      if (data.selling_price == null) data.selling_price = 0;
      if (data.unit == null) data.unit = 'pcs';
      if (data.reorder_level == null) data.reorder_level = 15;
      const keys = Object.keys(data);
      const [r] = await conn.execute(
        'INSERT INTO products (' + keys.map(k => '`' + k + '`').join(',') + ') VALUES (' + keys.map(() => '?').join(',') + ')',
        keys.map(k => data[k])
      );
      productId = r.insertId;
    } else if (Object.keys(data).length) {
      const keys = Object.keys(data);
      await conn.execute('UPDATE products SET ' + keys.map(k => '`' + k + '` = ?').join(', ') + ' WHERE product_id = ?',
        [...keys.map(k => data[k]), id]);
    }
    const stock = clean(body.quantity);
    if (stock !== undefined && stock !== null) {
      const n = Number(stock);
      if (!Number.isFinite(n) || n < 0) throw http(400, 'Stock must be 0 or more.');
      await setProductStock(conn, productId, n, id ? 'Stock edited on the product form' : 'Opening stock');
    }
    await conn.commit();
    return productId;
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}

async function deleteProduct(id) {
  try {
    await pool.execute('DELETE FROM products WHERE product_id = ?', [id]);
    return { ok: true };
  } catch (e) {
    if (e.code === 'ER_ROW_IS_REFERENCED_2') {
      // It has stock or sales history: keep the history and hide it from active use instead.
      await pool.execute("UPDATE products SET status = 'INACTIVE' WHERE product_id = ?", [id]);
      return { ok: true, archived: true };
    }
    throw e;
  }
}

/* ---------- everything else ---------- */
async function createSimple(name, body) {
  const r = SIMPLE[name];
  const data = pick(r.cols, body);
  for (const k of Object.keys(r.defaults || {})) if (data[k] == null) data[k] = r.defaults[k];
  if (name === 'sales') {
    if (!data.invoice_number) data.invoice_number = 'INV-' + Date.now().toString().slice(-8);
    if (!data.sale_date) data.sale_date = nowStr();
  }
  if (name === 'purchases') {
    if (!data.purchase_number) data.purchase_number = 'PUR-' + Date.now().toString().slice(-8);
    if (!data.purchase_date) data.purchase_date = nowStr();
  }
  if (name === 'payments' && !data.payment_date) data.payment_date = nowStr();
  if (name === 'sale_items' && !data.product_name && data.product_id) {
    const [p] = await pool.execute('SELECT product_name FROM products WHERE product_id = ?', [data.product_id]);
    if (p[0]) data.product_name = p[0].product_name;
  }
  const keys = Object.keys(data);
  if (!keys.length) throw http(400, 'Nothing to save.');
  const [res] = await pool.execute(
    'INSERT INTO `' + name + '` (' + keys.map(k => '`' + k + '`').join(',') + ') VALUES (' + keys.map(() => '?').join(',') + ')',
    keys.map(k => data[k])
  );
  return res.insertId;
}

async function updateSimple(name, id, body) {
  const r = SIMPLE[name];
  const data = pick(r.cols, body);
  const keys = Object.keys(data);
  if (!keys.length) throw http(400, 'Nothing to update.');
  await pool.execute('UPDATE `' + name + '` SET ' + keys.map(k => '`' + k + '` = ?').join(', ') + ' WHERE `' + r.pk + '` = ?',
    [...keys.map(k => data[k]), id]);
}

function fail(res, err) {
  if (err.status) return res.status(err.status).json({ error: err.message });
  const map = {
    ER_DUP_ENTRY: [409, 'That value already exists. It must be unique.'],
    ER_NO_REFERENCED_ROW_2: [400, 'Choose a valid related record (a product, customer, warehouse and so on that exists).'],
    ER_ROW_IS_REFERENCED_2: [409, 'This record is used by other records, so it cannot be deleted.'],
    ER_BAD_NULL_ERROR: [400, 'A required field is missing.'],
    ER_NO_DEFAULT_FOR_FIELD: [400, 'A required field is missing.'],
    ER_DATA_TOO_LONG: [400, 'A value is too long.'],
    ER_TRUNCATED_WRONG_VALUE: [400, 'A value is not in the right format.'],
    ER_TRUNCATED_WRONG_VALUE_FOR_FIELD: [400, 'A value is not in the right format.'],
    ER_WRONG_VALUE_FOR_TYPE: [400, 'A value is not in the right format.'],
    ER_WARN_DATA_OUT_OF_RANGE: [400, 'A number is out of range.'],
    WARN_DATA_TRUNCATED: [400, 'One of the options is not valid.']
  };
  const m = map[err.code];
  if (m) return res.status(m[0]).json({ error: m[1] });
  console.error(err);
  return res.status(500).json({ error: 'Server error' });
}

module.exports = async (req, res) => {
  if (cors(req, res)) return;
  if (!requireAuth(req, res)) return;
  const name = String(req.query.name || '');
  const id = req.query.id;
  const body = req.body || {};
  try {
    if (req.method === 'GET') {
      return res.json(name === 'all' ? await listAll() : await listOne(name));
    }
    if (name === 'stock_movements') {
      if (req.method === 'POST') return res.status(201).json({ id: await createMovement(body) });
      throw http(405, 'Stock movements are a ledger and cannot be edited or deleted. Add a correcting movement instead.');
    }
    if (name === 'products') {
      if (req.method === 'POST') return res.status(201).json({ id: await saveProduct(body) });
      if (!id) throw http(400, 'id is required');
      if (req.method === 'PUT') { await saveProduct(body, Number(id)); return res.json({ ok: true }); }
      if (req.method === 'DELETE') return res.json(await deleteProduct(id));
      throw http(405, 'Method not allowed');
    }
    if (!SIMPLE[name]) throw http(400, 'Unknown table');
    if (req.method === 'POST') return res.status(201).json({ id: await createSimple(name, body) });
    if (!id) throw http(400, 'id is required');
    if (req.method === 'PUT') { await updateSimple(name, id, body); return res.json({ ok: true }); }
    if (req.method === 'DELETE') {
      await pool.execute('DELETE FROM `' + name + '` WHERE `' + SIMPLE[name].pk + '` = ?', [id]);
      return res.json({ ok: true });
    }
    throw http(405, 'Method not allowed');
  } catch (err) {
    fail(res, err);
  }
};