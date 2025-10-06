const express = require('express');
const { createEvent, getAllEvents, getEventById, getEventsByUserId, updateEvent, deleteEvent ,inputCordinates, updateEventStatus, attendEvent , cancelEventAttendance, manualUpdateEventStatuses} = require('../controllers/eventController');
const router = express.Router();

router.post('/createEvent', createEvent);
router.get('/getAllEvents', getAllEvents);
router.get('/getEventById/:id', getEventById);
router.get('/getEventsByUserId/:userId', getEventsByUserId);
router.put('/updateEvent/:id', updateEvent);
router.delete('/deleteEvent/:id', deleteEvent);

router.post('/inputCordinates/:id', inputCordinates);
router.put('/updateEventStatus/:id', updateEventStatus);
router.post('/attendEvent/:id', attendEvent);
router.post('/cancelEventAttendance/:id', cancelEventAttendance);
router.post('/updateStatuses', manualUpdateEventStatuses);

module.exports = router;