const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const userSchema = new mongoose.Schema(
    {
        fullname:
        {
            firstname: {
                type: String,
                required: true,
                minlength: [3, 'please enter firstname greter then 3 character']
            },
            lastname: {
                type: String,
                required: false,
                minlength: [3, 'please enter lastname greter then 3 character']
            }
        },
        email:
        {
            type: String,
            unique: true,
            minlength: [5, "please enter email length atleast 8 digit"]
        },
        password:
        {
            type: String,
            required: true,
            select: false,
        },
        //for use tracking we declare and use in next
        socketId:
        {
            type: String,
        }
    }
)

userSchema.methods.generateAuthToken = async function () {
    const token = jwt.sign({ id: this._id }, process.env.JWT_SECRET,{ expiresIn : '24h' });
    return token;
}

userSchema.methods.comparePassword = async function (password) {
    return await bcrypt.compare(password, this.password);
}

userSchema.statics.hashPassword = async function (password) {
    return await bcrypt.hash(password, 10);
}

const userModel = mongoose.model('user', userSchema);

module.exports = userModel;

