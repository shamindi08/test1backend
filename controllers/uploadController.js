const multer = require('multer');
const path = require('path');
const fs = require('fs');


const PORT = process.env.PORT || 5000;

// Create uploads directory if it doesn't exist
const createUploadDir = (dir) => {
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
};

// Configure storage for different types
const createStorage = (subFolder) => {
    const uploadPath = `./uploads/${subFolder}`;
    createUploadDir(uploadPath);
    
    return multer.diskStorage({
        destination: function (req, file, cb) {
            cb(null, uploadPath);
        },
        filename: function (req, file, cb) {
            // Generate unique filename: timestamp-random-originalname
            const uniqueName = Date.now() + '-' + Math.round(Math.random() * 1E9) + path.extname(file.originalname);
            cb(null, uniqueName);
        }
    });
};

// File filters
const imageFilter = (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
        cb(null, true);
    } else {
        cb(new Error('Only image files are allowed!'), false);
    }
};

const documentFilter = (req, file, cb) => {
    const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error('Only PDF and Word documents are allowed!'), false);
    }
};

// Multer configurations
const imageUpload = multer({
    storage: createStorage('images'),
    limits: {
        fileSize: 5 * 1024 * 1024, // 5MB
    },
    fileFilter: imageFilter
});

const documentUpload = multer({
    storage: createStorage('documents'),
    limits: {
        fileSize: 10 * 1024 * 1024, // 10MB
    },
    fileFilter: documentFilter
});

// Upload Controllers
const uploadSingleImage = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ 
                success: false,
                message: 'No image file uploaded' 
            });
        }

        const imageUrl = `http://localhost:${PORT}/uploads/images/${req.file.filename}`;
        
        res.status(200).json({
            success: true,
            message: 'Image uploaded successfully',
            data: {
                imageUrl: imageUrl,
                filename: req.file.filename,
                originalName: req.file.originalname,
                size: req.file.size,
                mimetype: req.file.mimetype
            }
        });
    } catch (error) {
        console.error('Error uploading image:', error);
        res.status(500).json({ 
            success: false,
            message: 'Server error during image upload',
            error: error.message 
        });
    }
};

const uploadMultipleImages = async (req, res) => {
    try {
        if (!req.files || req.files.length === 0) {
            return res.status(400).json({ 
                success: false,
                message: 'No image files uploaded' 
            });
        }

        const images = req.files.map(file => ({
            imageUrl: `/uploads/images/${file.filename}`,
            filename: file.filename,
            originalName: file.originalname,
            size: file.size,
            mimetype: file.mimetype
        }));

        res.status(200).json({
            success: true,
            message: `${req.files.length} images uploaded successfully`,
            data: {
                images: images,
                totalFiles: req.files.length
            }
        });
    } catch (error) {
        console.error('Error uploading images:', error);
        res.status(500).json({ 
            success: false,
            message: 'Server error during image upload',
            error: error.message 
        });
    }
};

const uploadDocument = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ 
                success: false,
                message: 'No document file uploaded' 
            });
        }

        const documentUrl = `/uploads/documents/${req.file.filename}`;
        
        res.status(200).json({
            success: true,
            message: 'Document uploaded successfully',
            data: {
                documentUrl: documentUrl,
                filename: req.file.filename,
                originalName: req.file.originalname,
                size: req.file.size,
                mimetype: req.file.mimetype
            }
        });
    } catch (error) {
        console.error('Error uploading document:', error);
        res.status(500).json({ 
            success: false,
            message: 'Server error during document upload',
            error: error.message 
        });
    }
};

const deleteFile = async (req, res) => {
    try {
        const { filename, type } = req.params;
        
        if (!filename || !type) {
            return res.status(400).json({ 
                success: false,
                message: 'Filename and type are required' 
            });
        }

        const filePath = path.join(__dirname, '..', 'uploads', type, filename);
        
        // Check if file exists
        if (!fs.existsSync(filePath)) {
            return res.status(404).json({ 
                success: false,
                message: 'File not found' 
            });
        }

        // Delete the file
        fs.unlinkSync(filePath);
        
        res.status(200).json({
            success: true,
            message: 'File deleted successfully',
            data: {
                deletedFile: filename,
                type: type
            }
        });
    } catch (error) {
        console.error('Error deleting file:', error);
        res.status(500).json({ 
            success: false,
            message: 'Server error during file deletion',
            error: error.message 
        });
    }
};

const getFileInfo = async (req, res) => {
    try {
        const { filename, type } = req.params;
        
        if (!filename || !type) {
            return res.status(400).json({ 
                success: false,
                message: 'Filename and type are required' 
            });
        }

        const filePath = path.join(__dirname, '..', 'uploads', type, filename);
        
        // Check if file exists
        if (!fs.existsSync(filePath)) {
            return res.status(404).json({ 
                success: false,
                message: 'File not found' 
            });
        }

        const stats = fs.statSync(filePath);
        
        res.status(200).json({
            success: true,
            message: 'File information retrieved successfully',
            data: {
                filename: filename,
                type: type,
                size: stats.size,
                created: stats.birthtime,
                modified: stats.mtime,
                fileUrl: `/uploads/${type}/${filename}`
            }
        });
    } catch (error) {
        console.error('Error getting file info:', error);
        res.status(500).json({ 
            success: false,
            message: 'Server error during file info retrieval',
            error: error.message 
        });
    }
};

// Error handling middleware for multer
const handleUploadError = (error, req, res, next) => {
    if (error instanceof multer.MulterError) {
        if (error.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({
                success: false,
                message: 'File too large',
                error: 'File size exceeds the allowed limit'
            });
        }
        if (error.code === 'LIMIT_FILE_COUNT') {
            return res.status(400).json({
                success: false,
                message: 'Too many files',
                error: 'Number of files exceeds the allowed limit'
            });
        }
        if (error.code === 'LIMIT_UNEXPECTED_FILE') {
            return res.status(400).json({
                success: false,
                message: 'Unexpected field',
                error: 'Unexpected file field'
            });
        }
    }
    
    if (error.message === 'Only image files are allowed!' || 
        error.message === 'Only PDF and Word documents are allowed!') {
        return res.status(400).json({
            success: false,
            message: 'Invalid file type',
            error: error.message
        });
    }

    return res.status(500).json({
        success: false,
        message: 'Upload error',
        error: error.message
    });
};

module.exports = {
    // Multer configurations
    imageUpload,
    documentUpload,
    
    // Controller functions
    uploadSingleImage,
    uploadMultipleImages,
    uploadDocument,
    deleteFile,
    getFileInfo,
    
    // Error handling
    handleUploadError
};