const sessionModel = require('../models/session.model');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');


// HASH TOKEN

function hashToken(token)
{
    return crypto
        .createHash('sha256')
        .update(token)
        .digest('hex');
}


// CREATE SESSION

module.exports.createSession = async (
    accountId,
    role,
    token
) =>
{
    const decoded = jwt.verify(
        token,
        process.env.JWT_SECRET
    );

    const session = await sessionModel.create(
        {
            accountId: accountId.toString(),
            role,
            tokenHash: hashToken(token),
            loginAt: new Date(),
            expiresAt: new Date(decoded.exp * 1000),
            isActive: true
        }
    );

    return session;
};


// CHECK ACTIVE SESSION

module.exports.isSessionActive = async (
    token,
    accountId,
    role
) =>
{
    const session = await sessionModel.exists(
        {
            tokenHash: hashToken(token),
            accountId: accountId.toString(),
            role,
            isActive: true,
            expiresAt:
            {
                $gt: new Date()
            }
        }
    );

    return Boolean(session);
};


// LOGOUT SESSION

module.exports.endSession = async (token) =>
{
    return await sessionModel.findOneAndUpdate(
        {
            tokenHash: hashToken(token),
            isActive: true
        },

        {
            isActive: false,
            logoutAt: new Date()
        },

        {
            new: true
        }
    );
};


// END ALL ACCOUNT SESSIONS

module.exports.endAllSessions = async (
    accountId,
    role
) =>
{
    return await sessionModel.updateMany(
        {
            accountId: accountId.toString(),
            role,
            isActive: true
        },
        {
            $set:
            {
                isActive: false,
                logoutAt: new Date()
            }
        }
    );
};


// GET LOGGED-IN ACCOUNT IDS

module.exports.getActiveAccountIds = async (role) =>
{
    const accountIds = await sessionModel.distinct(
        'accountId',

        {
            role,
            isActive: true,
            expiresAt:
            {
                $gt: new Date()
            }
        }
    );
    return accountIds;
};
