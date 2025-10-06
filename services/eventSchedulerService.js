const Event = require('../models/eventModel');
const cron = require('node-cron');

/**
 * Converts time string (HH:MM) to minutes since midnight
 * @param {string} timeStr - Time in HH:MM format
 * @returns {number} - Minutes since midnight
 */
const timeToMinutes = (timeStr) => {
    const [hours, minutes] = timeStr.split(':').map(Number);
    return hours * 60 + minutes;
};

/**
 * Combines date and time to create a proper DateTime object
 * @param {Date} eventDate - The event date
 * @param {string} eventTime - The event time in HH:MM format
 * @returns {Date} - Combined date and time
 */
const combineDateTime = (eventDate, eventTime) => {
    const date = new Date(eventDate);
    const [hours, minutes] = eventTime.split(':').map(Number);
    date.setHours(hours, minutes, 0, 0);
    return date;
};

/**
 * Updates event statuses based on current date and time
 */
const updateEventStatuses = async () => {
    try {
        const now = new Date();
        console.log(`[${now.toISOString()}] Running event status update...`);

        // Find all events that need status updates
        const events = await Event.find({
            eventstatus: { $in: ['upcoming', 'ongoing'] }
        });

        let updatedCount = 0;

        for (const event of events) {
            try {
                // Combine event date and time
                const eventStartTime = combineDateTime(event.date, event.time);
                const eventEndTime = new Date(eventStartTime.getTime() + (6 * 60 * 60 * 1000)); // Add 6 hours

                let newStatus = event.eventstatus;

                // Check if event should be marked as ongoing
                if (event.eventstatus === 'upcoming' && now >= eventStartTime) {
                    newStatus = 'ongoing';
                }
                // Check if event should be marked as completed (6 hours after start)
                else if (event.eventstatus === 'ongoing' && now >= eventEndTime) {
                    newStatus = 'completed';
                }

                // Update status if it changed
                if (newStatus !== event.eventstatus) {
                    await Event.findByIdAndUpdate(event._id, { eventstatus: newStatus });
                    updatedCount++;
                    console.log(`Updated event "${event.title}" status from "${event.eventstatus}" to "${newStatus}"`);
                }
            } catch (error) {
                console.error(`Error updating event ${event._id}:`, error);
            }
        }

        console.log(`Event status update completed. Updated ${updatedCount} events.`);
    } catch (error) {
        console.error('Error in updateEventStatuses:', error);
    }
};

/**
 * Starts the event status scheduler
 * Runs every minute to check for status updates
 */
const startEventStatusScheduler = () => {
    console.log('Starting event status scheduler...');
    
    // Run every minute
    cron.schedule('* * * * *', () => {
        updateEventStatuses();
    });

    // Also run once immediately when server starts
    updateEventStatuses();
};

/**
 * Manual function to update event statuses (can be called via API)
 */
const manualUpdateEventStatuses = async (req, res) => {
    try {
        await updateEventStatuses();
        res.status(200).json({ 
            message: 'Event statuses updated successfully',
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error('Error in manual update:', error);
        res.status(500).json({ 
            message: 'Error updating event statuses',
            error: error.message 
        });
    }
};

module.exports = {
    startEventStatusScheduler,
    updateEventStatuses,
    manualUpdateEventStatuses
};