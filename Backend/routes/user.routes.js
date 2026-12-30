const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const userController = require('../controllers/user.controller');
const authMiddleware = require('../middlewares/auth.middleware');


// 1. REGISTER USER

router.post( '/register',
    [
        body('email')
            .isString()
            .bail()
            .trim()
            .isEmail()
            .withMessage('Please enter a valid email')
            .toLowerCase(),

        body('password')
            .isString()
            .bail()
            .isLength({ min: 6 })
            .withMessage('Password must be at least 6 characters long')
            .custom(value => Buffer.byteLength(value, 'utf8') <= 72)
            .withMessage('Password must not exceed 72 bytes'),

        body('fullname.firstname')
            .isString()
            .bail()
            .trim()
            .isLength({ min: 3 })
            .withMessage('First name must be at least 3 characters long'),

        body('fullname.lastname')
            .optional()
            .isString()
            .bail()
            .trim()
            .isLength({ min: 3 })
            .withMessage('Last name must be at least 3 characters long')
    ],
    userController.registerUser
);


// 2. LOGIN USER

router.post( '/login',
    [
        body('email')
            .isString()
            .bail()
            .trim()
            .isEmail()
            .withMessage('Please enter a valid email')
            .toLowerCase(),

        body('password')
            .isString()
            .bail()
            .isLength({ min: 6 })
            .withMessage('Password must be at least 6 characters long')
            .custom(value => Buffer.byteLength(value, 'utf8') <= 72)
            .withMessage('Invalid password length')
    ],
    userController.loginUser
);


// 3. GET USER PROFILE

router.get( '/profile', authMiddleware.authUser, userController.getUserProfile );

// 4. UPDATE USER PROFILE

router.patch( '/update', authMiddleware.authUser,
      [
        body('email')
            .optional()
            .isString()
            .bail()
            .trim()
            .isEmail()
            .withMessage('Please enter a valid email')
            .toLowerCase(),

        body('password')
            .optional()
            .isString()
            .bail()
            .isLength({ min: 6 })
            .withMessage('Password must be at least 6 characters long')
            .custom(value => Buffer.byteLength(value, 'utf8') <= 72)
            .withMessage('Password must not exceed 72 bytes'),

        body('currentPassword')
            .optional()
            .isString()
            .withMessage('Current password must be a string'),

        body('fullname.firstname')
            .optional()
            .isString()
            .bail()
            .trim()
            .isLength({ min: 3 })
            .withMessage('First name must be at least 3 characters long'),

        body('fullname.lastname')
            .optional()
            .isString()
            .bail()
            .trim()
            .isLength({ min: 3 })
            .withMessage('Last name must be at least 3 characters long')
    ],
    userController.updateUser
);

// 5. DELETE USER

router.delete( '/delete', authMiddleware.authUser, userController.deleteUser );

// 6. LOGOUT USER

router.post( '/logout', authMiddleware.authUser, userController.logoutUser );


router.patch( '/location', authMiddleware.authUser,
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

    userController.updateUserLocation
);


module.exports = router;
