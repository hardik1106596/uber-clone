const userModel = require('../models/user.model');
const driverModel = require('../models/driver.model');
const blacklistTokenModel = require('../models/blacklistToken.model');
const sessionService = require('../services/session.services');
const jwt = require('jsonwebtoken');


// COMMON TOKEN EXTRACTION

function getToken(req)
{
    const authorization = req.headers.authorization;

    if (authorization?.startsWith('Bearer '))
    {
        return authorization.split(' ')[1];
    }

    return req.cookies?.token;
}


// COMMON AUTHENTICATION

function authenticate(role, model)
{
    return async (req, res, next) =>
    {
        const token = getToken(req);

        if (!token)
        {
            return res.status(401).json(
                {
                    message: 'Not authorized'
                }
            );
        }

        try
        {
            const decoded = jwt.verify(
                token,
                process.env.JWT_SECRET
            );

            if (decoded.role !== role)
            {
                return res.status(403).json(
                    {
                        message: 'Access denied'
                    }
                );
            }

            const isBlacklisted =
                await blacklistTokenModel.findOne(
                    {
                        token
                    }
                );

            if (isBlacklisted)
            {
                return res.status(401).json(
                    {
                        message: 'Token is no longer valid'
                    }
                );
            }

            const isActive =
                await sessionService.isSessionActive(
                    token,
                    decoded.id,
                    role
                );

            if (!isActive)
            {
                return res.status(401).json(
                    {
                        message: 'Session expired or logged out'
                    }
                );
            }

            if (role === 'admin')
            {
                if (decoded.id !== process.env.ADMIN_ID)
                {
                    return res.status(401).json(
                        {
                            message: 'Invalid Admin account'
                        }
                    );
                }

                req.admin =
                {
                    adminId: decoded.id,
                    role: 'admin'
                };
            }

            else
            {
                const account = await model.findById(decoded.id);

                if (!account)
                {
                    return res.status(401).json(
                        {
                            message: 'Account not found'
                        }
                    );
                }

                req[role] = account;
            }

            req.token = token;

            return next();
        }
        catch (error)
        {
            if (
                error.name === 'JsonWebTokenError' ||
                error.name === 'TokenExpiredError' ||
                error.name === 'NotBeforeError'
            )
            {
                return res.status(401).json(
                    {
                        message: 'Invalid or expired token'
                    }
                );
            }
            return next(error);
        }
    };
}


// USER AUTHENTICATION
module.exports.authUser = authenticate( 'user', userModel );


// DRIVER AUTHENTICATION
module.exports.authDriver = authenticate( 'driver', driverModel);

// ADMIN AUTHENTICATION
module.exports.authAdmin = authenticate( 'admin', null );
