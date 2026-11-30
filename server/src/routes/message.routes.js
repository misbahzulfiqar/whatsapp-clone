const express = require("express");
const messageController = require("../controllers/message.controller");
const { requireAuth } = require("../middleware/auth.middleware");

const router = express.Router();

router.use(requireAuth);

router.get("/search", messageController.searchMessages);
router.get("/history", messageController.getMessageHistory);
router.patch("/:id", messageController.editMessage);
router.delete("/:id", messageController.deleteMessage);
router.post("/:id/reactions", messageController.addReaction);

module.exports = router;
