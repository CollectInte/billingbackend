const express = require("express");
const router = express.Router();
const product=require('../controllers/productControllers');
const { verifyToken } = require("../middleware/authMiddleware");

router.post("/",verifyToken,product.createProduct);
router.get("/",verifyToken,product.getProducts);
router.put("/:id",verifyToken,product.updateProduct);
router.delete("/:id",verifyToken,product.deleteProduct);

module.exports = router;