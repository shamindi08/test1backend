const express = require('express');
const router = express.Router();
const { sendSingleInvitation, sendBulkInvitations ,sendEmailToAttendees} = require('../controllers/emailController');

// Send single invitation
router.post('/send-invitation', sendSingleInvitation);

// Send bulk invitations
router.post('/send-bulk-invitations', sendBulkInvitations);

//send email to attendees
router.post('/send-email-to-attendees/:eventId', sendEmailToAttendees);
module.exports = router;