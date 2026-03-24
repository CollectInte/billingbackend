const db = require("../config/db");

exports.createClient = async(req,res)=>{
  const company_id=req.user.company_id;
 const {client_name,gstin,mobile,email,address,state} = req.body;

 const [result] = await db.query(
   `INSERT INTO clients
    (company_id,client_name,gstin,mobile,email,address,state)
    VALUES(?,?,?,?,?,?,?)`,
    [company_id,client_name,gstin,mobile,email,address,state]
 );

 res.json({id:result.insertId});
};

exports.getClients = async(req,res)=>{
 try {

    const company_id = req.user.company_id;

    const [rows] = await db.query(
      "SELECT * FROM clients WHERE company_id = ?",
      [company_id]
    );

    res.json(rows);

  } catch (err) {
    res.status(500).json(err);
  }
};

exports.getClient = async(req,res)=>{
 const [rows] = await db.query(
   "SELECT * FROM clients WHERE id=?",
   [req.params.id]
 );
 res.json(rows[0]);
};

exports.updateClient = async(req,res)=>{
 const {client_name,gstin,mobile,email,address,state} = req.body;

 await db.query(
   `UPDATE clients
    SET client_name=?,gstin=?,mobile=?,email=?,address=?,state=?
    WHERE id=?`,
   [client_name,gstin,mobile,email,address,state,req.params.id]
 );

 res.json({message:"Client updated"});
};

exports.deleteClient = async(req,res)=>{
 await db.query(
   "DELETE FROM clients WHERE id=?",
   [req.params.id]
 );
 res.json({message:"Client deleted"});
};