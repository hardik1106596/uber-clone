const dotenv = require('dotenv');
dotenv.config();
const http = require('http');
const app = require('./app');
const connectToDb = require('./db/db');
const userModel = require('./models/user.model');
const driverModel = require('./models/driver.model');
const sessionModel = require('./models/session.model');
const blacklistTokenModel = require('./models/blacklistToken.model');
const port = process.env.PORT || 3000;
const server = http.createServer(app);


async function startServer()
{
    try
    {
        if (
            !process.env.DB_CONNECT ||
            !process.env.JWT_SECRET ||
            !process.env.ADMIN_ID ||
            !process.env.ADMIN_PASSWORD_HASH
        )
        {
            throw new Error(
                'Missing required environment variables'
            );
        }

        if (
            !/^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/
                .test(process.env.ADMIN_PASSWORD_HASH)
        )
        {
            throw new Error('Invalid Admin password hash');
        }

        await connectToDb();

        await userModel.init();
        await driverModel.init();
        await sessionModel.init();
        await blacklistTokenModel.init();

        server.listen(port, () =>
        {
            console.log(
                `Server is running on port ${port}`
            );

            console.log(
                `http://localhost:${port}`
            );
        });
    }

    catch (error)
    {
        console.error(
            'Server startup failed:',
            error.message
        );

        process.exit(1);
    }
}


startServer();
