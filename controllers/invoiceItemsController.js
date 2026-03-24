const db = require("../config/db");

const updateInvoiceTotals = async (conn, invoice_id) => {
  const [rows] = await conn.query(
    `SELECT
      IFNULL(SUM(discount_amount),0) as total_discount,
      IFNULL(SUM(taxable_amount),0) as taxable_amount,
      IFNULL(SUM(cgst_amount),0) as cgst,
      IFNULL(SUM(sgst_amount),0) as sgst,
      IFNULL(SUM(igst_amount),0) as igst,
      IFNULL(SUM(total_amount),0) as total_amount
     FROM invoice_items
     WHERE invoice_id=?`,
    [invoice_id]
  );

  const t = rows[0];

  await conn.query(
    `UPDATE invoices
     SET
       total_discount=?,
       taxable_amount=?,
       cgst=?,
       sgst=?,
       igst=?,
       total_amount=?,
       balance_amount = ? - amount_paid
     WHERE id=?`,
    [
      t.total_discount,
      t.taxable_amount,
      t.cgst,
      t.sgst,
      t.igst,
      t.total_amount,
      t.total_amount,
      invoice_id
    ]
  );
};

exports.addItem = async (req, res) => {
  const conn = await db.getConnection();

  try {
    await conn.beginTransaction();

    const {
      invoice_id,
      product_id,
      rate,
      qty,
      discount_percent,
      discount_amount,
      taxable_amount,
      cgst_percent,
      sgst_percent,
      igst_percent,
      cgst_amount,
      sgst_amount,
      igst_amount,
      total_amount
    } = req.body;

    const [result] = await conn.query(
      `INSERT INTO invoice_items
       (invoice_id, product_id, rate, qty, discount_percent, discount_amount,
        taxable_amount, cgst_percent, sgst_percent, igst_percent,
        cgst_amount, sgst_amount, igst_amount, total_amount)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [
        invoice_id,
        product_id,
        rate,
        qty,
        discount_percent,
        discount_amount,
        taxable_amount,
        cgst_percent,
        sgst_percent,
        igst_percent,
        cgst_amount,
        sgst_amount,
        igst_amount,
        total_amount
      ]
    );

    // ✅ CRITICAL FIX
    await updateInvoiceTotals(conn, invoice_id);

    await conn.commit();

    res.json({
      message: "Item added",
      item_id: result.insertId
    });

  } catch (err) {
    await conn.rollback();
    res.status(500).json({ message: err.message });
  } finally {
    conn.release();
  }
};

exports.getInvoiceDetails = async (req, res) => {

  try {

    const { invoice_id } = req.params;

    const [invoice] = await db.query(
      `SELECT * FROM invoices WHERE id=?`,
      [invoice_id]
    );

    const [items] = await db.query(
      `SELECT * FROM invoice_items WHERE invoice_id=?`,
      [invoice_id]
    );

    res.json({
      invoice: invoice[0],
      items: items
    });

  } catch (err) {
    res.status(500).json(err);
  }

};

exports.getItems = async(req,res)=>{

 const [rows] = await db.query(
   `SELECT ii.*,p.product_name
    FROM invoice_items ii
    LEFT JOIN products p ON p.id=ii.product_id
    WHERE invoice_id=?`,
    [req.params.invoice_id]
 );

 res.json(rows);
};

exports.getTopProducts = async (req, res) => {
  try {
    const company_id = req.user.company_id;
    const { filter, fromDate, toDate } = req.query;

    let query = `
      SELECT 
        p.product_name,
        SUM(ii.qty) as total_qty,
        SUM(ii.total_amount) as revenue
      FROM invoice_items ii
      JOIN invoices i ON i.id = ii.invoice_id
      JOIN products p ON p.id = ii.product_id
      WHERE i.company_id = ?
    `;

    let params = [company_id];

    // ✅ Apply Filters
    if (filter) {
      switch (filter) {
        case "today":
          query += ` AND DATE(i.created_at) = CURDATE()`;
          break;

        case "yesterday":
          query += ` AND DATE(i.created_at) = CURDATE() - INTERVAL 1 DAY`;
          break;

        case "last7days":
          query += ` AND i.created_at >= CURDATE() - INTERVAL 7 DAY`;
          break;

        case "last30days":
          query += ` AND i.created_at >= CURDATE() - INTERVAL 30 DAY`;
          break;

        case "thisMonth":
          query += ` AND MONTH(i.created_at) = MONTH(CURDATE())
                     AND YEAR(i.created_at) = YEAR(CURDATE())`;
          break;

        case "lastMonth":
          query += ` AND MONTH(i.created_at) = MONTH(CURDATE() - INTERVAL 1 MONTH)
                     AND YEAR(i.created_at) = YEAR(CURDATE() - INTERVAL 1 MONTH)`;
          break;

        case "last12Months":
          query += ` AND i.created_at >= CURDATE() - INTERVAL 12 MONTH`;
          break;

        case "custom":
          if (fromDate && toDate) {
            query += ` AND DATE(i.created_at) BETWEEN ? AND ?`;
            params.push(fromDate, toDate);
          }
          break;
      }
    }

    query += `
      GROUP BY ii.product_id, p.product_name
      ORDER BY total_qty DESC
      LIMIT 5
    `;

    const [rows] = await db.query(query, params);

    res.json(rows);

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
};

exports.deleteItem = async (req, res) => {
  const { id } = req.params;

  // get item first
  const [[item]] = await db.query(
    "SELECT invoice_id, product_id, qty FROM invoice_items WHERE id = ?",
    [id]
  );

  if (!item) return res.status(404).json({ message: "Item not found" });

  // delete item
  await db.query("DELETE FROM invoice_items WHERE id = ?", [id]);

  // 🔹 restore stock
  await db.query(
    "UPDATE products SET quantity = quantity + ? WHERE id = ?",
    [item.qty, item.product_id]
  );

  // 🔹 update invoice total
  await updateInvoiceTotals(item.invoice_id);

  res.json({ message: "Item deleted" });
};