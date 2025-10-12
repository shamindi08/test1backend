const mongoose = require('mongoose');
const Event = require('../models/eventModel');
const { manualUpdateEventStatuses } = require('../services/eventSchedulerService');

// Create a new event
const createEvent = async (req, res) => {
    const { title, description, date, location, locationUrl, organizer ,userId ,time,image} = req.body;

    try {
        if (!title || !description || !date || !location || !organizer || !userId || !time || !image) {
            return res.status(400).json({ message: 'All fields are required' });
        }

        const newEvent = new Event({ title, description, date, location, locationUrl, organizer, userId ,time,image});
        await newEvent.save();
        res.status(201).json({ message: 'Event created successfully', event: newEvent });
    } catch (error) {
        console.error('Error creating event:', error);
        res.status(500).json({ message: 'Server error' });
    }
}

// Get all events
const getAllEvents = async (req, res) => { 
    try {
        const events = await Event.find().populate('userId', 'fName lName email');
        res.status(200).json(events);
    } catch (error) {
        console.error('Error fetching events:', error);
        res.status(500).json({ message: 'Server error' });
    }
}
// Get event by ID
const getEventById = async (req, res) => {
    const { id } = req.params;

    try {
        const event = await Event.findById(id).populate('userId', 'fName lName email');
        if (!event) {
            return res.status(404).json({ message: 'Event not found' });
        }
        res.status(200).json(event);
    } catch (error) {
        console.error('Error fetching event:', error);
        res.status(500).json({ message: 'Server error' });
    }
}
// Get events by user ID
const getEventsByUserId = async (req, res) => {
    const { userId } = req.params;

    try {
        const events = await Event.find({ userId }).populate('userId', 'fName lName email');
        if (events.length === 0) {
            return res.status(404).json({ message: 'No events found for this user' });
        }
        res.status(200).json(events);
    } catch (error) {
        console.error('Error fetching user events:', error);
        res.status(500).json({ message: 'Server error' });
    }
}
// Update an event
const updateEvent = async (req, res) => {
    const { id } = req.params;
    const { title, description, date, location, locationUrl, organizer, time } = req.body;

    try {
        const event = await Event.findById(id);
        if (!event) {
            return res.status(404).json({ message: 'Event not found' });
        }
        event.title = title || event.title;
        event.description = description || event.description;
        event.date = date || event.date;
        event.location = location || event.location;
        event.locationUrl = locationUrl || event.locationUrl;
        event.organizer = organizer || event.organizer;
        event.time = time || event.time;
        await event.save(); 
        res.status(200).json({ message: 'Event updated successfully', event });
    } catch (error) {
        console.error('Error updating event:', error);
        res.status(500).json({ message: 'Server error' });
    }
}
// Delete an event
const deleteEvent = async (req, res) => {   
    const { id } = req.params;

    try {
        const event = await Event.findByIdAndDelete(id);
        if (!event) {
            return res.status(404).json({ message: 'Event not found' });
        }
        res.status(200).json({ message: 'Event deleted successfully' });
    } catch (error) {
        console.error('Error deleting event:', error);
        res.status(500).json({ message: 'Server error' });
    }
}
//input cordinates
const inputCordinates = async (req, res) => {
    const { id } = req.params;
    const { latitude, longitude } = req.body;

    try {
        const event = await Event.findById(id);
        if (!event) {       
            return res.status(404).json({ message: 'Event not found' });
        }
        event.cordinates = { latitude, longitude };
        await event.save();
        res.status(200).json({ message: 'Coordinates updated successfully', event });
    } catch (error) {
        console.error('Error updating coordinates:', error);
        res.status(500).json({ message: 'Server error' });
    }
}   

//update event status
const updateEventStatus = async (req, res) => {
    const { id } = req.params;
    const { eventstatus } = req.body;

    try {
        const event = await Event.findById(id);
        if (!event) {
            return res.status(404).json({ message: 'Event not found' });
        }
        event.eventstatus = eventstatus || event.eventstatus;
        await event.save();
        res.status(200).json({ message: 'Event status updated successfully', event });
    } catch (error) {
        console.error('Error updating event status:', error);
        res.status(500).json({ message: 'Server error' });
    }
}

//attend event
const attendEvent = async (req, res) => {
    const { id } = req.params;
    const { userId } = req.body;

    try {
        // Validate userId
        if (!userId) {
            return res.status(400).json({ message: 'User ID is required' });
        }

        // Check if user exists (optional but recommended)
        const User = require('../models/userModel');
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        const event = await Event.findById(id);
        if (!event) {
            return res.status(404).json({ message: 'Event not found' });
        }

        // Check if event status allows registration
        if (event.eventstatus === 'ongoing') {
            return res.status(400).json({ message: 'Cannot join event - event is already ongoing' });
        }

        if (event.eventstatus === 'completed') {
            return res.status(400).json({ message: 'Cannot join event - event has already completed' });
        }

        // Check if registration is at least 1 day before event
        const now = new Date();
        const eventDate = new Date(event.date);
        const [hours, minutes] = event.time.split(':').map(Number);
        eventDate.setHours(hours, minutes, 0, 0);
        
        const timeDifference = eventDate.getTime() - now.getTime();
        const dayInMilliseconds = 24 * 60 * 60 * 1000; // 24 hours in milliseconds
        
        if (timeDifference < dayInMilliseconds) {
            return res.status(400).json({ 
                message: 'Cannot join event - registration must be at least 1 day before the event starts' 
            });
        }

        if (event.attendees.includes(userId)) {
            return res.status(400).json({ message: 'User already attending this event' });
        }

        event.attendees.push(userId);
        await event.save();
        
        res.status(200).json({ 
            message: 'User successfully registered for event', 
            event: event,
            attendeeCount: event.attendees.length 
        });
    } catch (error) {
        console.error('Error adding user to event attendees:', error);
        res.status(500).json({ message: 'Server error' });
    }
}
//cancel event attendance
const cancelEventAttendance = async (req, res) => {
    const { id } = req.params;
    const { userId } = req.body;

    try {
        // Validate userId
        if (!userId) {
            return res.status(400).json({ message: 'User ID is required' });
        }

        const event = await Event.findById(id);
        if (!event) {
            return res.status(404).json({ message: 'Event not found' });
        }

        if (!event.attendees.includes(userId)) {
            return res.status(400).json({ message: 'User not attending this event' });
        }

        event.attendees = event.attendees.filter(attendee => attendee.toString() !== userId);
        await event.save();
        
        res.status(200).json({ 
            message: 'User successfully removed from event attendees', 
            event: event,
            attendeeCount: event.attendees.length 
        });
    } catch (error) {
        console.error('Error removing user from event attendees:', error);
        res.status(500).json({ message: 'Server error' });
    }
}


module.exports = {
    createEvent,
    getAllEvents,
    getEventById,
    getEventsByUserId,
    updateEvent,
    deleteEvent,
    inputCordinates,
    updateEventStatus,
    attendEvent,
    cancelEventAttendance,
    manualUpdateEventStatuses
};

