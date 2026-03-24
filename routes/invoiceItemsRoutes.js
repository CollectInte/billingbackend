const express = require("express");
const router = express.Router();
const invoiceItems = require("../controllers/invoiceItemsController");
const { verifyToken } = require("../middleware/authMiddleware");

router.post("/",verifyToken,invoiceItems.addItem);
router.get("/",verifyToken,invoiceItems.getItems);
router.get("/invoices",verifyToken,invoiceItems.getInvoiceDetails);
router.get("/topproducts",verifyToken,invoiceItems.getTopProducts);
router.delete("/:id",verifyToken, invoiceItems.deleteItem);

module.exports = router;