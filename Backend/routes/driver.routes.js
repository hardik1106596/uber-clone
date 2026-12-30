const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const driverController = require('../controllers/driver.controller');
const authMiddleware = require('../middlewares/auth.middleware');


// 1. REGISTER DRIVER

router.post(
    '/register',
    [
        body('email')
            .isString()
            .bail()
            .trim()
            .isEmail()
            .withMessage('Invalid email')
            .toLowerCase(),

        body('password')
            .isString()
            .bail()
            .isLength({ min: 6 })
            .withMessage('Password must be at least 6 characters')
            .custom(value => Buffer.byteLength(value, 'utf8') <= 72)
            .withMessage('Password must not exceed 72 bytes'),

        body('fullname.firstname')
            .isString()
            .bail()
            .trim()
            .isLength({ min: 3 })
            .withMessage('First name must be at least 3 characters'),

        body('fullname.lastname')
            .optional()
            .isString()
            .bail()
            .trim()
            .isLength({ min: 3 })
            .withMessage('Last name must be at least 3 characters'),

        body('phone')
            .isString()
            .bail()
            .trim()
            .matches(/^[6-9][0-9]{9}$/)
            .withMessage('Invalid Indian mobile number'),

        body('licenceNumber')
            .isString()
            .bail()
            .trim()
            .isLength({ min: 5, max: 30 })
            .withMessage('Invalid licence number')
            .toUpperCase(),

        body('vehicle.color')
            .isString()
            .bail()
            .trim()
            .isLength({ min: 3 })
            .withMessage('Invalid vehicle color'),

        body('vehicle.plate')
            .isString()
            .bail()
            .trim()
            .isLength({ min: 5, max: 20 })
            .withMessage('Invalid vehicle plate')
            .toUpperCase(),

        body('vehicle.capacity')
            .isInt({ min: 1, max: 8 })
            .withMessage('Capacity must be between 1 and 8')
            .toInt(),

        body('vehicle.vehicleType')
            .isString()
            .bail()
            .isIn(['car', 'motorcycle', 'auto'])
            .withMessage('Invalid vehicle type')
    ],

    driverController.registerDriver
);


// 2. LOGIN DRIVER

router.post(
    '/login',

    [
        body('email')
            .isString()
            .bail()
            .trim()
            .isEmail()
            .withMessage('Invalid email')
            .toLowerCase(),

        body('password')
            .isString()
            .bail()
            .isLength({ min: 6 })
            .withMessage('Invalid password')
            .custom(value => Buffer.byteLength(value, 'utf8') <= 72)
            .withMessage('Invalid password length')
    ],

    driverController.loginDriver
);


// 3. GET DRIVER PROFILE

router.get( '/profile', authMiddleware.authDriver, driverController.getDriverProfile );


// 4. UPDATE DRIVER

router.patch(
    '/update',
    authMiddleware.authDriver,

    [
        body('fullname')
            .optional()
            .isObject()
            .withMessage('Fullname must be an object'),

        body('fullname.firstname')
            .optional()
            .isString()
            .bail()
            .trim()
            .isLength({ min: 3 })
            .withMessage('Invalid first name'),

        body('fullname.lastname')
            .optional()
            .isString()
            .bail()
            .trim()
            .isLength({ min: 3 })
            .withMessage('Invalid last name'),

        body('email')
            .optional()
            .isString()
            .bail()
            .trim()
            .isEmail()
            .withMessage('Invalid email')
            .toLowerCase(),

        body('password')
            .optional()
            .isString()
            .bail()
            .isLength({ min: 6 })
            .withMessage('Password must be at least 6 characters')
            .custom(value => Buffer.byteLength(value, 'utf8') <= 72)
            .withMessage('Password must not exceed 72 bytes'),

        body('currentPassword')
            .optional()
            .isString()
            .withMessage('Current password must be a string'),

        body('phone')
            .optional()
            .isString()
            .bail()
            .trim()
            .matches(/^[6-9][0-9]{9}$/)
            .withMessage('Invalid mobile number'),

        body('licenceNumber')
            .optional()
            .isString()
            .bail()
            .trim()
            .isLength({ min: 5, max: 30 })
            .withMessage('Invalid licence number')
            .toUpperCase(),

        body('vehicle')
            .optional()
            .isObject()
            .withMessage('Vehicle must be an object'),

        body('vehicle.color')
            .optional()
            .isString()
            .bail()
            .trim()
            .isLength({ min: 3 })
            .withMessage('Invalid vehicle color'),

        body('vehicle.plate')
            .optional()
            .isString()
            .bail()
            .trim()
            .isLength({ min: 5, max: 20 })
            .withMessage('Invalid vehicle plate')
            .toUpperCase(),

        body('vehicle.capacity')
            .optional()
            .isInt({ min: 1, max: 8 })
            .withMessage('Invalid vehicle capacity')
            .toInt(),

        body('vehicle.vehicleType')
            .optional()
            .isString()
            .bail()
            .isIn(['car', 'motorcycle', 'auto'])
            .withMessage('Invalid vehicle type')
    ],
    driverController.updateDriver
);

// 5. DELETE DRIVER

router.delete( '/delete', authMiddleware.authDriver, driverController.deleteDriver);

// 6. LOGOUT DRIVER

router.post('/logout', authMiddleware.authDriver, driverController.logoutDriver );


router.patch( '/location', authMiddleware.authDriver,
    [
        body('latitude')
            .isFloat({ min: -90, max: 90 })
            .withMessage('Invalid latitude')
            .toFloat(),

        body('longitude')
            .isFloat({ min: -180, max: 180 })
            .withMessage('Invalid longitude')
            .toFloat()
    ],

    driverController.updateDriverLocation
);


router.patch( '/status', authMiddleware.authDriver, driverController.updateDriverStatus );

module.exports = router;
