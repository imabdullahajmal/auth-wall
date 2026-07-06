import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import User from '../models/User.js';
import { generateToken } from '../utils/jwt.js';


export const register = async (req, res) => {
    try {
        const { fullName, email, password } = req.body;

        const userExists = await User.findOne({ email });
        if (userExists) {
            if (userExists.authProvider === 'google') {
                const salt = await bcrypt.genSalt(10);
                const hashedPassword = await bcrypt.hash(password, salt);

                userExists.password = hashedPassword;
                userExists.authProvider = 'email';
                await userExists.save();

                const token = generateToken(userExists._id);

                return res.status(200).json({
                    _id: userExists._id,
                    fullName: userExists.fullName,
                    email: userExists.email,
                    token,
                });
            }
            
            // User exists with a password, return error
            return res.status(400).json({ message: 'User already exists. Please login instead.' });
        }

        // Hash password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Create user
        const user = await User.create({
            fullName,
            email,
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

        const user = await User.findOne({ email });
        if (!user) {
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
        const { email, fullName, image } = req.body;

        let user = await User.findOne({ email });

        if (user) {
            const token = generateToken(user._id);
            return res.status(200).json({
                _id: user._id,
                fullName: user.fullName,
                email: user.email,
                token,
            });
        } else {
            const randomPassword = crypto.randomBytes(32).toString('hex');
            const salt = await bcrypt.genSalt(10);
            const hashedPassword = await bcrypt.hash(randomPassword, salt);

            user = await User.create({
                fullName,
                email,
                password: hashedPassword,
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