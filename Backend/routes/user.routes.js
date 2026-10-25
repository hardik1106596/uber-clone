const expresss = require('express');
const router = expresss.Router();
const {body} = require('express-validator');
const userController = require('../controllers/user.controller');
const authMiddleware = require('../middlewares/auth.middleware');

//we get data from frontend to validate that dat we need one thing expresss validator

router.post('/register',
  [
    body('email').isEmail().withMessage('Please enter a valid email'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters long'),
    body('fullname.firstname').isLength({ min: 3 }).withMessage('First name must be at least 3 characters long'),
    body('fullname.lastname').isLength({ min: 3 }).withMessage('Last name must be at least 3 characters long')
  ],
  userController.registerUser
)

router.post('/login',
  [
    body('email').isEmail().withMessage('Please enter a valid email'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters long')
  ],userController.loginUser
)

router.get('/profile',authMiddleware.authUser ,userController.getUserProfile)
router.get('/logout',authMiddleware.authUser ,userController.logoutUser)
module.exports = router;
