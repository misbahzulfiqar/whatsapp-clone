const path = require("path");
const { put } = require("@vercel/blob");
const { getAttachmentType, uploadsRoot } = require("../middleware/upload.middleware");

async function saveToBlob(file, type) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    const error = new Error(
      "Photo storage is not connected. Create a Blob store in the Vercel project, then upload again."
    );
    error.statusCode = 500;
    throw error;
  }

  const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_");
  const blob = await put(`${type}/${Date.now()}-${safeName}`, file.buffer, {
    access: "public",
    contentType: file.mimetype,
    addRandomSuffix: true,
  });

  return blob.url;
}

async function uploadFile(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "No file uploaded",
      });
    }

    const type = getAttachmentType(req.file.mimetype);
    const url = req.file.buffer
      ? await saveToBlob(req.file, type)
      : `/uploads/${type}/${req.file.filename}`;

    res.status(201).json({
      success: true,
      data: {
        type,
        url,
        fileName: req.file.originalname,
        mimeType: req.file.mimetype,
        size: req.file.size,
      },
    });
  } catch (error) {
    next(error);
  }
}

async function getFile(req, res, next) {
  try {
    const { type, filename } = req.params;
    const allowedTypes = new Set(["image", "document", "video"]);

    if (!allowedTypes.has(type)) {
      return res.status(400).json({
        success: false,
        message: "Invalid file type",
      });
    }

    const filePath = path.join(uploadsRoot, type, filename);
    return res.sendFile(filePath, (err) => {
      if (err) {
        next(err);
      }
    });
  } catch (error) {
    next(error);
  }
}

async function deleteFile(req, res, next) {
  try {
    res.status(501).json({
      success: false,
      message: "Delete upload endpoint not implemented yet",
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  uploadFile,
  getFile,
  deleteFile,
};
