import { Schema, model } from 'mongoose';
import bcrypt from 'bcrypt';

const userSchema = new Schema({
    email: { type: String, required: true },
    password: { type: String, required: true },
    tenantId: { type: String, required: true },
    role: { type: String, enum: ['admin', 'viewer'], default: 'viewer' }
});

userSchema.pre('save', async function (next) {
    if (!this.isModified('password')) return next();
    this.password = await bcrypt.hash(this.password, 10);
    next();
});

export default model('User', userSchema);