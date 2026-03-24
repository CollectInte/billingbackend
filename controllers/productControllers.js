const db = require("../config/db");

exports.createProduct = async (req, res) => {
  try {

    const company_id = req.user.company_id; // from JWT

    const {
      product_name,
      product_code,
      rate,
      material,
      quantity
    } = req.body;

    const [result] = await db.query(
      `INSERT INTO products
      (company_id, product_name, product_code, rate, material, quantity)
      VALUES (?, ?, ?, ?, ?, ?)`,
      [company_id, product_name, product_code, rate, material, quantity]
    );

    res.json({
      message: "Product created",
      id: result.insertId
    });

  } catch (err) {
    res.status(500).json(err);
  }
};

exports.getProducts = async (req, res) => {
  try {

    const company_id = req.user.company_id;

    const [rows] = await db.query(
      "SELECT * FROM products WHERE company_id = ?",
      [company_id]
    );

    res.json(rows);

  } catch (err) {
    res.status(500).json(err);
  }
};

exports.updateProduct = async (req, res) => {
  try {

    const company_id = req.user.company_id;

    const {
      product_name,
      product_code,
      material,
      quantity,
      rate
    } = req.body;

    await db.query(
      `UPDATE products
       SET product_name = ?,
           product_code = ?,
           material = ?,
           quantity = ?,
           rate = ?
       WHERE id = ? AND company_id = ?`,
      [
        product_name,
        product_code,
        material,
        quantity,
        rate,
        req.params.id,
        company_id
      ]
    );

    res.json({ message: "Product updated successfully" });

  } catch (err) {
    res.status(500).json(err);
  }
};

exports.deleteProduct = async(req,res)=>{
 await db.query(
   "DELETE FROM products WHERE id=?",
   [req.params.id]
 );

 res.json({message:"Product deleted"});
};