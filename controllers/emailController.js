const { sendEventInvitation, sendBulkEmails } = require('../services/emailService');
const Event = require('../models/eventModel');

// Send event invitation to single email
const sendSingleInvitation = async (req, res) => {
    const { eventId, email } = req.body;

    try {
        if (!eventId || !email) {
            return res.status(400).json({ message: 'Event ID and email are required' });
        }

        // Get event details
        const event = await Event.findById(eventId);
        if (!event) {
            return res.status(404).json({ message: 'Event not found' });
        }

        // Send email
        const result = await sendEventInvitation(email, event);
        
        if (result.success) {
            res.status(200).json({ message: 'Invitation sent successfully', messageId: result.messageId });
        } else {
            res.status(500).json({ message: 'Failed to send invitation', error: result.error });
        }
    } catch (error) {
        console.error('Error sending invitation:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// Send event invitations to multiple emails
const sendBulkInvitations = async (req, res) => {
    const { eventId, emails } = req.body;

    try {
        if (!eventId || !emails || !Array.isArray(emails)) {
            return res.status(400).json({ message: 'Event ID and emails array are required' });
        }

        // Get event details
        const event = await Event.findById(eventId);
        if (!event) {
            return res.status(404).json({ message: 'Event not found' });
        }

        // Send bulk emails
        const results = await sendBulkEmails(emails, event);
        
        const successCount = results.filter(r => r.success).length;
        const failCount = results.filter(r => !r.success).length;

        res.status(200).json({
            message: `Invitations processed: ${successCount} sent, ${failCount} failed`,
            results: results
        });
    } catch (error) {
        console.error('Error sending bulk invitations:', error);
        res.status(500).json({ message: 'Server error' });
    }
};
//send email to attendees
const sendEmailToAttendees = async (req, res) => {
    const { eventId } = req.params;

    try {
        // Validate eventId
        if (!eventId) {
            return res.status(400).json({ message: 'Event ID is required' });
        }

        const event = await Event.findById(eventId).populate('atendees', 'email fName lName');
        if (!event) {
            return res.status(404).json({ message: 'Event not found' });
        }

        // Check if event has attendees
        if (!event.atendees || event.atendees.length === 0) {
            return res.status(404).json({ message: 'No attendees found for this event' });
        }

        // Filter out attendees without email addresses
        const validAttendees = event.atendees.filter(user => user && user.email && user.email.trim() !== '');
        
        if (validAttendees.length === 0) {
            return res.status(404).json({ message: 'No attendees with valid email addresses found' });
        }

        const emails = validAttendees.map(user => user.email);
        
        const result = await sendBulkEmails(emails, event);
        
        const successCount = result.filter(r => r.success).length;
        const failCount = result.filter(r => !r.success).length;

        res.status(200).json({ 
            message: `Emails sent to attendees: ${successCount} sent, ${failCount} failed`,
            eventTitle: event.title,
            totalAttendees: event.atendees.length,
            validEmails: emails.length,
            emailsSent: successCount,
            emailsFailed: failCount,
            results: result 
        });
    } catch (error) {
        console.error('Error sending emails to attendees:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
}

// Export functions
module.exports = {
    sendSingleInvitation,
    sendBulkInvitations,
    sendEmailToAttendees
};