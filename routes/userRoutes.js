const express = require("express");
const router = express.Router();

const userController = require("../controllers/userController");
const { verifyToken } = require("../middleware/authMiddleware");

router.post("/users", userController.createUser);

router.get("/users",verifyToken, userController.getUsers);

router.get("/users/:id",verifyToken, userController.getUserById);

router.put("/users/:id",verifyToken, userController.updateUser);

router.delete("/users/:id",verifyToken, userController.deleteUser);

router.post("/login", userController.loginUser);

module.exports = router;