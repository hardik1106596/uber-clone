const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');

const userSchema = new mongoose.Schema(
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
        location:
        {
            type:
            {
                type: String,
                enum: ['Point'],
                default: 'Point'
            },
            coordinates:
            {
                type: [Number],
                default: undefined
            }
        },
        locationUpdatedAt:
        {
            type: Date,
            default: null
        },
        password:
        {
            type: String,
            required: true,
            select: false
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

userSchema.index({ location: '2dsphere' });

userSchema.methods.generateAuthToken = function ()
{
    const token = jwt.sign(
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

    return token;
};

userSchema.methods.comparePassword = async function (password)
{
    return await bcrypt.compare(password, this.password);
};

userSchema.statics.hashPassword = async function (password)
{
    return await bcrypt.hash(password, 10);
};

const userModel = mongoose.model('user', userSchema);
module.exports = userModel;
