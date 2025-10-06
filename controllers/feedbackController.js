const Feedback = require('../models/feedbackModel');
const Event = require('../models/eventModel');
const User = require('../models/userModel');
const mongoose = require('mongoose');

// Create new feedback
const createFeedback = async (req, res) => {
    try {
        // Debug: Log the request body
        console.log('Request body:', req.body);
        console.log('Content-Type:', req.headers['content-type']);

        // Check if req.body exists
        if (!req.body || Object.keys(req.body).length === 0) {
            return res.status(400).json({ 
                message: 'Request body is empty or invalid. Please send JSON data.' 
            });
        }

        const { userId, eventId, comment, type, rating, isAnonymous } = req.body;

        // Validate required fields
        if (!userId || !eventId || !comment || !type || !rating) {
            return res.status(400).json({ 
                message: 'User ID, Event ID, comment, type, and rating are required',
                received: { userId, eventId, comment, type, rating }
            });
        }

        // Validate rating
        if (rating < 1 || rating > 5) {
            return res.status(400).json({ message: 'Rating must be between 1 and 5' });
        }

        // Validate feedback type
        const validTypes = ['positive', 'neutral', 'negative'];
        if (!validTypes.includes(type)) {
            return res.status(400).json({ message: 'Invalid feedback type. Must be positive, neutral, or negative' });
        }

        // Check if user exists
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        // Check if event exists
        const event = await Event.findById(eventId);
        if (!event) {
            return res.status(404).json({ message: 'Event not found' });
        }

        // Check if user attended the event
        if (!event.attendees.includes(userId)) {
            return res.status(400).json({ message: 'Only attendees can provide feedback for this event' });
        }

        // Check if feedback already exists
        const existingFeedback = await Feedback.findOne({ userId, eventId });
        if (existingFeedback) {
            return res.status(400).json({ message: 'You have already provided feedback for this event' });
        }

        // Create new feedback
        const newFeedback = new Feedback({
            userId,
            eventId,
            comment: comment.trim(),
            type,
            rating,
            isAnonymous: isAnonymous || false
        });

        await newFeedback.save();

        // Populate user and event details
        const populatedFeedback = await Feedback.findById(newFeedback._id)
            .populate('userId', 'fName lName email')
            .populate('eventId', 'title date location');

        res.status(201).json({
            message: 'Feedback created successfully',
            feedback: populatedFeedback
        });
    } catch (error) {
        console.error('Error creating feedback:', error);
        res.status(500).json({ 
            message: 'Server error',
            error: error.message 
        });
    }
};

// Get all feedbacks for an event
const getFeedbacksByEvent = async (req, res) => {
    const { eventId } = req.params;
    const { page = 1, limit = 10, type, rating } = req.query;

    try {
        const event = await Event.findById(eventId);
        if (!event) {
            return res.status(404).json({ message: 'Event not found' });
        }

        // Build filter
        const filter = { eventId, status: 'active' };
        if (type) filter.type = type;
        if (rating) filter.rating = parseInt(rating);

        // Get feedbacks with pagination
        const feedbacks = await Feedback.find(filter)
            .populate('userId', 'fName lName email')
            .populate('eventId', 'title date location')
            .sort({ createdAt: -1 })
            .limit(limit * 1)
            .skip((page - 1) * limit);

        const total = await Feedback.countDocuments(filter);

        // Calculate statistics
        const stats = await Feedback.aggregate([
            { $match: { eventId: new mongoose.Types.ObjectId(eventId), status: 'active' } },
            {
                $group: {
                    _id: null,
                    totalFeedbacks: { $sum: 1 },
                    averageRating: { $avg: '$rating' },
                    positiveCount: { $sum: { $cond: [{ $eq: ['$type', 'positive'] }, 1, 0] } },
                    neutralCount: { $sum: { $cond: [{ $eq: ['$type', 'neutral'] }, 1, 0] } },
                    negativeCount: { $sum: { $cond: [{ $eq: ['$type', 'negative'] }, 1, 0] } }
                }
            }
        ]);

        res.status(200).json({
            message: 'Event feedbacks retrieved successfully',
            eventTitle: event.title,
            feedbacks,
            pagination: {
                currentPage: parseInt(page),
                totalPages: Math.ceil(total / limit),
                totalFeedbacks: total,
                limit: parseInt(limit)
            },
            statistics: stats[0] || {
                totalFeedbacks: 0,
                averageRating: 0,
                positiveCount: 0,
                neutralCount: 0,
                negativeCount: 0
            }
        });
    } catch (error) {
        console.error('Error fetching event feedbacks:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// Get all feedbacks by user
const getFeedbacksByUser = async (req, res) => {
    const { userId } = req.params;
    const { page = 1, limit = 10 } = req.query;

    try {
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        const feedbacks = await Feedback.find({ userId, status: 'active' })
            .populate('eventId', 'title date location')
            .sort({ createdAt: -1 })
            .limit(limit * 1)
            .skip((page - 1) * limit);

        const total = await Feedback.countDocuments({ userId, status: 'active' });

        res.status(200).json({
            message: 'User feedbacks retrieved successfully',
            userName: `${user.fName} ${user.lName}`,
            feedbacks,
            pagination: {
                currentPage: parseInt(page),
                totalPages: Math.ceil(total / limit),
                totalFeedbacks: total,
                limit: parseInt(limit)
            }
        });
    } catch (error) {
        console.error('Error fetching user feedbacks:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// Get single feedback
const getFeedbackById = async (req, res) => {
    const { id } = req.params;

    try {
        const feedback = await Feedback.findById(id)
            .populate('userId', 'fName lName email')
            .populate('eventId', 'title date location');

        if (!feedback) {
            return res.status(404).json({ message: 'Feedback not found' });
        }

        res.status(200).json({
            message: 'Feedback retrieved successfully',
            feedback
        });
    } catch (error) {
        console.error('Error fetching feedback:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// Update feedback
const updateFeedback = async (req, res) => {
    const { id } = req.params;
    const { comment, type, rating, isAnonymous } = req.body;

    try {
        const feedback = await Feedback.findById(id);
        if (!feedback) {
            return res.status(404).json({ message: 'Feedback not found' });
        }

        // Update fields
        if (comment) feedback.comment = comment.trim();
        if (type) {
            const validTypes = ['positive', 'neutral', 'negative'];
            if (!validTypes.includes(type)) {
                return res.status(400).json({ message: 'Invalid feedback type' });
            }
            feedback.type = type;
        }
        if (rating) {
            if (rating < 1 || rating > 5) {
                return res.status(400).json({ message: 'Rating must be between 1 and 5' });
            }
            feedback.rating = rating;
        }
        if (isAnonymous !== undefined) feedback.isAnonymous = isAnonymous;

        await feedback.save();

        const updatedFeedback = await Feedback.findById(id)
            .populate('userId', 'fName lName email')
            .populate('eventId', 'title date location');

        res.status(200).json({
            message: 'Feedback updated successfully',
            feedback: updatedFeedback
        });
    } catch (error) {
        console.error('Error updating feedback:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// Delete feedback
const deleteFeedback = async (req, res) => {
    const { id } = req.params;

    try {
        const feedback = await Feedback.findById(id);
        if (!feedback) {
            return res.status(404).json({ message: 'Feedback not found' });
        }

        await Feedback.findByIdAndDelete(id);

        res.status(200).json({
            message: 'Feedback deleted successfully'
        });
    } catch (error) {
        console.error('Error deleting feedback:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// Get feedback statistics for all events
const getFeedbackStatistics = async (req, res) => {
    try {
        const stats = await Feedback.aggregate([
            { $match: { status: 'active' } },
            {
                $group: {
                    _id: null,
                    totalFeedbacks: { $sum: 1 },
                    averageRating: { $avg: '$rating' },
                    positiveCount: { $sum: { $cond: [{ $eq: ['$type', 'positive'] }, 1, 0] } },
                    neutralCount: { $sum: { $cond: [{ $eq: ['$type', 'neutral'] }, 1, 0] } },
                    negativeCount: { $sum: { $cond: [{ $eq: ['$type', 'negative'] }, 1, 0] } }
                }
            }
        ]);

        res.status(200).json({
            message: 'Overall feedback statistics retrieved successfully',
            statistics: stats[0] || {
                totalFeedbacks: 0,
                averageRating: 0,
                positiveCount: 0,
                neutralCount: 0,
                negativeCount: 0
            }
        });
    } catch (error) {
        console.error('Error fetching feedback statistics:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

module.exports = {
    createFeedback,
    getFeedbacksByEvent,
    getFeedbacksByUser,
    getFeedbackById,
    updateFeedback,
    deleteFeedback,
    getFeedbackStatistics
};