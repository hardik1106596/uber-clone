const userController = require('../controllers/user.controller');
const userModel = require('../models/user.model.js');

const user = await userModel.findOne({ email }).select('+password');

