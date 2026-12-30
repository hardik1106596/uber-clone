const userModel = require('../models/user.model');
const userService = require('../services/user.services');
const blacklistTokenModel = require('../models/blacklistToken.model');
const { validationResult } = require('express-validator');
const sessionService = require('../services/session.services');


// 1. REGISTER USER

module.exports.registerUser = async (req, res, next) =>
{
    const errors = validationResult(req);

    if (!errors.isEmpty())
    {
        return res.status(400).json(
            {
                errors: errors.array({ onlyFirstError: true }).map(({ path, msg }) => ({ path, msg }))
            }
        );
    }

    try
    {
        const { fullname, email, password } = req.body;
        const isUserExist = await userService.getUserByEmail(email);

        if (isUserExist)
        {
            return res.status(409).json(
                {
                    message: 'User already exists'
                }
            );
        }

        const hashedPassword = await userModel.hashPassword(password);
        const user = await userService.createUser(
            {
                firstname: fullname.firstname,
                lastname: fullname.lastname,
                email,
                password: hashedPassword
            }
        );

        const token = user.generateAuthToken();
        await sessionService.createSession( user._id, 'user', token );

        return res.status(201).json(
            {
                message: 'User registered successfully',
                token,
                user
            }
        );
    }

    catch (error)
    {
        return next(error);
    }
};


// 2. LOGIN USER

module.exports.loginUser = async (req, res, next) =>
{
    const errors = validationResult(req);

    if (!errors.isEmpty())
    {
        return res.status(400).json(
            {
                errors: errors.array({ onlyFirstError: true }).map(({ path, msg }) => ({ path, msg }))
            }
        );
    }

    try
    {
        const { email, password } = req.body;

        const user = await userService.getUserByEmail(email);

        if (!user)
        {
            return res.status(401).json(
                {
                    message: 'Invalid email or password'
                }
            );
        }

        const isMatch = await user.comparePassword(password);

        if (!isMatch)
        {
            return res.status(401).json(
                {
                    message: 'Invalid email or password'
                }
            );
        }

        const token = user.generateAuthToken();
        await sessionService.createSession( user._id, 'user', token );

        return res.status(200).json(
            {
                message: 'Login successful',
                token,
                user
            }
        );
    }

    catch (error)
    {
        return next(error);
    }
};


// 3. GET USER PROFILE

module.exports.getUserProfile = async (req, res, next) =>
{
    return res.status(200).json(
        {
            message: 'User profile fetched successfully',
            user: req.user
        }
    );
};


// 4. UPDATE USER PROFILE

module.exports.updateUser = async (req, res, next) =>
{
    const errors = validationResult(req);

    if (!errors.isEmpty())
    {
        return res.status(400).json(
            {
                errors: errors.array({ onlyFirstError: true })
                    .map(({ path, msg }) => ({ path, msg }))
            }
        );
    }

    try
    {
        const { fullname, email, password, currentPassword } = req.body;

        const updateData = {};

        if (fullname?.firstname !== undefined)
        {
            updateData['fullname.firstname'] = fullname.firstname;
        }

        if (fullname?.lastname !== undefined)
        {
            updateData['fullname.lastname'] = fullname.lastname;
        }

        const changingEmail = email !== undefined &&
            email !== req.user.email;

        if (changingEmail || password !== undefined)
        {
            const currentUser = await userModel
                .findById(req.user._id)
                .select('+password');

            if (
                !currentUser ||
                !currentPassword ||
                !(await currentUser.comparePassword(currentPassword))
            )
            {
                return res.status(401).json(
                    {
                        message: 'Current password is incorrect or missing'
                    }
                );
            }
        }

        if (changingEmail)
        {
            const isEmailExist = await userService.getUserByEmail(email);

            if (isEmailExist)
            {
                return res.status(409).json(
                    {
                        message: 'Email already in use'
                    }
                );
            }

            updateData.email = email;
        }

        if (password !== undefined)
        {
            updateData.password = await userModel.hashPassword(password);
        }

        if (Object.keys(updateData).length === 0)
        {
            return res.status(400).json(
                {
                    message: 'No valid fields provided for update'
                }
            );
        }

        const user = await userService.updateUser( req.user._id, updateData );

        if (password !== undefined)
        {
            await sessionService.endAllSessions( req.user._id, 'user');
        }

        if (!user)
        {
            return res.status(404).json(
                {
                    message: 'User not found'
                }
            );
        }

        return res.status(200).json(
            {
                message: 'User updated successfully',
                user
            }
        );
    }

    catch (error)
    {
        return next(error);
    }
};


// 5. DELETE USER

module.exports.deleteUser = async (req, res, next) =>
{
    try
    {
        const { password } = req.body || {};

        if (typeof password !== 'string' || !password)
        {
            return res.status(400).json(
                {
                    message: 'Password is required'
                }
            );
        }

        const currentUser = await userModel .findById(req.user._id) .select('+password');

        if ( !currentUser || !(await currentUser.comparePassword(password)))
        {
            return res.status(401).json(
                {
                    message: 'Incorrect password'
                }
            );
        }

        const user = await userService.deleteUser(req.user._id);

        if (!user)
        {
            return res.status(404).json(
                {
                    message: 'User not found'
                }
            );
        }

        await sessionService.endAllSessions( req.user._id, 'user' );
        res.clearCookie('token');

        return res.status(200).json(
            {
                message: 'User deleted successfully'
            }
        );
    }

    catch (error)
    {
        return next(error);
    }
};


// 6. LOGOUT USER

module.exports.logoutUser = async (req, res, next) =>
{
    try
    {
        await blacklistTokenModel.updateOne(
            {
                token: req.token
            },

            {
                $setOnInsert:
                {
                    token: req.token
                }
            },

            {
                upsert: true
            }
        );

        res.clearCookie('token');

        return res.status(200).json(
            {
                message: 'User logged out successfully'
            }
        );
    }

    catch (error)
    {
        return next(error);
    }
};


// UPDATE USER LOCATION

module.exports.updateUserLocation = async (req, res, next) => {
    try {

        const errors = validationResult(req);

            if (!errors.isEmpty()) {
                return res.status(400).json({
                    errors: errors.array()
                });
            }
            
        const { latitude, longitude } = req.body;

        const user = await userModel.findByIdAndUpdate(
            req.user._id,
            {
                location: {
                    type: 'Point',
                    coordinates: [longitude, latitude]
                },
                locationUpdatedAt: new Date()
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!user) {
            return res.status(404).json({
                message: 'User not found'
            });
        }

        return res.status(200).json({
            message: 'User location updated',
            location: user.location
        });

    } catch (error) {
        return next(error);
    }
};
