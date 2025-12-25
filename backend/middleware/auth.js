import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export const extractTenant = (req, res, next) => {
    // In real app: extract from subdomain or header
    // For demo: assume tenant in query or use default
    req.tenantId = req.query.tenantId || 'default';
    next();
};

export const authenticateToken = async (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = (authHeader && authHeader.split(' ')[1]) || req.query.token;
    if (!token) return res.sendStatus(401);

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findOne({ _id: decoded.userId, tenantId: req.tenantId });
        if (!user) return res.sendStatus(403);
        req.user = user;
        next();
    } catch (err) {
        return res.sendStatus(403);
    }
};

export const requireRole = (...roles) => {
    return (req, res, next) => {
        if (!roles.includes(req.user.role)) {
            return res.status(403).json({ error: 'Insufficient permissions' });
        }
        next();
    };
};