const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const adminController = require('../controllers/admin.controller');
const authMiddleware = require('../middlewares/auth.middleware');


// LIVE ONLINE DRIVERS
router.get('/drivers/live', adminController.getLiveDrivers);

// 1. ADMIN LOGIN

router.post(
    '/login',
    [
        body('adminId')
            .isString()
            .bail()
            .trim()
            .notEmpty()
            .withMessage('Admin ID is required'),

        body('password')
            .isString()
            .bail()
            .notEmpty()
            .withMessage('Password is required')
            .custom(value => Buffer.byteLength(value, 'utf8') <= 72)
            .withMessage('Invalid password length')
    ],
    adminController.loginAdmin
);


// PROTECT ALL REMAINING ROUTES
router.use(authMiddleware.authAdmin);


// 2. ADMIN PROFILE
router.get( '/profile', adminController.getAdminProfile);


// 3. DASHBOARD
router.get( '/dashboard', adminController.getDashboard);


// 4. PASSENGER STATISTICS
router.get( '/users/stats', adminController.getUserStats );


// 5. ALL PASSENGERS
router.get( '/users', adminController.getAllUsers );


// 6. SINGLE PASSENGER
router.get( '/users/:id', adminController.getUserById);

// 7. DRIVER STATISTICS
router.get( '/drivers/stats', adminController.getDriverStats );


// 8. ALL DRIVERS
router.get( '/drivers', adminController.getAllDrivers);

// 9. SINGLE DRIVER
router.get( '/drivers/:id', adminController.getDriverById );

// 10. ACTIVITY
router.get( '/activity', adminController.getActivity );

router.get('/dashboard/stats', adminController.getDashboardStats);

// 11. ADMIN LOGOUT
router.post( '/logout', adminController.logoutAdmin );
module.exports = router;
