const dotenv = require('dotenv');
dotenv.config();
const express = require('express');
const cors = require('cors');
const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
const connectToDb = require('./db/db.js');
connectToDb();

const userRoutes = require('./routes/user.routes.js');
app.use('/api/users', userRoutes);


app.get('/', (req, res) => {
  res.send("my name is hardik and i am the best .. and it all about me vs me ");
});


module.exports = app;
