const db = require("../config/db");

exports.addPayment = async (req, res) => {

  const { invoice_id, amount, payment_method } = req.body;

  // insert payment
  await db.query(
    `INSERT INTO payments(invoice_id,amount,payment_method)
     VALUES(?,?,?)`,
    [invoice_id, amount, payment_method]
  );

  // update amount paid
  await db.query(
    `UPDATE invoices
     SET amount_paid = IFNULL(amount_paid,0) + ?
     WHERE id = ?`,
    [amount, invoice_id]
  );

  // recalculate balance
  await db.query(
    `UPDATE invoices
     SET balance_amount = total_amount - amount_paid
     WHERE id = ?`,
    [invoice_id]
  );

  res.json({ message: "Payment added" });
};

exports.getPayments = async(req,res)=>{

 const [rows] = await db.query(
   "SELECT * FROM payments WHERE invoice_id=?",
   [req.params.invoice_id]
 );

 res.json(rows);
};

exports.getClientPayments = async (req, res) => {

  const clientId = req.params.id;

  const [rows] = await db.query(
    `SELECT 
        p.id,
        p.amount,
        p.payment_method,
        p.created_at,
        i.invoice_number
     FROM payments p
     JOIN invoices i ON p.invoice_id = i.id
     WHERE i.client_id = ?
     ORDER BY p.created_at DESC`,
    [clientId]
  );

  res.json(rows);
};

exports.getPaymentBifurcation = async (req, res) => {
  try {
    const company_id = req.user.company_id;
    const { filter, fromDate, toDate } = req.query;

    let query = `
      SELECT
        SUM(CASE WHEN LOWER(p.payment_method) = 'cash' THEN p.amount ELSE 0 END) AS cash,
        SUM(CASE WHEN LOWER(p.payment_method) = 'upi' THEN p.amount ELSE 0 END) AS upi,
        SUM(CASE WHEN LOWER(p.payment_method) = 'card' THEN p.amount ELSE 0 END) AS card,
        SUM(CASE 
              WHEN LOWER(p.payment_method) IN ('bank', 'banktransfer', 'bank transfer') 
              THEN p.amount ELSE 0 
            END) AS banktransfer
      FROM payments p
      JOIN invoices i ON p.invoice_id = i.id
      WHERE i.company_id = ?
    `;

    let params = [company_id];

    // 🔥 FILTER LOGIC
    if (filter === "today") {
      query += ` AND DATE(p.created_at) = CURDATE()`;

    } else if (filter === "yesterday") {
      query += ` AND DATE(p.created_at) = CURDATE() - INTERVAL 1 DAY`;

    } else if (filter === "last7days") {
      query += ` AND p.created_at >= CURDATE() - INTERVAL 7 DAY`;

    } else if (filter === "last30days") {
      query += ` AND p.created_at >= CURDATE() - INTERVAL 30 DAY`;

    } else if (filter === "thisMonth") {
      query += ` AND MONTH(p.created_at)=MONTH(CURDATE()) AND YEAR(p.created_at)=YEAR(CURDATE())`;

    } else if (filter === "lastMonth") {
      query += `
        AND MONTH(p.created_at)=MONTH(CURDATE() - INTERVAL 1 MONTH)
        AND YEAR(p.created_at)=YEAR(CURDATE() - INTERVAL 1 MONTH)
      `;

    } else if (filter === "last12Months") {
      query += ` AND p.created_at >= CURDATE() - INTERVAL 12 MONTH`;

    } else if (filter === "custom" && fromDate && toDate) {
      query += ` AND DATE(p.created_at) BETWEEN ? AND ?`;
      params.push(fromDate, toDate);
    }

    const [rows] = await db.query(query, params);

    res.json(rows[0] || {
      cash: 0,
      upi: 0,
      card: 0,
      banktransfer: 0
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
};