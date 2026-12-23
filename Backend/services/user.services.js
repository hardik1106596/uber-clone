const userModel = require('../models/user.model');

// CREATE USER
module.exports.createUser = async ({
    firstname,
    lastname,
    email,
    password
}) =>
{
    if (!firstname || !email || !password)
    {
        throw new Error('Please provide all required fields');
    }

    const user = await userModel.create(
        {
            fullname:
            {
                firstname,
                lastname
            },

            email,
            password
        }
    );

    return user;
};


// FIND USER BY EMAIL

module.exports.getUserByEmail = async (email) =>
{
    const user = await userModel
        .findOne({ email })
        .select('+password');

    return user;
};


// READ USER

module.exports.getUserById = async (id) =>
{
    const user = await userModel.findById(id);

    return user;
};


// UPDATE USER

module.exports.updateUser = async (id, data) =>
{
    const user = await userModel.findByIdAndUpdate(
        id,

        {
            $set: data
        },

        {
            new: true,
            runValidators: true
        }
    );

    return user;
};


// DELETE USER

module.exports.deleteUser = async (id) =>
{
    const user = await userModel.findByIdAndDelete(id);

    return user;
};
