import express from 'express';
import http from 'http';
import cors from 'cors';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { createServer } from 'http';
import { Server } from 'socket.io';
import path from 'path';
import fs from 'fs';

import authRoutes from './routes/auth.js';
import videoRoutes from './routes/videos.js';
import { authenticateToken, extractTenant } from './middleware/auth.js';
import Video from './models/Video.js';

dotenv.config();

const app = express();
const server = createServer(app);
const io = new Server(server, {
    cors: { origin: "http://localhost:5173" } // frontend URL
});

// Middleware
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(process.env.UPLOAD_DIR));

// DB Connection
mongoose.connect(process.env.MONGO_URI);

// Socket.IO: organize by tenant room
io.on('connection', (socket) => {
    console.log('User connected');
    socket.on('join-tenant', (tenantId) => {
        socket.join(`tenant-${tenantId}`);
    });
    socket.on('disconnect', () => console.log('User disconnected'));
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/videos', extractTenant, authenticateToken, videoRoutes);

// Video Streaming with Range Requests
app.get('/stream/:videoId', extractTenant, authenticateToken, async (req, res) => {
    try {
        const video = await Video.findOne({
            _id: req.params.videoId,
            tenantId: req.tenantId
        });
        if (!video) return res.status(404).json({ error: 'Video not found' });

        const filePath = path.resolve(process.env.UPLOAD_DIR, video.filename);
        if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'File missing' });

        const stat = fs.statSync(filePath);
        const fileSize = stat.size;
        const range = req.headers.range;

        if (!range) {
            return res.status(416).send('Requires Range header');
        }

        const parts = range.replace(/bytes=/, "").split("-");
        const start = parseInt(parts[0], 10);
        const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
        const chunksize = (end - start) + 1;

        const file = fs.createReadStream(filePath, { start, end });
        const head = {
            'Content-Range': `bytes ${start}-${end}/${fileSize}`,
            'Accept-Ranges': 'bytes',
            'Content-Length': chunksize,
            'Content-Type': 'video/mp4',
        };

        res.writeHead(206, head);
        file.pipe(res);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Streaming failed' });
    }
});

// Emit helper
export const emitToTenant = (tenantId, event, data) => {
    io.to(`tenant-${tenantId}`).emit(event, data);
};

const PORT = process.env.PORT || 5001;
console.log('Attempting to start server on port:', PORT);
server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});