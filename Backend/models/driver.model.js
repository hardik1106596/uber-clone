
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

const driverSchema = new mongoose.Schema(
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
            lowercase: true,
            trim: true,
            unique: true
        },

        isOnline: {
            type: Boolean,
            default: false
        },

        phone: {
            type: String,
            required: true
        },

        licenceNumber: {
            type: String,
            required: true
        },

        vehicle: {
            color: {
                type: String,
                required: true
            },

            plate: {
                type: String,
                required: true
            },

            capacity: {
                type: Number,
                required: true,
                min: 1
            },

            vehicleType: {
                type: String,
                enum: ['car', 'motorcycle', 'auto'],
                required: true
            }
        },

        // DRIVER LOCATION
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
        },

        status: {
            type: String,
            enum: ['pending', 'approved', 'rejected'],
            default: 'pending'
        },

        isVerified: {
            type: Boolean,
            default: false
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
driverSchema.index({ location: '2dsphere' });

// GENERATE JWT
driverSchema.methods.generateAuthToken = function () {
    return jwt.sign(
        {
            id: this._id.toString(),
            role: 'driver'
        },
        process.env.JWT_SECRET,
        {
            expiresIn: '24h',
            jwtid: crypto.randomUUID()
        }
    );
};

// COMPARE PASSWORD
driverSchema.methods.comparePassword = async function (password) {
    return await bcrypt.compare(password, this.password);
};

// HASH PASSWORD
driverSchema.statics.hashPassword = async function (password) {
    return await bcrypt.hash(password, 10);
};

const driverModel = mongoose.model('driver', driverSchema);

module.exports = driverModel;
