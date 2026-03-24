const db = require("../config/db"); // your mysql connection

// CREATE discount code
exports.createDiscount = async (req, res) => {
  try {
    const { discount_code, percentage } = req.body;
    const company_id = req.user.company_id;

    if (!discount_code || percentage == null) {
      return res.status(400).json({ message: "All fields are required" });
    }

    await db.query(
      `INSERT INTO discount_codes (company_id, discount_code, percentage)
       VALUES (?, ?, ?)`,
      [company_id, discount_code, percentage]
    );

    res.status(201).json({ message: "Discount code created successfully" });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(400).json({ message: "Discount code already exists" });
    }
    res.status(500).json({ error: err.message });
  }
};

// GET all discount codes (for that company only)
exports.getDiscounts = async (req, res) => {
  try {
    const company_id = req.user.company_id;

    const [rows] = await db.query(
      `SELECT * FROM discount_codes WHERE company_id = ? ORDER BY id DESC`,
      [company_id]
    );

    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET single discount code by ID
exports.getDiscountById = async (req, res) => {
  try {
    const { id } = req.params;
    const company_id = req.user.company_id;

    const [rows] = await db.query(
      `SELECT * FROM discount_codes WHERE id = ? AND company_id = ?`,
      [id, company_id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: "Discount not found" });
    }

    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// UPDATE discount code
exports.updateDiscount = async (req, res) => {
  try {
    const { id } = req.params;
    const { discount_code, percentage } = req.body;
    const company_id = req.user.company_id;

    const [result] = await db.query(
      `UPDATE discount_codes 
       SET discount_code = ?, percentage = ?
       WHERE id = ? AND company_id = ?`,
      [discount_code, percentage, id, company_id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Discount not found or unauthorized" });
    }

    res.json({ message: "Discount updated successfully" });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(400).json({ message: "Discount code already exists" });
    }
    res.status(500).json({ error: err.message });
  }
};

// DELETE discount code
exports.deleteDiscount = async (req, res) => {
  try {
    const { id } = req.params;
    const company_id = req.user.company_id;

    const [result] = await db.query(
      `DELETE FROM discount_codes WHERE id = ? AND company_id = ?`,
      [id, company_id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Discount not found or unauthorized" });
    }

    res.json({ message: "Discount deleted successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};