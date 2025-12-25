import { Schema, model } from 'mongoose';

const videoSchema = new Schema({
    filename: { type: String, required: true },
    originalName: { type: String, required: true },
    tenantId: { type: String, required: true },
    status: { type: String, enum: ['uploaded', 'processing', 'analyzed', 'blocked', 'approved'], default: 'uploaded' },
    analysisResult: { type: Object, default: null }
});

export default model('Video', videoSchema);