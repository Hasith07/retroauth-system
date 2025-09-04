// server.js - Complete Node.js Authentication Backend
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const morgan = require('morgan');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'retro-auth-secret-key-2024';

// In-memory database (replace with MongoDB/PostgreSQL in production)
let users = [];
let userIdCounter = 1;

// Middleware
app.use(helmet());
app.use(cors({
    origin: ['http://localhost:3000', 'http://127.0.0.1:3000', 'http://localhost:8080'],
    credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(morgan('combined'));

// Rate limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // limit each IP to 100 requests per windowMs
    message: 'Too many requests from this IP, please try again later.'
});
app.use('/api', limiter);

// Auth rate limiting
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5, // limit each IP to 5 login attempts per 15 minutes
    message: 'Too many login attempts, please try again later.'
});

// Authentication middleware
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ message: 'Access token required' });
    }

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({ message: 'Invalid or expired token' });
        }
        req.user = user;
        next();
    });
};

// Utility function to find user by username or email
const findUser = (identifier) => {
    return users.find(user => 
        user.username === identifier || user.email === identifier
    );
};

// Utility function to create user response (without password)
const createUserResponse = (user) => {
    const { password, ...userResponse } = user;
    return userResponse;
};

// Routes

// Health check
app.get('/api/health', (req, res) => {
    res.json({ 
        status: 'online', 
        message: 'RetroAuth server is running',
        timestamp: new Date().toISOString(),
        uptime: process.uptime()
    });
});

// Register new user
app.post('/api/auth/register', authLimiter, async (req, res) => {
    try {
        const { username, email, password } = req.body;

        // Validation
        if (!username || !email || !password) {
            return res.status(400).json({ 
                message: 'Username, email, and password are required' 
            });
        }

        if (username.length < 3) {
            return res.status(400).json({ 
                message: 'Username must be at least 3 characters long' 
            });
        }

        if (password.length < 6) {
            return res.status(400).json({ 
                message: 'Password must be at least 6 characters long' 
            });
        }

        // Email validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({ message: 'Invalid email format' });
        }

        // Check if user already exists
        const existingUser = findUser(username) || findUser(email);
        if (existingUser) {
            return res.status(409).json({ 
                message: 'Username or email already exists' 
            });
        }

        // Hash password
        const saltRounds = 12;
        const hashedPassword = await bcrypt.hash(password, saltRounds);

        // Create new user
        const newUser = {
            id: userIdCounter++,
            username: username.toLowerCase().trim(),
            email: email.toLowerCase().trim(),
            password: hashedPassword,
            createdAt: new Date().toISOString(),
            lastLogin: new Date().toISOString(),
            loginCount: 1,
            isActive: true
        };

        users.push(newUser);

        // Generate JWT token
        const token = jwt.sign(
            { 
                userId: newUser.id, 
                username: newUser.username,
                email: newUser.email 
            },
            JWT_SECRET,
            { expiresIn: '7d' }
        );

        // Log registration
        console.log(`New user registered: ${newUser.username} (${newUser.email})`);

        res.status(201).json({
            message: 'User registered successfully',
            token,
            user: createUserResponse(newUser)
        });

    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ message: 'Internal server error during registration' });
    }
});

// Login user
app.post('/api/auth/login', authLimiter, async (req, res) => {
    try {
        const { username, password } = req.body;

        // Validation
        if (!username || !password) {
            return res.status(400).json({ 
                message: 'Username and password are required' 
            });
        }

        // Find user
        const user = findUser(username.toLowerCase().trim());
        if (!user) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        // Check if account is active
        if (!user.isActive) {
            return res.status(401).json({ message: 'Account is deactivated' });
        }

        // Verify password
        const isValidPassword = await bcrypt.compare(password, user.password);
        if (!isValidPassword) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        // Update login info
        user.lastLogin = new Date().toISOString();
        user.loginCount = (user.loginCount || 0) + 1;

        // Generate JWT token
        const token = jwt.sign(
            { 
                userId: user.id, 
                username: user.username,
                email: user.email 
            },
            JWT_SECRET,
            { expiresIn: '7d' }
        );

        // Log login
        console.log(`User logged in: ${user.username} (Login #${user.loginCount})`);

        res.json({
            message: 'Login successful',
            token,
            user: createUserResponse(user)
        });

    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ message: 'Internal server error during login' });
    }
});

// Verify token and get user info
app.get('/api/auth/verify', authenticateToken, (req, res) => {
    try {
        const user = users.find(u => u.id === req.user.userId);
        
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        if (!user.isActive) {
            return res.status(401).json({ message: 'Account is deactivated' });
        }

        res.json({
            message: 'Token is valid',
            user: createUserResponse(user)
        });

    } catch (error) {
        console.error('Token verification error:', error);
        res.status(500).json({ message: 'Internal server error during verification' });
    }
});

// Update user profile
app.put('/api/auth/profile', authenticateToken, async (req, res) => {
    try {
        const { email, password } = req.body;
        const userId = req.user.userId;

        // Find user
        const userIndex = users.findIndex(u => u.id === userId);
        if (userIndex === -1) {
            return res.status(404).json({ message: 'User not found' });
        }

        const user = users[userIndex];

        // Update email if provided
        if (email) {
            // Email validation
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(email)) {
                return res.status(400).json({ message: 'Invalid email format' });
            }

            // Check if email is already taken by another user
            const emailExists = users.find(u => u.email === email.toLowerCase().trim() && u.id !== userId);
            if (emailExists) {
                return res.status(409).json({ message: 'Email is already taken' });
            }

            user.email = email.toLowerCase().trim();
        }

        // Update password if provided
        if (password) {
            if (password.length < 6) {
                return res.status(400).json({ 
                    message: 'Password must be at least 6 characters long' 
                });
            }

            const saltRounds = 12;
            user.password = await bcrypt.hash(password, saltRounds);
        }

        // Update timestamp
        user.updatedAt = new Date().toISOString();

        // Log profile update
        console.log(`Profile updated for user: ${user.username}`);

        res.json({
            message: 'Profile updated successfully',
            user: createUserResponse(user)
        });

    } catch (error) {
        console.error('Profile update error:', error);
        res.status(500).json({ message: 'Internal server error during profile update' });
    }
});

// Get user stats
app.get('/api/auth/stats', authenticateToken, (req, res) => {
    try {
        const user = users.find(u => u.id === req.user.userId);
        
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        const stats = {
            totalUsers: users.length,
            userSince: user.createdAt,
            lastLogin: user.lastLogin,
            loginCount: user.loginCount || 0,
            accountAge: Math.floor((new Date() - new Date(user.createdAt)) / (1000 * 60 * 60 * 24)) // days
        };

        res.json({
            message: 'Stats retrieved successfully',
            stats
        });

    } catch (error) {
        console.error('Stats retrieval error:', error);
        res.status(500).json({ message: 'Internal server error during stats retrieval' });
    }
});

// Logout (optional - mainly for logging purposes)
app.post('/api/auth/logout', authenticateToken, (req, res) => {
    try {
        const user = users.find(u => u.id === req.user.userId);
        
        if (user) {
            console.log(`User logged out: ${user.username}`);
        }

        res.json({ message: 'Logout successful' });

    } catch (error) {
        console.error('Logout error:', error);
        res.status(500).json({ message: 'Internal server error during logout' });
    }
});

// Delete account
app.delete('/api/auth/account', authenticateToken, async (req, res) => {
    try {
        const { password } = req.body;
        const userId = req.user.userId;

        if (!password) {
            return res.status(400).json({ message: 'Password confirmation required' });
        }

        // Find user
        const userIndex = users.findIndex(u => u.id === userId);
        if (userIndex === -1) {
            return res.status(404).json({ message: 'User not found' });
        }

        const user = users[userIndex];

        // Verify password
        const isValidPassword = await bcrypt.compare(password, user.password);
        if (!isValidPassword) {
            return res.status(401).json({ message: 'Invalid password' });
        }

        // Remove user from array
        users.splice(userIndex, 1);

        // Log account deletion
        console.log(`Account deleted: ${user.username}`);

        res.json({ message: 'Account deleted successfully' });

    } catch (error) {
        console.error('Account deletion error:', error);
        res.status(500).json({ message: 'Internal server error during account deletion' });
    }
});

// Admin routes (for demo purposes)
app.get('/api/admin/users', (req, res) => {
    // In production, add proper admin authentication
    const adminKey = req.headers['x-admin-key'];
    if (adminKey !== 'retro-admin-2024') {
        return res.status(403).json({ message: 'Admin access required' });
    }

    const usersList = users.map(user => createUserResponse(user));
    res.json({
        message: 'Users retrieved successfully',
        users: usersList,
        total: users.length
    });
});

// Error handling middleware
app.use((error, req, res, next) => {
    console.error('Unhandled error:', error);
    res.status(500).json({ message: 'Internal server error' });
});

// Handle 404
app.use((req, res) => {
    res.status(404).json({ message: 'Route not found' });
});

// Start server
app.listen(PORT, () => {
    console.log(`
╔═══════════════════════════════════════╗
║         RETROAUTH SERVER v1.0         ║
║                                       ║
║  🚀 Server running on port ${PORT}        ║
║  🔒 JWT Authentication enabled        ║
║  🛡️  Security middleware active       ║
║  📊 Rate limiting configured          ║
║                                       ║
║  API Base: http://localhost:${PORT}/api  ║
╚═══════════════════════════════════════╝
    `);

    // Add some demo users for testing
    const demoUsers = [
        {
            username: 'retro_admin',
            email: 'admin@retroauth.com',
            password: 'admin123'
        },
        {
            username: 'demo_user',
            email: 'demo@retroauth.com', 
            password: 'demo123'
        }
    ];

    // Create demo users
    demoUsers.forEach(async (demoUser, index) => {
        const hashedPassword = await bcrypt.hash(demoUser.password, 12);
        const user = {
            id: userIdCounter++,
            username: demoUser.username,
            email: demoUser.email,
            password: hashedPassword,
            createdAt: new Date().toISOString(),
            lastLogin: new Date().toISOString(),
            loginCount: Math.floor(Math.random() * 50) + 1,
            isActive: true
        };
        users.push(user);
    });

    console.log(`\n📝 Demo accounts created:`);
    console.log(`   Username: retro_admin | Password: admin123`);
    console.log(`   Username: demo_user   | Password: demo123\n`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
    console.log('\n🔄 SIGTERM received, shutting down gracefully...');
    process.exit(0);
});

process.on('SIGINT', () => {
    console.log('\n🔄 SIGINT received, shutting down gracefully...');
    process.exit(0);
});