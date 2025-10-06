const mongoose = require('mongoose');

const feedbackSchema = new mongoose.Schema({
    userId: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'User', 
        required: true 
    },
    eventId: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'Event', 
        required: true 
    },
    comment: { 
        type: String, 
        required: true,
        trim: true,
        maxlength: 500
    },
    type: { 
        type: String, 
        enum: ['positive', 'neutral', 'negative'], 
        required: true 
    },
    rating: {
        type: Number,
        min: 1,
        max: 5,
        required: true
    },
    isAnonymous: {
        type: Boolean,
        default: false
    },
    status: {
        type: String,
        enum: ['active', 'hidden', 'flagged'],
        default: 'active'
    }
}, {
    timestamps: true
});

// Compound index to ensure one feedback per user per event
feedbackSchema.index({ userId: 1, eventId: 1 }, { unique: true });

const Feedback = mongoose.model('Feedback', feedbackSchema);

module.exports = Feedback;