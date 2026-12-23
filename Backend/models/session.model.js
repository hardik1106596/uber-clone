const mongoose = require('mongoose');
const sessionSchema = new mongoose.Schema(
    {
        accountId:
        {
            type: String,
            required: true
        },
        role:
        {
            type: String,
            enum: ['user', 'driver', 'admin'],
            required: true
        },
        tokenHash:
        {
            type: String,
            required: true,
            unique: true,
            select: false
        },
        loginAt:
        {
            type: Date,
            default: Date.now
        },
        logoutAt:
        {
            type: Date,
            default: null
        },
        expiresAt:
        {
            type: Date,
            required: true
        },
        isActive:
        {
            type: Boolean,
            default: true
        }
    },
    {
        timestamps: true
    }
);

sessionSchema.index(
    {
        role: 1,
        accountId: 1,
        isActive: 1,
        expiresAt: 1
    }
);

sessionSchema.index({ loginAt: -1 });

const sessionModel = mongoose.model( 'session', sessionSchema );
module.exports = sessionModel;
