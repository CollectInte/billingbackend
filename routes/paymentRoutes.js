const express = require("express");
const router = express.Router();
const payment = require("../controllers/paymentController");
const { verifyToken } = require("../middleware/authMiddleware");

router.post("/",verifyToken,payment.addPayment);
router.get("/",verifyToken,payment.getPayments);
router.get("/bifurcation",verifyToken, payment.getPaymentBifurcation);
router.get("/:id/payments",verifyToken, payment.getClientPayments);

module.exports = router;