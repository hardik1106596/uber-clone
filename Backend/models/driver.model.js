const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');

const driverSchema = new mongoose.Schema(
    {
        fullname:
        {
            firstname:
            {
                type: String,
                required: true,
                trim: true,
                minlength: 3
            },

            lastname:
            {
                type: String,
                trim: true,
                minlength: 3
            }
        },

        email:
        {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },

        password:
        {
            type: String,
            required: true,
            select: false
        },

        phone:
        {
            type: String,
            required: true,
            unique: true,
            match: /^[6-9][0-9]{9}$/
        },

        licenceNumber:
        {
            type: String,
            required: true,
            unique: true,
            uppercase: true,
            trim: true
        },
        location:
        {
                type: {
                    type: String,
                    enum: ['Point'],
                    default: 'Point'
                },

                coordinates: {
                    type: [Number],
                    default: undefined
                }
            },
            locationUpdatedAt:
            {
                type: Date,
                default: null
            },
        vehicle:
        {
            color:
            {
                type: String,
                required: true,
                trim: true
            },
            plate:
            {
                type: String,
                required: true,
                unique: true,
                uppercase: true,
                trim: true
            },
            capacity:
            {
                type: Number,
                required: true,
                min: 1,
                max: 8,
                validate: Number.isInteger
            },
            vehicleType:
            {
                type: String,
                required: true,
                enum: ['car', 'motorcycle', 'auto']
            }
        },
        isVerified:
        {
            type: Boolean,
            default: false
        },
        status:
        {
            type: String,
            enum: ['active', 'inactive'],
            default: 'inactive'
        },
        socketId:
        {
            type: String
        }
    },

    {
        timestamps: true,
        toJSON:
        {
            transform: function (doc, ret)
            {
                delete ret.password;
                delete ret.__v;
                return ret;
            }
        }
    }
);

driverSchema.index({ location: '2dsphere' });

driverSchema.methods.generateAuthToken = function ()
{
    const token = jwt.sign(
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

    return token;
};

driverSchema.methods.comparePassword = async function (password)
{
    return await bcrypt.compare(password, this.password);
};

driverSchema.statics.hashPassword = async function (password)
{
    return await bcrypt.hash(password, 10);
};

const driverModel = mongoose.model('driver', driverSchema);
module.exports = driverModel;
