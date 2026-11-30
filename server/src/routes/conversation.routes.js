const express = require("express");
const conversationController = require("../controllers/conversation.controller");
const messageController = require("../controllers/message.controller");
const { requireAuth } = require("../middleware/auth.middleware");

const router = express.Router();

router.use(requireAuth);

router.get("/", conversationController.listConversations);
router.get("/search", conversationController.searchConversations);
router.post("/private", conversationController.createPrivateConversation);
router.post("/group", conversationController.createGroupConversation);

router.post("/:id/members", conversationController.addGroupMember);
router.delete("/:id/members/:userId", conversationController.removeGroupMember);
router.patch("/:id/admins/promote", conversationController.promoteGroupAdmin);
router.patch("/:id/admins/demote", conversationController.demoteGroupAdmin);

router.get("/:id", conversationController.getConversation);
router.patch("/:id", conversationController.updateConversation);
router.delete("/:id", conversationController.deleteConversation);
router.get("/:id/messages", messageController.getMessages);

module.exports = router;