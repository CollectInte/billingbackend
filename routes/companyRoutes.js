const express = require("express");
const router = express.Router();
const company=require('../controllers/companyController');
const upload = require("../middleware/upload");
const { verifyToken } = require("../middleware/authMiddleware");

router.post("/",upload.single("logo"),company.createCompany);
router.get("/",verifyToken,company.getCompanies);
router.get("/:id",verifyToken,company.getCompanyById);
router.delete("/:id",verifyToken,company.deleteCompany);
router.put("/:id",verifyToken,company.updateCompany);

module.exports = router;