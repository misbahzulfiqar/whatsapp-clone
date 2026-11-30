const conversationService = require("../services/conversation.service");

async function listConversations(req, res, next) {
  try {
    const data = await conversationService.listConversations(req.user.id);

    res.json({
      success: true,
      data,
    });
  } catch (error) {
    next(error);
  }
}

async function createPrivateConversation(req, res, next) {
  try {
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: "userId is required",
      });
    }

    const data = await conversationService.createPrivateConversation(
      req.user.id,
      userId
    );

    res.status(201).json({
      success: true,
      data,
    });
  } catch (error) {
    next(error);
  }
}

async function createGroupConversation(req, res, next) {
  try {
    const data = await conversationService.createGroupConversation(
      req.user.id,
      req.body
    );

    res.status(201).json({
      success: true,
      message: "Group created successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
}

async function getConversation(req, res, next) {
  try {
    const data = await conversationService.getGroupDetails(
      req.params.id,
      req.user.id
    );
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

async function addGroupMember(req, res, next) {
  try {
    const data = await conversationService.addGroupMember(
      req.params.id,
      req.user.id,
      req.body.userId
    );
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

async function removeGroupMember(req, res, next) {
  try {
    const data = await conversationService.removeGroupMember(
      req.params.id,
      req.user.id,
      req.params.userId
    );
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

async function promoteGroupAdmin(req, res, next) {
  try {
    const data = await conversationService.promoteGroupAdmin(
      req.params.id,
      req.user.id,
      req.body.userId
    );
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

async function demoteGroupAdmin(req, res, next) {
  try {
    const data = await conversationService.demoteGroupAdmin(
      req.params.id,
      req.user.id,
      req.body.userId
    );
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

async function updateConversation(req, res, next) {
  try {
    const { pinned, muted, archived } = req.body;

    const data = await conversationService.updateConversationSettings(
      req.params.id,
      req.user.id,
      { pinned, muted, archived }
    );

    res.json({
      success: true,
      data,
    });
  } catch (error) {
    next(error);
  }
}

async function deleteConversation(req, res, next) {
  try {
    res.status(501).json({
      success: false,
      message: "Delete conversation endpoint not implemented yet",
    });
  } catch (error) {
    next(error);
  }
}

async function searchConversations(req, res, next) {
  try {
    const data = await conversationService.searchConversations(
      req.user.id,
      req.query.q
    );

    res.json({
      success: true,
      data,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  listConversations,
  createPrivateConversation,
  createGroupConversation,
  getConversation,
  addGroupMember,
  removeGroupMember,
  promoteGroupAdmin,
  demoteGroupAdmin,
  updateConversation,
  deleteConversation,
  searchConversations,
};