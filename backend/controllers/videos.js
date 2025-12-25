import Video from '../models/Video.js';
import path from 'path';
import fs from 'fs';
import { emitToTenant } from '../server.js';

// Mock sensitivity analysis
const runSensitivityAnalysis = async (videoPath) => {
    // Simulate async analysis (e.g., call AI service)
    await new Promise(r => setTimeout(r, 2000));
    // Simple rule: block if filename contains "sensitive"
    const isSensitive = path.basename(videoPath).toLowerCase().includes('sensitive');
    return {
        sensitiveContent: isSensitive,
        flaggedFrames: isSensitive ? [100, 200] : [],
        confidence: isSensitive ? 0.95 : 0.1
    };
};

export const uploadVideo = async (req, res) => {
    try {
        if (!req.file) return res.status(400).json({ error: 'No file' });

        const video = new Video({
            filename: req.file.filename,
            originalName: req.file.originalname,
            tenantId: req.tenantId
        });
        await video.save();

        // Emit upload complete
        emitToTenant(req.tenantId, 'videoStatus', { videoId: video._id, status: 'uploaded' });

        // Start analysis
        video.status = 'processing';
        await video.save();
        emitToTenant(req.tenantId, 'videoStatus', { videoId: video._id, status: 'processing' });

        const analysis = await runSensitivityAnalysis(req.file.path);
        video.analysisResult = analysis;
        video.status = analysis.sensitiveContent ? 'blocked' : 'approved';
        await video.save();

        emitToTenant(req.tenantId, 'videoStatus', { videoId: video._id, status: video.status, analysis });

        res.status(201).json(video);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Upload failed' });
    }
};

export const getVideos = async (req, res) => {
    const videos = await Video.find({ tenantId: req.tenantId });
    res.json(videos);
};
