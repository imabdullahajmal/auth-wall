import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { OAuth2Client } from 'google-auth-library';
import User from '../models/User.js';
import { generateToken } from '../utils/jwt.js';

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);


export const register = async (req, res) => {
    try {
        const { fullName, email, password } = req.body;

        if (!fullName || !email || !password) {
            return res.status(400).json({ message: 'All fields are required' });
        }

        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({ message: 'Invalid email format' });
        }

        if (password.length < 6) {
            return res.status(400).json({ message: 'Password must be at least 6 characters long' });
        }

        if (typeof email !== 'string') {
            return res.status(400).json({ message: 'Invalid email format' });
        }

        const userExists = await User.findOne({ email: { $eq: email } });
        if (userExists) {
            return res.status(400).json({ message: 'User already exists. Please login instead.' });
        }

        // Hash password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Create user
        const user = await User.create({
            fullName: fullName.trim(),
            email: email.toLowerCase().trim(),
            password: hashedPassword,
            authProvider: 'email',
        });

        // Generate token
        const token = generateToken(user._id);

        // Return user data and token (exclude password)
        res.status(201).json({
            _id: user._id,
            fullName: user.fullName,
            email: user.email,
            token,
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ message: 'Please provide email and password' });
        }

        // Prevent NoSQL injection: ensure email is a string
        if (typeof email !== 'string') {
            return res.status(400).json({ message: 'Invalid email format' });
        }

        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({ message: 'Invalid email format' });
        }

        // Normalize email to match stored format (lowercase)
        const normalizedEmail = email.toLowerCase().trim();

        const user = await User.findOne({ email: { $eq: normalizedEmail } });
        if (!user) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        // Reject login for Google OAuth accounts (they have no password set)
        if (user.authProvider === 'google') {
            return res.status(401).json({ message: 'This account uses Google Sign-In. Please sign in with Google.' });
        }

        // Ensure user has a password before comparing
        if (!user.password) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        const isPasswordCorrect = await bcrypt.compare(password, user.password);
        if (!isPasswordCorrect) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        const token = generateToken(user._id);

        res.status(200).json({
            _id: user._id,
            fullName: user.fullName,
            email: user.email,
            token,
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};


export const googleAuth = async (req, res) => {
    try {
        const { id_token } = req.body;

        if (!id_token) {
            return res.status(400).json({ message: 'Google ID token is required' });
        }

        if (typeof id_token !== 'string') {
            return res.status(400).json({ message: 'Invalid token format' });
        }

        // Verify the Google ID token server-side
        let ticket;
        try {
            ticket = await googleClient.verifyIdToken({
                idToken: id_token,
                audience: process.env.GOOGLE_CLIENT_ID,
            });
        } catch (verifyError) {
            return res.status(401).json({ message: 'Invalid Google token' });
        }

        const payload = ticket.getPayload();

        //LOG
        console.log(`${payload.email} attempted to log in\x1b[0m`)
        if (!payload || !payload.email) {
            return res.status(401).json({ message: 'Invalid Google token payload' });
        }

        // Ensure the email is verified by Google
        if (!payload.email_verified) {
            return res.status(401).json({ message: 'Google email not verified' });
        }


        const email = payload.email.toLowerCase().trim();
        const fullName = payload.name;

        let user = await User.findOne({ email: { $eq: email } });

        if (user) {
            const token = generateToken(user._id);
            console.log(`\x1b[32m${payload.email} logged in successfully!\x1b[0m`);
            return res.status(200).json({
                _id: user._id,
                fullName: user.fullName,
                email: user.email,
                token,
            });
        } else {
            user = await User.create({
                fullName: fullName.trim(),
                email,
                authProvider: 'google',
            });

            const token = generateToken(user._id);
            res.status(201).json({
                _id: user._id,
                fullName: user.fullName,
                email: user.email,
                token,
            });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const getMe = async (req, res) => {
    try {
        const user = await User.findById(req.user._id).select('-password');
        
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        res.status(200).json(user);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};