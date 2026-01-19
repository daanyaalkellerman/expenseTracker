"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getProfile = exports.login = exports.register = void 0;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const connection_1 = require("../database/connection");
const register = async (req, res) => {
    try {
        const { name, email, password } = req.body;
        // Check if user exists
        const existingUser = await (0, connection_1.db)('users').where({ email }).first();
        if (existingUser) {
            return res.status(400).json({ error: 'User already exists' });
        }
        // Hash password
        const salt = await bcryptjs_1.default.genSalt(10);
        const hashedPassword = await bcryptjs_1.default.hash(password, salt);
        // Create user
        const [userId] = await (0, connection_1.db)('users').insert({
            name,
            email,
            password: hashedPassword,
            created_at: new Date()
        });
        // Generate token
        const token = jsonwebtoken_1.default.sign({ id: userId, email }, process.env.JWT_SECRET || 'your-secret-key', { expiresIn: '7d' });
        // Return user data (excluding password)
        const user = await (0, connection_1.db)('users')
            .where({ id: userId })
            .select('id', 'name', 'email', 'created_at')
            .first();
        res.status(201).json({
            token,
            user
        });
    }
    catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ error: 'Server error' });
    }
};
exports.register = register;
const login = async (req, res) => {
    try {
        const { email, password } = req.body;
        // Find user
        const user = await (0, connection_1.db)('users').where({ email }).first();
        if (!user) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }
        // Check password
        const isValidPassword = await bcryptjs_1.default.compare(password, user.password);
        if (!isValidPassword) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }
        // Generate token
        const token = jsonwebtoken_1.default.sign({ id: user.id, email: user.email }, process.env.JWT_SECRET || 'your-secret-key', { expiresIn: '7d' });
        // Return user data (excluding password)
        const { password: _, ...userData } = user;
        res.json({
            token,
            user: userData
        });
    }
    catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Server error' });
    }
};
exports.login = login;
const getProfile = async (req, res) => {
    try {
        const user = await (0, connection_1.db)('users')
            .where({ id: req.user?.id })
            .select('id', 'name', 'email', 'created_at')
            .first();
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }
        res.json({ user });
    }
    catch (error) {
        console.error('Profile error:', error);
        res.status(500).json({ error: 'Server error' });
    }
};
exports.getProfile = getProfile;
