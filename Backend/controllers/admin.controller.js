const adminService = require('../services/admin.services');
const sessionService = require('../services/session.services');
const { validationResult } = require('express-validator');
const userModel = require('../models/user.model');
const driverModel = require('../models/driver.model');

// 1. ADMIN LOGIN

module.exports.loginAdmin = async (req, res, next) =>
{
    const errors = validationResult(req);
    if (!errors.isEmpty())
    {
        return res.status(400).json(
            {
                errors: errors.array() .map(({ path, msg }) => ({ path, msg }))
            }
        );
    }
    try
    {
        const { adminId, password } = req.body;

        const result = await adminService.authenticateAdmin( adminId, password);

        if (!result)
        {
            return res.status(401).json(
                {
                    message: 'Invalid Admin ID or password'
                }
            );
        }

        return res.status(200).json(
            {
                message: 'Admin login successful',
                ...result
            }
        );
    }

    catch (error)
    {
        return next(error);
    }
};


// 2. ADMIN PROFILE

module.exports.getAdminProfile = async (req, res) =>
{
    return res.status(200).json(
        {
            message: 'Admin profile fetched successfully',
            admin: req.admin
        }
    );
};


// 3. DASHBOARD

module.exports.getDashboard = async (req, res, next) =>
{
    try
    {
        const dashboard =
            await adminService.getDashboard();

        return res.status(200).json(
            {
                message: 'Dashboard fetched successfully',
                ...dashboard
            }
        );
    }

    catch (error)
    {
        return next(error);
    }
};


// 4. GET ALL USERS

module.exports.getAllUsers = async (req, res, next) =>
{
    try
    {
        const result =
            await adminService.getAllUsers(req.query);

        return res.status(200).json(
            {
                message: 'Passengers fetched successfully',
                ...result
            }
        );
    }

    catch (error)
    {
        return next(error);
    }
};


// 5. GET SINGLE USER

module.exports.getUserById = async (req, res, next) =>
{
    try
    {
        const user =
            await adminService.getUserById(req.params.id);

        if (!user)
        {
            return res.status(404).json(
                {
                    message: 'Passenger not found'
                }
            );
        }

        return res.status(200).json(
            {
                message: 'Passenger fetched successfully',
                user
            }
        );
    }

    catch (error)
    {
        return next(error);
    }
};


// 6. GET ALL DRIVERS

module.exports.getAllDrivers = async (req, res, next) =>
{
    try
    {
        const result =
            await adminService.getAllDrivers(req.query);

        return res.status(200).json(
            {
                message: 'Drivers fetched successfully',
                ...result
            }
        );
    }

    catch (error)
    {
        return next(error);
    }
};


// 7. GET SINGLE DRIVER

module.exports.getDriverById = async (req, res, next) =>
{
    try
    {
        const driver =
            await adminService.getDriverById(req.params.id);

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
                message: 'Driver fetched successfully',
                driver
            }
        );
    }

    catch (error)
    {
        return next(error);
    }
};


// 8. PASSENGER STATISTICS

module.exports.getUserStats = async (req, res, next) =>
{
    try
    {
        const stats =
            await adminService.getUserStats();

        return res.status(200).json(
            {
                message: 'Passenger statistics fetched',
                ...stats
            }
        );
    }

    catch (error)
    {
        return next(error);
    }
};


// 9. DRIVER STATISTICS

module.exports.getDriverStats = async (req, res, next) =>
{
    try
    {
        const stats =
            await adminService.getDriverStats();

        return res.status(200).json(
            {
                message: 'Driver statistics fetched',
                ...stats
            }
        );
    }

    catch (error)
    {
        return next(error);
    }
};


// 10. LOGIN AND LOGOUT ACTIVITY

module.exports.getActivity = async (req, res, next) =>
{
    try
    {
        const result =
            await adminService.getActivity(req.query);

        return res.status(200).json(
            {
                message: 'Activity fetched successfully',
                ...result
            }
        );
    }

    catch (error)
    {
        return next(error);
    }
};


// 11. ADMIN LOGOUT

module.exports.logoutAdmin = async (req, res, next) =>
{
    try
    {
        await sessionService.endSession(req.token);

        res.clearCookie('token');

        return res.status(200).json(
            {
                message: 'Admin logged out successfully'
            }
        );
    }

    catch (error)
    {
        return next(error);
    }
};


module.exports.getDashboardStats = async (req, res, next) => {
    try {
        const totalUsers = await userModel.countDocuments();

        const totalDrivers = await driverModel.countDocuments();

        const onlineDrivers = await driverModel.countDocuments({
            isOnline: true
        });

        return res.status(200).json({
            totalUsers,
            totalDrivers,
            onlineDrivers
        });

    } catch (error) {
        return next(error);
    }
};

// GET LIVE ONLINE DRIVERS

module.exports.getLiveDrivers = async (req, res, next) => {
    try {
        const drivers = await driverModel.find({
            isOnline: true,
            'location.type': 'Point',
            'location.coordinates.0': { $exists: true },
            'location.coordinates.1': { $exists: true }
        }).select('fullname location locationUpdatedAt isOnline');

        return res.status(200).json({
            message: 'Live drivers fetched successfully',
            count: drivers.length,
            drivers
        });

    } catch (error) {
        return next(error);
    }
};
