const express = require("express");
const router = express.Router();
const discountController = require("../controllers/discountController");
const { verifyToken } = require("../middleware/authMiddleware");

router.post("/", verifyToken, discountController.createDiscount);
router.get("/", verifyToken, discountController.getDiscounts);
router.get("/:id", verifyToken, discountController.getDiscountById);
router.put("/:id", verifyToken, discountController.updateDiscount);
router.delete("/:id", verifyToken, discountController.deleteDiscount);

module.exports = router;