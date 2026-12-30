const path = require('path');
const dotenv = require('dotenv');
dotenv.config();
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const app = express();


// MIDDLEWARES

app.use(
    cors(
        {
            origin: process.env.CLIENT_URL || 'http://localhost:5173'
        }
    )
);

app.use(express.json());

app.use(express.urlencoded(
    {
        extended: true
    }
));

app.use(cookieParser());


// ROUTES

const userRoutes = require('./routes/user.routes');
const driverRoutes = require('./routes/driver.routes');
const adminRoutes = require('./routes/admin.routes');

app.use('/api/users', userRoutes);
app.use('/api/drivers', driverRoutes);
app.use('/api/admins', adminRoutes);


// HOME ROUTE

app.get('/', (req, res) =>
{
    res.status(200).json(
        {
            message: 'Uber backend is running successfully'
        }
    );
});

if (process.env.NODE_ENV === 'production') {
    const frontendPath = path.join(__dirname, '../Frontend/dist');

    app.use(express.static(frontendPath));

    app.get(/^(?!\/api(?:\/|$)).*/, (req, res) => {
        res.sendFile(path.join(frontendPath, 'index.html'));
    });
}

// ROUTE NOT FOUND

app.use((req, res) =>
{
    res.status(404).json(
        {
            message: 'Route not found'
        }
    );
});


// GLOBAL ERROR HANDLER

app.use((error, req, res, next) =>
{
    console.error(error.name, error.code || '');

    if (error.code === 11000)
    {
          const field = Object.keys(error.keyPattern || {})[0];
          return res.status(409).json(
            {
                message: field ? `${field} already exists` : 'Duplicate record already exists'
            }
        );
    }

    if (
        error.name === 'ValidationError' ||
        error.name === 'CastError' ||
        error.status === 400
    )
    {
        return res.status(400).json(
            {
                message: 'Invalid request data'
            }
        );
    }

    return res.status(500).json(
        {
            message: 'Internal server error'
        }
    );
});


module.exports = app;
