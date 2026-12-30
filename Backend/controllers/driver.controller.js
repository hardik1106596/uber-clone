const driverModel = require('../models/driver.model');
const driverService = require('../services/driver.services');
const blacklistTokenModel = require('../models/blacklistToken.model');
const { validationResult } = require('express-validator');
const sessionService = require('../services/session.services');

// 1. REGISTER DRIVER

module.exports.registerDriver = async (req, res, next) =>
{
    const errors = validationResult(req);
    if (!errors.isEmpty())
    {
        return res.status(400).json(
            {
                errors: errors.array({ onlyFirstError: true }) .map(({ path, msg }) => ({ path, msg }))
            }
        );
    }

    try
    {
        const {
            fullname,
            email,
            password,
            phone,
            licenceNumber,
            vehicle
        } = req.body;

        const isDriverExist =
            await driverService.checkDuplicateDriver(
                {
                    email,
                    phone,
                    licenceNumber,
                    'vehicle.plate': vehicle.plate
                }
            );

        if (isDriverExist)
        {
            return res.status(409).json(
                {
                    message: 'Email, phone, licence or vehicle already registered'
                }
            );
        }

        const hashedPassword = await driverModel.hashPassword(password);

        const driver = await driverService.createDriver(
            {
                firstname: fullname.firstname,
                lastname: fullname.lastname,
                email,
                password: hashedPassword,
                phone,
                licenceNumber,
                color: vehicle.color,
                plate: vehicle.plate,
                capacity: vehicle.capacity,
                vehicleType: vehicle.vehicleType
            }
        );

        const token = driver.generateAuthToken();
        await sessionService.createSession( driver._id, 'driver', token );

        return res.status(201).json(
            {
                message: 'Driver registered successfully',
                token,
                driver
            }
        );
    }

    catch (error)
    {
        return next(error);
    }
};

// 2. LOGIN DRIVER

module.exports.loginDriver = async (req, res, next) =>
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
        const { email, password } = req.body;

        const driver = await driverService.getDriverByEmail(email);

        if (!driver)
        {
            return res.status(401).json(
                {
                    message: 'Invalid email or password'
                }
            );
        }

        const isMatch = await driver.comparePassword(password);

        if (!isMatch)
        {
            return res.status(401).json(
                {
                    message: 'Invalid email or password'
                }
            );
        }

        const token = driver.generateAuthToken();
        await sessionService.createSession( driver._id, 'driver', token );

        return res.status(200).json(
            {
                message: 'Driver login successful',
                token,
                driver
            }
        );
    }

    catch (error)
    {
        return next(error);
    }
};

// 3. GET DRIVER PROFILE

module.exports.getDriverProfile = async (req, res, next) =>
{
    return res.status(200).json(
        {
            message: 'Driver profile fetched successfully',
            driver: req.driver
        }
    );
};

// 4. UPDATE DRIVER

module.exports.updateDriver = async (req, res, next) =>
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
        const {
            fullname,
            email,
            password,
            currentPassword,
            phone,
            licenceNumber,
            vehicle
        } = req.body;

        const updateData = {};

        if (fullname?.firstname !== undefined)
        {
            updateData['fullname.firstname'] = fullname.firstname;
        }

        if (fullname?.lastname !== undefined)
        {
            updateData['fullname.lastname'] = fullname.lastname;
        }

        if (email !== undefined)
        {
            updateData.email = email;
        }

        if (phone !== undefined)
        {
            updateData.phone = phone;
        }

        if (licenceNumber !== undefined)
        {
            updateData.licenceNumber = licenceNumber;
        }

        if (vehicle?.color !== undefined)
        {
            updateData['vehicle.color'] = vehicle.color;
        }

        if (vehicle?.plate !== undefined)
        {
            updateData['vehicle.plate'] = vehicle.plate;
        }

        if (vehicle?.capacity !== undefined)
        {
            updateData['vehicle.capacity'] = vehicle.capacity;
        }

        if (vehicle?.vehicleType !== undefined)
        {
            updateData['vehicle.vehicleType'] = vehicle.vehicleType;
        }


        // VERIFY CURRENT PASSWORD FOR SENSITIVE CHANGES

        if (
            email !== undefined ||
            password !== undefined ||
            phone !== undefined ||
            licenceNumber !== undefined ||
            vehicle !== undefined
        )
        {
            const currentDriver = await driverModel
                .findById(req.driver._id)
                .select('+password');

            if (
                !currentDriver ||
                !currentPassword ||
                !(await currentDriver.comparePassword(currentPassword))
            )
            {
                return res.status(401).json(
                    {
                        message: 'Current password is incorrect or missing'
                    }
                );
            }
        }


        // CHECK DUPLICATE DETAILS

        const isDuplicate =
            await driverService.checkDuplicateDriver(
                updateData,
                req.driver._id
            );

        if (isDuplicate)
        {
            return res.status(409).json(
                {
                    message: 'Email, phone, licence or vehicle already in use'
                }
            );
        }


        // HASH NEW PASSWORD

        if (password !== undefined)
        {
            updateData.password = await driverModel.hashPassword(password);
        }


        // REQUIRE REVERIFICATION AFTER DOCUMENT CHANGES

        if (
            licenceNumber !== undefined ||
            vehicle !== undefined
        )
        {
            updateData.isVerified = false;
            updateData.status = 'inactive';
        }

        if (Object.keys(updateData).length === 0)
        {
            return res.status(400).json(
                {
                    message: 'No valid fields provided for update'
                }
            );
        }

        const driver = await driverService.updateDriver( req.driver._id, updateData );
        if (password !== undefined)
        {
              await sessionService.endAllSessions( req.driver._id, 'driver' );
        }

        if (!driver)
        {
            return res.status(404).json(
                {
                    message: 'Driver not found'
                }
            );
        }

        return res.status(200).json(
            {
                message: 'Driver updated successfully',
                driver
            }
        );
    }

    catch (error)
    {
        return next(error);
    }
};

// 5. DELETE DRIVER

module.exports.deleteDriver = async (req, res, next) =>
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

        const currentDriver = await driverModel .findById(req.driver._id) .select('+password');

        if ( !currentDriver || !(await currentDriver.comparePassword(password))
        )
        {
            return res.status(401).json(
                {
                    message: 'Incorrect password'
                }
            );
        }

        const driver = await driverService.deleteDriver( req.driver._id);

        await sessionService.endAllSessions( req.driver._id, 'driver' );

        if (!driver)
        {
            return res.status(404).json(
                {
                    message: 'Driver not found'
                }
            );
        }

        res.clearCookie('token');
        return res.status(200).json(
            {
                message: 'Driver deleted successfully'
            }
        );
    }
    catch (error)
    {
        return next(error);
    }
};

// 6. LOGOUT DRIVER

module.exports.logoutDriver = async (req, res, next) =>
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

        await sessionService.endSession(req.token);

        res.clearCookie('token');

        return res.status(200).json(
            {
                message: 'Driver logged out successfully'
            }
        );
    }
    catch (error)
    {
        return next(error);
    }
};


// UPDATE DRIVER LOCATION

module.exports.updateDriverStatus = async (req, res, next) => {
    try {
        const { isOnline } = req.body;

        if (typeof isOnline !== 'boolean') {
            return res.status(400).json({
                message: 'isOnline must be true or false'
            });
        }

        const driver = await driverModel.findByIdAndUpdate(
            req.driver._id,
            { isOnline },
            {
                returnDocument: 'after',
                runValidators: true
            }
        );

        if (!driver) {
            return res.status(404).json({
                message: 'Driver not found'
            });
        }

        return res.status(200).json({
            message: isOnline ? 'Driver is online' : 'Driver is offline',
            isOnline: driver.isOnline
        });

    } catch (error) {
        return next(error);
    }
};


// UPDATE DRIVER LOCATION

module.exports.updateDriverLocation = async (req, res, next) => {
    try {
        const errors = validationResult(req);

        if (!errors.isEmpty()) {
            return res.status(400).json({
                errors: errors.array()
            });
        }

        const { latitude, longitude } = req.body;

        const driver = await driverModel.findByIdAndUpdate(
            req.driver._id,
            {
                location: {
                    type: 'Point',
                    coordinates: [longitude, latitude]
                },
                locationUpdatedAt: new Date()
            },
            {
                returnDocument: 'after',
                runValidators: true
            }
        );

        if (!driver) {
            return res.status(404).json({
                message: 'Driver not found'
            });
        }

        return res.status(200).json({
            message: 'Driver location updated',
            location: driver.location
        });

    } catch (error) {
        return next(error);
    }
};
