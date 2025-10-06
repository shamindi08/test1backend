const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');
const { startEventStatusScheduler } = require('./services/eventSchedulerService');
const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true })); // For form data

dotenv.config();
// Serve static files (uploaded files)
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Connect to MongoDB
mongoose
    .connect(process.env.MONGO_URI, {
        useNewUrlParser: true,
        useUnifiedTopology: true,
    })
    .then(() => console.info("MongoDB connected"))
    .catch((err) => console.error(err));

// Import routes
const userRoutes = require('./routes/userRoutes');
const eventRoutes = require('./routes/eventRoutes');
const emailRoutes = require('./routes/emailRoutes');
const uploadRoutes = require('./routes/uploadRoutes');
const feedbackRoutes = require('./routes/feedbackRoutes'); 

// Use routes
app.use('/api/users', userRoutes);  
app.use('/api/events', eventRoutes);
app.use('/api/emails', emailRoutes);
app.use('/api/uploads', uploadRoutes);
app.use('/api/feedbacks', feedbackRoutes);

// Server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  
  // Start the event status scheduler
  startEventStatusScheduler();
});