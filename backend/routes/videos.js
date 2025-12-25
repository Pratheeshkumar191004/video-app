import { Router } from 'express';
import multer from 'multer';
import fs from 'fs';
import { uploadVideo, getVideos } from '../controllers/videos.js';
import { requireRole } from '../middleware/auth.js';

const router = Router();

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const dir = process.env.UPLOAD_DIR || 'uploads/';
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        cb(null, dir);
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + '-' + file.originalname.replace(/\s+/g, '-'));
    }
});

const upload = multer({ storage });

router.post('/', upload.single('video'), uploadVideo);
router.get('/', getVideos);

export default router;
