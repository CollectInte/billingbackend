const express = require("express");
const router = express.Router();
const client=require('../controllers/clientController');
const { verifyToken } = require("../middleware/authMiddleware");

router.post("/",verifyToken,client.createClient);
router.get("/",verifyToken,client.getClients);
router.get("/:id",verifyToken,client.getClient);
router.delete("/:id",verifyToken,client.deleteClient);
router.put("/:id",verifyToken,client.updateClient);

module.exports = router;