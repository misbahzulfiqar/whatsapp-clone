const express = require("express");
const userController = require("../controllers/user.controller");
const { requireAuth } = require("../middleware/auth.middleware");

const router = express.Router();

router.use(requireAuth);

router.get("/me", userController.getProfile);
router.patch("/me", userController.updateProfile);
router.get("/search", userController.searchUsers);
router.get("/blocked", userController.getBlockedUsers);
router.get("/:id", userController.getUserById);
router.post("/:id/block", userController.blockUser);
router.delete("/:id/block", userController.unblockUser);

module.exports = router;
