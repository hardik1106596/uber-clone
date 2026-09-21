const expresss = require('express');
const router = expresss.Router();
const {body} = require('express-validator');

//we get data from frontend to validate that dat we need one thing expresss validator

router.post('/register',[
  body('email').isEmail().withMessage('Please enter a valid email'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters long')
  
])


module.exports = router;
