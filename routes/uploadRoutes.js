const express = require('express');
const router = express.Router();
const {
    imageUpload,
    documentUpload,
    uploadSingleImage,
    uploadMultipleImages,
    uploadDocument,
    deleteFile,
    getFileInfo,
    handleUploadError
} = require('../controllers/uploadController');

// Image upload routes
router.post('/image', imageUpload.single('image'), uploadSingleImage);
router.post('/images', imageUpload.array('images', 5), uploadMultipleImages);

// Document upload routes
router.post('/document', documentUpload.single('document'), uploadDocument);

// File management routes
router.delete('/:type/:filename', deleteFile);
router.get('/info/:type/:filename', getFileInfo);

// Error handling middleware
router.use(handleUploadError);

module.exports = router;