const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/userModel');
const jwt = require('jsonwebtoken');

// Register a new user
const registerUser = async (req, res) => {
    const { fName, lName, email, password, phone } = req.body;

    try {
        // Input validation
        if (!fName || !lName || !email || !password || !phone) {
            return res.status(400).json({ message: 'All fields are required' });
        }

        // Email format validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({ message: 'Invalid email format' });
        }

        // Password strength validation
        if (password.length < 6) {
            return res.status(400).json({ message: 'Password must be at least 6 characters long' });
        }

        // Normalize phone: strip non-digits to avoid duplicates caused by formatting
        const normalizedPhone = String(phone).replace(/\D/g, '');
        if (!normalizedPhone || normalizedPhone.length < 7) {
            return res.status(400).json({ message: 'Invalid phone number format' });
        }

        // Check existing user by email OR phone
        const existingUser = await User.findOne({ $or: [{ email }, { phone: normalizedPhone }] });
        if (existingUser) {
            if (existingUser.email === email) return res.status(400).json({ message: 'Email already in use' });
            if (existingUser.phone === normalizedPhone) return res.status(400).json({ message: 'Phone already in use' });
            return res.status(400).json({ message: 'User already exists' });
        }

        // Hash password before saving
        const saltRounds = 10;
        const hashedPassword = await bcrypt.hash(password, saltRounds);

        const newUser = new User({ 
            fName, 
            lName, 
            email, 
            password: hashedPassword, 
            phone: normalizedPhone 
        });
        
        await newUser.save();
        res.status(201).json({ message: 'User registered successfully' });
    } catch (error) {
        console.error('Registration error:', error);
        // Handle duplicate key errors gracefully (race conditions or missing pre-check)
        if (error && error.code === 11000) {
            const dupKey = error.keyValue ? Object.keys(error.keyValue)[0] : 'field';
            return res.status(400).json({ message: `${dupKey} already in use` });
        }
        res.status(500).json({ message: 'Server error' });
    }
}
// User login

// User login
const loginUser = async (req, res) => {
    const { email, password } = req.body;

    try {
        // Input validation
        if (!email || !password) {
            return res.status(400).json({ message: 'Email and password are required' });
        }

        const user = await User.findOne({ email });
        if (!user) {
            return res.status(400).json({ message: 'Invalid email or password' });
        }

        // Compare hashed password
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: 'Invalid email or password' });
        }

        // Generate JWT token
        const token = jwt.sign(
            { 
                userId: user._id, 
                email: user.email
            },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.status(200).json({ 
            message: 'Login successful', 
            token: token,
            id: user._id,
            fName: user.fName,
            lName: user.lName
            
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ message: 'Server error' });
    }
}

// Get user profile
const getUserProfile = async (req, res) => {        
    const userId = req.params.id;

    try {
        const user = await User.findById(userId).select('-password');
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        res.status(200).json(user);
    } catch (error) {
        console.error('Profile retrieval error:', error);
        res.status(500).json({ message: 'Server error' });
    }
}

//get all users
const getAllUsers = async (req, res) => {
    try {
        const users = await User.find().select('-password');
        res.status(200).json(users);
    } catch (error) {
        console.error('Error retrieving users:', error);
        res.status(500).json({ message: 'Server error' });
    }
}

// Update user
const updateUser = async (req, res) => {
    const userId = req.params.id;
    const { fName, lName, email, phone, currentPassword, newPassword } = req.body;

    try {
        // Check if user exists
        const existingUser = await User.findById(userId);
        if (!existingUser) {
            return res.status(404).json({ message: 'User not found' });
        }

        // Validate email format if provided
        if (email) {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(email)) {
                return res.status(400).json({ message: 'Invalid email format' });
            }

            // Check if email is already taken by another user
            const emailExists = await User.findOne({ email, _id: { $ne: userId } });
            if (emailExists) {
                return res.status(400).json({ message: 'Email already in use' });
            }
        }

        // Validate and normalize phone number if provided
        let normalizedPhone;
        if (phone) {
            normalizedPhone = String(phone).replace(/\D/g, '');
            if (!normalizedPhone || normalizedPhone.length < 7) {
                return res.status(400).json({ message: 'Invalid phone number format' });
            }

            // Check if phone is already taken by another user
            const phoneExists = await User.findOne({ phone: normalizedPhone, _id: { $ne: userId } });
            if (phoneExists) {
                return res.status(400).json({ message: 'Phone already in use' });
            }
        }

        const updateData = {};

        // Name, Email, Phone
        if (fName) updateData.fName = fName;
        if (lName) updateData.lName = lName;
        if (email) updateData.email = email;
    if (phone) updateData.phone = normalizedPhone;

        // Handle password change
        if (currentPassword || newPassword) {
            if (!currentPassword || !newPassword) {
                return res.status(400).json({ message: 'Both current and new passwords are required to change the password.' });
            }

            // Check current password
            const isMatch = await bcrypt.compare(currentPassword, existingUser.password);
            if (!isMatch) {
                return res.status(400).json({ message: 'Current password is incorrect' });
            }

            // Validate new password
            if (newPassword.length < 6) {
                return res.status(400).json({ message: 'New password must be at least 6 characters long' });
            }

            // Hash new password
            const saltRounds = 10;
            updateData.password = await bcrypt.hash(newPassword, saltRounds);
        }

        // Update user
        const updatedUser = await User.findByIdAndUpdate(
            userId,
            updateData,
            { new: true, runValidators: true }
        ).select('-password');

        res.status(200).json({
            message: 'User updated successfully',
            user: updatedUser
        });
    } catch (error) {
        console.error('Update error:', error);
        if (error && error.code === 11000) {
            const dupKey = error.keyValue ? Object.keys(error.keyValue)[0] : 'field';
            return res.status(400).json({ message: `${dupKey} already in use` });
        }
        res.status(500).json({ message: 'Server error' });
    }
};



module.exports = {
    registerUser,
    loginUser,
    getUserProfile,
    getAllUsers,
    updateUser
};

