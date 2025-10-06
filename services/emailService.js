const nodemailer = require('nodemailer');

// Create transporter - Fix: Use createTransport instead of createTransporter
const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: process.env.EMAIL_PORT,
    secure: false, // true for 465, false for other ports
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

// Send event invitation email
const sendEventInvitation = async (recipientEmail, eventDetails) => {
    try {
        const mailOptions = {
            from: `"Event Management System" <${process.env.EMAIL_USER}>`, // Custom display name
            to: recipientEmail,
            subject: `Invitation: ${eventDetails.title}`,
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <h2 style="color: #333;">You're Invited!</h2>
                    <div style="background-color: #f9f9f9; padding: 20px; border-radius: 8px;">
                        <h3 style="color: #2c3e50;">${eventDetails.title}</h3>
                        <p><strong>Description:</strong> ${eventDetails.description}</p>
                        <p><strong>Date:</strong> ${eventDetails.date}</p>
                        <p><strong>Time:</strong> ${eventDetails.time}</p>
                        <p><strong>Location:</strong> ${eventDetails.location}</p>
                        <p><strong>Organizer:</strong> ${eventDetails.organizer}</p>
                    </div>
                    <p style="margin-top: 20px;">We hope to see you there!</p>
                    <p style="color: #666; font-size: 12px;">This is an automated message. Please do not reply.</p>
                </div>
            `
        };

        const info = await transporter.sendMail(mailOptions);
        console.log('Email sent successfully:', info.messageId);
        return { success: true, messageId: info.messageId };
    } catch (error) {
        console.error('Error sending email:', error);
        return { success: false, error: error.message };
    }
};

// Send bulk emails
const sendBulkEmails = async (emails, eventDetails) => {
    try {
        const results = [];
        
        for (const email of emails) {
            const result = await sendEventInvitation(email, eventDetails);
            results.push({ email, ...result });
        }
        
        return results;
    } catch (error) {
        console.error('Error sending bulk emails:', error);
        throw error;
    }
};

module.exports = {
    sendEventInvitation,
    sendBulkEmails
};