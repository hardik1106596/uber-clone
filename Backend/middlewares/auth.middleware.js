const userController = require('../controllers/user.controller');
const userModel = require('../models/user.model.js');
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const user = await userModel.findOne({ email }).select('+password');

model.exports.authUser = async (req, res, next) => {
  const token = req.cookies.token || req.headers.authorization.split()[1];

  if (!token) {
    return res.status(401).json({ message: "user not authorized" });
  }

  //now for who logout whos token need to be blocked 

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await userModel.findById(decoded._id);

    req.user = user;

    return next();

  }
  catch {
    return res.status(401).json({ message: "user not authorized" });
  }
}
