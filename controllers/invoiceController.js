const db = require("../config/db");
const PDFDocument = require("pdfkit-table");
const path = require("path");
const fontPath = path.join(__dirname, "../fonts/NotoSans-Regular.ttf");

exports.createInvoice = async (req, res) => {
  try {

    const company_id = req.user.company_id; // from JWT
    const { client_id, invoice_number, total_amount } = req.body;

    const [result] = await db.query(
      `INSERT INTO invoices
       (company_id, client_id, invoice_number, total_amount)
       VALUES (?,?,?,?)`,
      [company_id, client_id, invoice_number, total_amount]
    );

    res.json({
      message: "Invoice created",
      invoice_id: result.insertId
    });

  } catch (err) {
    res.status(500).json(err);
  }
};

exports.getInvoices = async (req, res) => {
  try {
    const company_id = req.user.company_id; // ✅ from auth middleware

    const [rows] = await db.query(
      `SELECT 
          i.*,
          c.client_name,
          c.email,
          c.mobile
       FROM invoices i
       LEFT JOIN clients c ON c.id = i.client_id
       WHERE i.company_id = ?
       ORDER BY i.created_at DESC`,
      [company_id]
    );

    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch invoices" });
  }
};

exports.getInvoice = async (req, res) => {
  const [rows] = await db.query(
    "SELECT * FROM invoices WHERE id=?",
    [req.params.id]
  );
  res.json(rows[0]);
};

exports.deleteInvoice = async (req, res) => {
  await db.query(
    "DELETE FROM invoices WHERE id=?",
    [req.params.id]
  );
  res.json({ message: "Invoice deleted" });
};

const formatDateTime = (date) => {
  return new Date(date).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
};

exports.downloadInvoice = async (req, res) => {
  try {
    const invoiceId = req.params.id;

    // ✅ UPDATED QUERY (added GST + company details)
    const [invoiceRows] = await db.query(
      `SELECT i.*,
              c.client_name,
              c.email,
              c.mobile,
              c.gstin AS client_gst,
              comp.company_name,
              comp.logo,
              comp.gstin AS company_gst,
              comp.address AS company_address,
              comp.email AS company_email,
              comp.phone AS company_phone
       FROM invoices i
       LEFT JOIN clients c ON c.id=i.client_id
       LEFT JOIN companies comp ON comp.id=i.company_id
       WHERE i.id=?`,
      [invoiceId]
    );

    const invoice = invoiceRows[0];

    // Items
    const [items] = await db.query(
      `SELECT 
        p.product_name,
        ii.qty,
        ii.rate,
        ii.discount_amount,
        ii.cgst_amount,
        ii.sgst_amount,
        ii.igst_amount,
        ii.total_amount
      FROM invoice_items ii
      LEFT JOIN products p ON p.id = ii.product_id
      WHERE ii.invoice_id=?`,
      [invoiceId]
    );

    const doc = new PDFDocument({
      margin: 40,
      size: "A4",
      layout: "landscape"
    });

    res.setHeader(
      "Content-Disposition",
      `attachment; filename=invoice-${invoice.invoice_number}.pdf`
    );
    res.setHeader("Content-Type", "application/pdf");

    doc.pipe(res);

    // ✅ Use Unicode font
    doc.font(fontPath);

    // LOGO
    if (invoice.logo) {
      doc.image(`uploads/${invoice.logo}`, 40, 30, { width: 80 });
    }

    // COMPANY NAME
    doc.fontSize(22).text(invoice.company_name, 140, 40);

    // INVOICE TITLE
    doc.fontSize(26).text("INVOICE", 650, 40);

    // SECTION TITLES
    doc.fontSize(14).text("Bill To:", 40, 100);
    doc.fontSize(14).text("From:", 500, 100);

    // ✅ LEFT SIDE (CLIENT)
    doc
      .fontSize(12)
      .text(`Invoice Number : ${invoice.invoice_number}`, 40, 120)
      .text(`Date : ${formatDateTime(invoice.created_at)}`, 40, 140)
      .text(`Client : ${invoice.client_name}`, 40, 160)
      .text(`GST : ${invoice.client_gst || "-"}`, 40, 180)
      .text(`Email : ${invoice.email}`, 40, 200)
      .text(`Mobile : ${invoice.mobile}`, 40, 220);

    // ✅ RIGHT SIDE (COMPANY)
    doc
      .fontSize(12)
      .text(`GST : ${invoice.company_gst || "-"}`, 500, 120)
      .text(`Address : ${invoice.company_address || "-"}`, 500, 140, {
        width: 250
      })
      .text(`Email : ${invoice.company_email || "-"}`, 500, 180)
      .text(`Phone : ${invoice.company_phone || "-"}`, 500, 200);

    // TABLE
    const table = {
      headers: [
        { label: "Item", property: "item" },
        { label: "Qty", property: "qty" },
        { label: "Rate", property: "rate" },
        { label: "Discount", property: "discount" },
        { label: "CGST", property: "cgst" },
        { label: "SGST", property: "sgst" },
        { label: "IGST", property: "igst" },
        { label: "Total", property: "total" }
      ],
      datas: items.map(i => ({
        item: i.product_name || "-",
        qty: i.qty || 0,
        rate: i.rate || 0,
        discount: i.discount_amount || 0,
        cgst: i.cgst_amount || 0,
        sgst: i.sgst_amount || 0,
        igst: i.igst_amount || 0,
        total: i.total_amount || 0
      }))
    };

    await doc.table(table, {
      x: 40,
      y: 260,
      width: 760,
      prepareHeader: () => doc.font(fontPath).fontSize(12),
      prepareRow: () => doc.font(fontPath).fontSize(10)
    });

    // TOTAL
    doc
      .moveDown()
      .fontSize(16)
      .text(`Total Amount : ₹ ${invoice.total_amount}`, {
        align: "right"
      });

    // FOOTER
    doc
      .moveDown(3)
      .fontSize(10)
      .text("Thank you for your business!", {
        align: "center"
      });

    doc.end();

  } catch (err) {
    console.log(err);
    res.status(500).json(err);
  }
};

exports.getClientInvoices = async (req, res) => {

  const clientId = req.params.id;

  const [rows] = await db.query(
    `SELECT 
        i.id,
        i.invoice_number,
        i.total_amount,
        i.amount_paid,
        (i.total_amount - IFNULL(i.amount_paid,0)) AS balance_amount,
        i.created_at
     FROM invoices i
     WHERE i.client_id = ?
     ORDER BY i.created_at DESC`,
    [clientId]
  );

  res.json(rows);
};

exports.getAmountStats = async (req, res) => {
  try {
    const company_id = req.user.company_id;

    const { filter, fromDate, toDate } = req.query;

    let query = `
      SELECT
        IFNULL(SUM(total_amount),0) as revenue,
        IFNULL(SUM(total_discount),0) as discount,
        IFNULL(SUM(balance_amount),0) as outstanding,
        COUNT(*) as total_invoices,

        IFNULL(SUM(CASE 
              WHEN amount_paid >= total_amount 
              THEN total_amount 
              ELSE 0 
            END),0) as paid,

        IFNULL(SUM(CASE 
              WHEN amount_paid < total_amount 
              THEN balance_amount 
              ELSE 0 
            END),0) as unpaid

      FROM invoices
      WHERE company_id = ?
    `;

    let params = [company_id];

    // 🔥 FILTER LOGIC
    if (filter === "today") {
      query += ` AND DATE(created_at) = CURDATE()`;

    } else if (filter === "yesterday") {
      query += ` AND DATE(created_at) = CURDATE() - INTERVAL 1 DAY`;

    } else if (filter === "last7days") {
      query += ` AND created_at >= CURDATE() - INTERVAL 7 DAY`;

    } else if (filter === "last30days") {
      query += ` AND created_at >= CURDATE() - INTERVAL 30 DAY`;

    } else if (filter === "thisMonth") {
      query += ` AND MONTH(created_at)=MONTH(CURDATE()) AND YEAR(created_at)=YEAR(CURDATE())`;

    } else if (filter === "lastMonth") {
      query += `
        AND MONTH(created_at)=MONTH(CURDATE() - INTERVAL 1 MONTH)
        AND YEAR(created_at)=YEAR(CURDATE() - INTERVAL 1 MONTH)
      `;

    } else if (filter === "last12Months") {
      query += ` AND created_at >= CURDATE() - INTERVAL 12 MONTH`;

    } else if (filter === "custom" && fromDate && toDate) {
      query += ` AND DATE(created_at) BETWEEN ? AND ?`;
      params.push(fromDate, toDate);
    }

    const [stats] = await db.query(query, params);

    res.json(stats[0] || {});

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
};

exports.getRevenueByDate = async (req, res) => {
  try {
    const company_id = req.user.company_id;
    const { filter, fromDate, toDate } = req.query;

    let query = "";
    let params = [company_id];

    // 🔥 Detect SINGLE DAY filters
    const isSingleDay =
      filter === "today" ||
      filter === "yesterday" ||
      (filter === "custom" && fromDate && toDate && fromDate === toDate);

    // ✅ SELECT BASED ON CASE
    if (isSingleDay) {
      // 🕐 HOURLY DATA
      query = `
        SELECT 
          HOUR(created_at) as hour,
          SUM(total_amount) as revenue
        FROM invoices
        WHERE company_id = ?
      `;
    } else {
      // 📅 DAILY DATA
      query = `
        SELECT 
          DATE(created_at) as date,
          SUM(total_amount) as revenue
        FROM invoices
        WHERE company_id = ?
      `;
    }

    // 🔥 FILTER LOGIC
    if (filter === "today") {
      query += ` AND DATE(created_at) = CURDATE()`;

    } else if (filter === "yesterday") {
      query += ` AND DATE(created_at) = CURDATE() - INTERVAL 1 DAY`;

    } else if (filter === "last7days") {
      query += ` AND created_at >= CURDATE() - INTERVAL 7 DAY`;

    } else if (filter === "last30days") {
      query += ` AND created_at >= CURDATE() - INTERVAL 30 DAY`;

    } else if (filter === "thisMonth") {
      query += ` AND MONTH(created_at)=MONTH(CURDATE()) AND YEAR(created_at)=YEAR(CURDATE())`;

    } else if (filter === "lastMonth") {
      query += `
        AND MONTH(created_at)=MONTH(CURDATE() - INTERVAL 1 MONTH)
        AND YEAR(created_at)=YEAR(CURDATE() - INTERVAL 1 MONTH)
      `;

    } else if (filter === "last12Months") {
      query += ` AND created_at >= CURDATE() - INTERVAL 12 MONTH`;

    } else if (filter === "custom" && fromDate && toDate) {
      query += ` AND DATE(created_at) BETWEEN ? AND ?`;
      params.push(fromDate, toDate);
    }

    // ✅ GROUPING
    if (isSingleDay) {
      query += `
        GROUP BY HOUR(created_at)
        ORDER BY HOUR(created_at)
      `;
    } else {
      query += `
        GROUP BY DATE(created_at)
        ORDER BY DATE(created_at)
      `;
    }

    const [rows] = await db.query(query, params);

    res.json({
      type: isSingleDay ? "hourly" : "daily", // 🔥 important for frontend
      data: rows
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
};

exports.getRecentInvoices = async (req, res) => {

  const company_id = req.user.company_id;

  const [rows] = await db.query(
    `SELECT * FROM invoices
     WHERE company_id=?
     ORDER BY created_at DESC
     LIMIT 5`,
    [company_id]
  );

  res.json(rows);

};

exports.getMonthlyGrowth = async (req, res) => {
  try {
    const company_id = req.user.company_id;

    const [rows] = await db.query(
      `
      SELECT
        SUM(CASE 
              WHEN MONTH(created_at) = MONTH(CURRENT_DATE())
              AND YEAR(created_at) = YEAR(CURRENT_DATE())
              THEN total_amount ELSE 0 
            END) as current_month,

        SUM(CASE 
              WHEN MONTH(created_at) = MONTH(CURRENT_DATE() - INTERVAL 1 MONTH)
              AND YEAR(created_at) = YEAR(CURRENT_DATE() - INTERVAL 1 MONTH)
              THEN total_amount ELSE 0 
            END) as previous_month

      FROM invoices
      WHERE company_id=?
      `,
      [company_id]
    );

    const current = Number(rows[0].current_month) || 0;
    const previous = Number(rows[0].previous_month) || 0;

    let growth = 0;

    if (previous === 0 && current > 0) {
      growth = 100; // 🔥 NEW BUSINESS START / FULL GROWTH
    } else if (previous === 0 && current === 0) {
      growth = 0;
    } else {
      growth = ((current - previous) / previous) * 100;
    }

    res.json({
      current,
      previous,
      growth: growth.toFixed(2)
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
};

exports.getCustomerFrequency = async (req, res) => {
  try {
    const company_id = req.user.company_id;

    const query = `
      SELECT
        SUM(CASE WHEN visit_count = 1 THEN 1 ELSE 0 END) AS visit1,
        SUM(CASE WHEN visit_count = 2 THEN 1 ELSE 0 END) AS visit2,
        SUM(CASE WHEN visit_count BETWEEN 3 AND 5 THEN 1 ELSE 0 END) AS visit3to5,
        SUM(CASE WHEN visit_count >= 6 THEN 1 ELSE 0 END) AS visit6plus
      FROM (
        SELECT client_id, COUNT(*) AS visit_count
        FROM invoices
        WHERE company_id = ?
        GROUP BY client_id
      ) AS customer_visits
    `;

    const [rows] = await db.query(query, [company_id]);

    res.json(rows[0]);

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
};