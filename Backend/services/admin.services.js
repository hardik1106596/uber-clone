const userModel = require('../models/user.model');
const driverModel = require('../models/driver.model');
const sessionModel = require('../models/session.model');

const sessionService = require('./session.services');

const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');


// 1. AUTHENTICATE ADMIN

module.exports.authenticateAdmin = async (
    adminId,
    password
) =>
{
    if (adminId !== process.env.ADMIN_ID)
    {
        return null;
    }

    const isMatch = await bcrypt.compare(
        password,
        process.env.ADMIN_PASSWORD_HASH
    );

    if (!isMatch)
    {
        return null;
    }

    const token = jwt.sign(
        {
            id: adminId,
            role: 'admin'
        },

        process.env.JWT_SECRET,

        {
            expiresIn: '24h',
            jwtid: crypto.randomUUID()
        }
    );

    await sessionService.createSession(
        adminId,
        'admin',
        token
    );

    return {
        token,

        admin:
        {
            adminId,
            role: 'admin'
        }
    };
};


// PAGINATION HELPER

function getPagination(query)
{
    const page = Math.max(
        1,
        parseInt(query.page) || 1
    );

    const limit = Math.min(
        100,
        Math.max(1, parseInt(query.limit) || 10)
    );

    return {
        page,
        limit,
        skip: (page - 1) * limit
    };
}


// SEARCH HELPER

function getSearchFilter(search)
{
    if (typeof search !== 'string' || !search.trim())
    {
        return {};
    }

    const escapedSearch = search
        .trim()
        .slice(0, 100)
        .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    const regex = new RegExp(escapedSearch, 'i');

    return {
        $or:
        [
            { 'fullname.firstname': regex },
            { 'fullname.lastname': regex },
            { email: regex }
        ]
    };
}


// ADD SESSION STATUS

function addLoginStatus(accounts, activeIds)
{
    const activeSet = new Set(activeIds);

    return accounts.map(account =>
    {
        const data = account.toJSON();

        return {
            ...data,

            isLoggedIn: activeSet.has(
                account._id.toString()
            )
        };
    });
}


// 2. GET ALL PASSENGERS

module.exports.getAllUsers = async (query) =>
{
    const { page, limit, skip } =
        getPagination(query);

    const activeIds =
        await sessionService.getActiveAccountIds('user');

    const filter = getSearchFilter(query.search);

    if (query.status === 'loggedIn')
    {
        filter._id = { $in: activeIds };
    }

    if (query.status === 'loggedOut')
    {
        filter._id = { $nin: activeIds };
    }

    const [users, total] = await Promise.all(
        [
            userModel.find(filter)
                .select('-password -socketId')
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit),

            userModel.countDocuments(filter)
        ]
    );

    return {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),

        users: addLoginStatus(users, activeIds)
    };
};


// 3. GET SINGLE PASSENGER

module.exports.getUserById = async (id) =>
{
    if (!mongoose.isValidObjectId(id))
    {
        return null;
    }

    const user = await userModel
        .findById(id)
        .select('-password -socketId');

    if (!user)
    {
        return null;
    }

    const activeIds =
        await sessionService.getActiveAccountIds('user');

    return addLoginStatus([user], activeIds)[0];
};


// 4. GET ALL DRIVERS

module.exports.getAllDrivers = async (query) =>
{
    const { page, limit, skip } =
        getPagination(query);

    const activeIds =
        await sessionService.getActiveAccountIds('driver');

    const filter = getSearchFilter(query.search);

    if (query.status === 'loggedIn')
    {
        filter._id = { $in: activeIds };
    }

    if (query.status === 'loggedOut')
    {
        filter._id = { $nin: activeIds };
    }

    if (
        ['car', 'motorcycle', 'auto']
            .includes(query.vehicleType)
    )
    {
        filter['vehicle.vehicleType'] =
            query.vehicleType;
    }

    if (query.isVerified === 'true')
    {
        filter.isVerified = true;
    }

    if (query.isVerified === 'false')
    {
        filter.isVerified = false;
    }

    const [drivers, total] = await Promise.all(
        [
            driverModel.find(filter)
                .select('-password -socketId')
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit),

            driverModel.countDocuments(filter)
        ]
    );

    return {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),

        drivers: addLoginStatus(drivers, activeIds)
    };
};


// 5. GET SINGLE DRIVER

module.exports.getDriverById = async (id) =>
{
    if (!mongoose.isValidObjectId(id))
    {
        return null;
    }

    const driver = await driverModel
        .findById(id)
        .select('-password -socketId');

    if (!driver)
    {
        return null;
    }

    const activeIds =
        await sessionService.getActiveAccountIds('driver');

    return addLoginStatus([driver], activeIds)[0];
};


// 6. PASSENGER STATISTICS

module.exports.getUserStats = async () =>
{
    const activeIds =
        await sessionService.getActiveAccountIds('user');

    const [total, loggedIn] = await Promise.all(
        [
            userModel.countDocuments(),

            userModel.countDocuments(
                {
                    _id: { $in: activeIds }
                }
            )
        ]
    );

    return {
        total,
        loggedIn,
        loggedOut: Math.max(0, total - loggedIn)
    };
};


// 7. DRIVER STATISTICS

module.exports.getDriverStats = async () =>
{
    const activeIds =
        await sessionService.getActiveAccountIds('driver');

    const [
        total,
        loggedIn,
        verified,
        cars,
        motorcycles,
        autos
    ] = await Promise.all(
        [
            driverModel.countDocuments(),

            driverModel.countDocuments(
                {
                    _id: { $in: activeIds }
                }
            ),

            driverModel.countDocuments(
                {
                    isVerified: true
                }
            ),

            driverModel.countDocuments(
                {
                    'vehicle.vehicleType': 'car'
                }
            ),

            driverModel.countDocuments(
                {
                    'vehicle.vehicleType': 'motorcycle'
                }
            ),

            driverModel.countDocuments(
                {
                    'vehicle.vehicleType': 'auto'
                }
            )
        ]
    );

    return {
        total,
        loggedIn,
        loggedOut: Math.max(0, total - loggedIn),

        verified,
        unverified: Math.max(0, total - verified),

        vehicles:
        {
            car: cars,
            motorcycle: motorcycles,
            auto: autos
        }
    };
};


// 8. DASHBOARD STATISTICS

module.exports.getDashboard = async () =>
{
    const [passengers, drivers] = await Promise.all(
        [
            module.exports.getUserStats(),
            module.exports.getDriverStats()
        ]
    );

    return {
        overview:
        {
            totalAccounts:
                passengers.total + drivers.total,

            loggedInAccounts:
                passengers.loggedIn + drivers.loggedIn,

            loggedOutAccounts:
                passengers.loggedOut + drivers.loggedOut
        },

        passengers,
        drivers
    };
};


// 9. LOGIN AND LOGOUT HISTORY

module.exports.getActivity = async (query) =>
{
    const { page, limit, skip } =
        getPagination(query);

    const filter =
    {
        role: { $in: ['user', 'driver'] }
    };

    if (['user', 'driver'].includes(query.role))
    {
        filter.role = query.role;
    }

    if (query.accountId)
    {
        filter.accountId = String(query.accountId);
    }

    const [sessions, total] = await Promise.all(
        [
            sessionModel.find(filter)
                .select('-tokenHash -__v')
                .sort({ loginAt: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),

            sessionModel.countDocuments(filter)
        ]
    );

    const activity = sessions.map(session =>
    {
        let status = 'loggedIn';

        if (!session.isActive)
        {
            status = 'loggedOut';
        }

        else if (session.expiresAt <= new Date())
        {
            status = 'expired';
        }

        return {
            ...session,
            status
        };
    });

    return {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        activity
    };
};
