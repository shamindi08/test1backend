const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema({
    title: { type: String, required: true },
    description: { type: String, required: true },
    date: { type: Date, required: true },
    time: { type: String, required: true },
    location: { type: String, required: true },
    locationUrl: { type: String },
    cordinates : {
        latitude: { type: Number },
        longitude: { type: Number }
    },
    eventstatus: { type: String, enum: ['upcoming', 'ongoing', 'completed'], default: 'upcoming' },
    organizer: { type: String, required: true },
    attendees: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    image: { type: String },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    feedbacks : [{
        userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },      
        comment: { type: String, required: true },
        type: { type: String, enum: ['positive','neutral', 'negative'], required: true },
    }]
        

});

const Event = mongoose.model('Event', eventSchema);
module.exports = Event;
