const db = require("../config/db");

exports.createCompany = async (req, res) => {
  try {
    const { company_name, gstin, address, phone, email, state } = req.body;

    const logo = req.file ? req.file.filename : null; // ✅ get uploaded file

    const [result] = await db.query(
      `INSERT INTO companies(company_name,gstin,address,phone,email,state,logo)
       VALUES(?,?,?,?,?,?,?)`,
      [company_name, gstin, address, phone, email, state, logo]
    );

    res.json({ message: "Company created", id: result.insertId });

  } catch (err) {
    res.status(500).json(err);
  }
};

exports.getCompanies = async(req,res)=>{
 const [rows] = await db.query("SELECT * FROM companies");
 res.json(rows);
};

exports.getCompanyById = async(req,res)=>{
 const [rows] = await db.query(
   "SELECT * FROM companies WHERE id=?",
   [req.params.id]
 );
 res.json(rows[0]);
};

exports.updateCompany = async(req,res)=>{
 const {company_name,gstin,address,phone,email,state} = req.body;

 await db.query(
   `UPDATE companies
    SET company_name=?,gstin=?,address=?,phone=?,email=?,state=?
    WHERE id=?`,
   [company_name,gstin,address,phone,email,state,req.params.id]
 );

 res.json({message:"Company updated"});
};

exports.deleteCompany = async(req,res)=>{
 await db.query(
   "DELETE FROM companies WHERE id=?",
   [req.params.id]
 );
 res.json({message:"Company deleted"});
};