const express = require('express');
const router = express.Router();
const {
    createFeedback,
    getFeedbacksByEvent,
    getFeedbacksByUser,
    getFeedbackById,
    updateFeedback,
    deleteFeedback,
    getFeedbackStatistics
} = require('../controllers/feedbackController');

// Create feedback for any event
router.post('/create', createFeedback);

// Get feedbacks for specific event
router.get('/event/:eventId', getFeedbacksByEvent);

// Get feedbacks by specific user
router.get('/user/:userId', getFeedbacksByUser);

// Get single feedback by ID
router.get('/:id', getFeedbackById);

// Get overall statistics
router.get('/stats/all', getFeedbackStatistics);

// Update feedback
router.put('/:id', updateFeedback);

// Delete feedback
router.delete('/:id', deleteFeedback);

module.exports = router;
