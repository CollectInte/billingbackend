const express = require("express");
const router = express.Router();
const invoice = require("../controllers/invoiceController");
const { verifyToken } = require("../middleware/authMiddleware");

router.post("/",verifyToken,invoice.createInvoice);
router.get("/",verifyToken,invoice.getInvoices);
router.get("/monthlygrowth",verifyToken, invoice.getMonthlyGrowth);
router.get("/amount",verifyToken, invoice.getAmountStats);
router.get("/revenue",verifyToken, invoice.getRevenueByDate);
router.get("/recentinvoices",verifyToken, invoice.getRecentInvoices);
router.get("/customerfrequency",verifyToken, invoice.getCustomerFrequency);

router.get("/:id",verifyToken,invoice.getInvoice);
router.delete("/:id",verifyToken,invoice.deleteInvoice);
router.get("/:id/download", verifyToken, invoice.downloadInvoice);
router.get("/:id/invoices", verifyToken, invoice.getClientInvoices);


module.exports = router;