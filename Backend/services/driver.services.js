const driverModel = require('../models/driver.model');
// 1. CREATE DRIVER

module.exports.createDriver = async ({
    firstname,
    lastname,
    email,
    password,
    phone,
    licenceNumber,
    color,
    plate,
    capacity,
    vehicleType
}) =>
{
    const driver = await driverModel.create(
        {
            fullname:
            {
                firstname,
                lastname
            },
            email,
            password,
            phone,
            licenceNumber,
            vehicle:
            {
                color,
                plate,
                capacity,
                vehicleType
            }
        }
    );

    return driver;
};

// 2. FIND DRIVER BY EMAIL

module.exports.getDriverByEmail = async (email) =>
{
    const driver = await driverModel .findOne({ email }) .select('+password');
    return driver;
};


// 3. FIND DRIVER BY ID

module.exports.getDriverById = async (id) =>
{
    const driver = await driverModel.findById(id);
    return driver;
};


// 4. CHECK DUPLICATE DRIVER

module.exports.checkDuplicateDriver = async (data, id) =>
{
    const conditions = [];

    if (data.email !== undefined)
    {
        conditions.push({ email: data.email });
    }

    if (data.phone !== undefined)
    {
        conditions.push({ phone: data.phone });
    }

    if (data.licenceNumber !== undefined)
    {
        conditions.push(
            {
                licenceNumber: data.licenceNumber
            }
        );
    }

    if (data['vehicle.plate'] !== undefined)
    {
        conditions.push(
            {
                'vehicle.plate': data['vehicle.plate']
            }
        );
    }

    if (conditions.length === 0)
    {
        return null;
    }

    const query = { $or: conditions };

    if (id)
    {
        query._id = { $ne: id };
    }
    return await driverModel.findOne(query);
};

// 5. UPDATE DRIVER

module.exports.updateDriver = async (id, data) =>
{
    const driver = await driverModel.findByIdAndUpdate(
        id,
        {
            $set: data
        },
        {
            new: true,
            runValidators: true
        }
    );
    return driver;
};


// 6. DELETE DRIVER

module.exports.deleteDriver = async (id) =>
{
    const driver = await driverModel.findByIdAndDelete(id);
    return driver;
};
