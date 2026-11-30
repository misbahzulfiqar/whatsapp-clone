const express = require("express");
const uploadController = require("../controllers/upload.controller");
const { uploadMiddleware } = require("../middleware/upload.middleware");
const { requireAuth } = require("../middleware/auth.middleware");

const router = express.Router();

router.use(requireAuth);

router.post("/", (req, res, next) => {
  uploadMiddleware(req, res, (err) => {
    if (err) {
      return res.status(err.statusCode || 400).json({
        success: false,
        message: err.message || "Upload failed",
      });
    }
    return uploadController.uploadFile(req, res, next);
  });
});

router.get("/:type/:filename", uploadController.getFile);
router.delete("/:id", uploadController.deleteFile);

module.exports = router;
