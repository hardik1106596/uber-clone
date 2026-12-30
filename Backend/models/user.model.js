
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');

// LOCATION SCHEMA
const locationSchema = new mongoose.Schema(
    {
        type: {
            type: String,
            enum: ['Point'],
            required: true
        },

        coordinates: {
            type: [Number],
            required: true
        }
    },
    { _id: false }
);

const userSchema = new mongoose.Schema(
    {
        fullname: {
            firstname: {
                type: String,
                required: true,
                trim: true,
                minlength: 3
            },

            lastname: {
                type: String,
                trim: true,
                minlength: 3
            }
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },

        // USER LOCATION
        location: {
            type: locationSchema,
            default: undefined
        },

        locationUpdatedAt: {
            type: Date,
            default: null
        },

        password: {
            type: String,
            required: true,
            select: false
        },

        socketId: {
            type: String
        }
    },

    {
        timestamps: true,

        toJSON: {
            transform: function (doc, ret) {
                delete ret.password;
                delete ret.__v;
                return ret;
            }
        }
    }
);

// GEOLOCATION INDEX
userSchema.index({ location: '2dsphere' });

// GENERATE JWT
userSchema.methods.generateAuthToken = function () {
    return jwt.sign(
        {
            id: this._id.toString(),
            role: 'user'
        },
        process.env.JWT_SECRET,
        {
            expiresIn: '24h',
            jwtid: crypto.randomUUID()
        }
    );
};

// COMPARE PASSWORD
userSchema.methods.comparePassword = async function (password) {
    return await bcrypt.compare(password, this.password);
};

// HASH PASSWORD
userSchema.statics.hashPassword = async function (password) {
    return await bcrypt.hash(password, 10);
};

const userModel = mongoose.model('user', userSchema);

module.exports = userModel;
