import { useEffect, useState } from 'react';
import { apiRequest } from '../api';
import LocationTracker from './LocationTracker';

function AccountDashboard({ role, token, onLogout }) {
    const [profile, setProfile] = useState(null);
    const [form, setForm] = useState({});
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const [loading, setLoading] = useState(false);
    const [statusLoading, setStatusLoading] = useState(false);

    const base = `/${role}s`;
    const roleName = role === 'user' ? 'Passenger' : 'Driver';

    async function loadProfile() {
        try {
            const data = await apiRequest(`${base}/profile`, 'GET', null, token);
            const account = data[role] || data;

            if (!account.fullname) {
                throw new Error('Invalid profile response');
            }

            setProfile(account);

            setForm({
                firstname: account.fullname.firstname,
                lastname: account.fullname.lastname || '',
                email: account.email,
                phone: account.phone || '',
                licenceNumber: account.licenceNumber || '',
                color: account.vehicle?.color || '',
                plate: account.vehicle?.plate || '',
                capacity: account.vehicle?.capacity || 4,
                vehicleType: account.vehicle?.vehicleType || 'car',
                currentPassword: '',
                password: ''
            });

            setError('');
        } catch (error) {
            setError(error.message);
        }
    }

    useEffect(() => {
        loadProfile();
    }, [role, token]);

    function handleChange(event) {
        setForm(previous => ({
            ...previous,
            [event.target.name]: event.target.value
        }));
    }

    async function updateProfile(event) {
        event.preventDefault();
        setError('');
        setMessage('');
        setLoading(true);

        try {
            const body = {};

            if (
                form.firstname !== profile.fullname.firstname ||
                form.lastname !== (profile.fullname.lastname || '')
            ) {
                body.fullname = {
                    firstname: form.firstname,
                    lastname: form.lastname
                };
            }

            if (form.email !== profile.email) {
                body.email = form.email;
            }

            if (form.password) {
                body.password = form.password;
            }

            if (form.currentPassword) {
                body.currentPassword = form.currentPassword;
            }

            if (role === 'driver') {
                if (form.phone !== (profile.phone || '')) {
                    body.phone = form.phone;
                }

                if (form.licenceNumber !== (profile.licenceNumber || '')) {
                    body.licenceNumber = form.licenceNumber;
                }

                const vehicle = {
                    color: form.color,
                    plate: form.plate,
                    capacity: Number(form.capacity),
                    vehicleType: form.vehicleType
                };

                const changed = Object.keys(vehicle).some(
                    key => vehicle[key] !== profile.vehicle?.[key]
                );

                if (changed) {
                    body.vehicle = vehicle;
                }
            }

            if (!Object.keys(body).length) {
                setMessage('No changes to update');
                return;
            }

            const data = await apiRequest(`${base}/update`, 'PATCH', body, token);

            if (form.password) {
                alert('Password Updated. Please login again.');
                onLogout();
                return;
            }

            await loadProfile();
            setMessage(data.message || 'Profile updated successfully');
        } catch (error) {
            setError(error.message);
        } finally {
            setLoading(false);
        }
    }

    async function toggleDriverStatus()
    {
            const newStatus = !profile.isOnline;

            try {
                setStatusLoading(true);
                setError('');
                setMessage('');

                const data = await apiRequest(
                    '/drivers/status',
                    'PATCH',
                    { isOnline: newStatus },
                    token
                );

                setProfile(previous => ({
                    ...previous,
                    isOnline: data.isOnline
                }));

                setMessage(data.message);
            } catch (error) {
                setError(error.message);
            } finally {
                setStatusLoading(false);
            }
        }

    async function logout() {
        try {
            await apiRequest(`${base}/logout`, 'POST', null, token);
            onLogout();
        } catch (error) {
            setError(error.message);
        }
    }

    async function deleteAccount() {
        if (!form.currentPassword) {
            setError('Enter your current password first');
            return;
        }

        if (!window.confirm('Permanently delete your account?')) {
            return;
        }

        try {
            await apiRequest(`${base}/delete`, 'DELETE', {
                password: form.currentPassword
            }, token);

            alert('Account deleted successfully');
            onLogout();
        } catch (error) {
            setError(error.message);
        }
    }

    function renderField(name, label, type = 'text', required = true) {
        return (
            <label>
                {label}
                <input
                    name={name}
                    type={type}
                    value={form[name] ?? ''}
                    onChange={handleChange}
                    required={required}
                />
            </label>
        );
    }

    return (
        <div className="dashboard">
            <div className="heading">
                <h2>{roleName} Dashboard</h2>
                <button onClick={logout}>Logout</button>
            </div>

            {error && <p className="error">{error}</p>}
            {message && <p className="success">{message}</p>}

            {profile ? (
                <div className="profile-grid">
                    <div className="panel">
                        <h3>My Profile</h3>

                        <p>
                            <strong>Name: </strong>
                            {profile.fullname.firstname} {profile.fullname.lastname}
                        </p>

                        <p><strong>Email:</strong> {profile.email}</p>
                        <p><strong>Account ID:</strong> {profile._id}</p>

                        {role === 'driver' && (
                            <>
                                <h3>Driver Information</h3>
                                <p><strong>Phone:</strong> {profile.phone}</p>
                                <p><strong>Licence:</strong> {profile.licenceNumber}</p>

                                <h3>Vehicle Information</h3>
                                <p><strong>Type:</strong> {profile.vehicle?.vehicleType}</p>
                                <p><strong>Plate:</strong> {profile.vehicle?.plate}</p>
                                <p><strong>Colour:</strong> {profile.vehicle?.color}</p>
                                <p><strong>Capacity:</strong> {profile.vehicle?.capacity}</p>
                                <p><strong>Verified:</strong> {profile.isVerified ? 'Yes' : 'No'}</p>

                                <div className="driver-availability">
                                    <h3>Driver Availability</h3>

                                    <p>
                                        <strong>Status: </strong>
                                        <span style={{
                                            color: profile.isOnline ? 'green' : 'red',
                                            fontWeight: 'bold'
                                        }}>
                                            {profile.isOnline ? 'Online' : 'Offline'}
                                        </span>
                                    </p>

                                    <button
                                        onClick={toggleDriverStatus}
                                        disabled={statusLoading}
                                    >
                                        {statusLoading ? 'Updating...' : profile.isOnline ? 'Go Offline'
                                                : 'Go Online'}
                                    </button>
                                </div>
                            </>
                        )}

                        <button onClick={loadProfile}>Refresh Profile</button>
                    </div>

                    <LocationTracker role={role} token={token} />

                    <div className="panel">
                        <h3>Update Profile</h3>

                        <form onSubmit={updateProfile}>
                            {renderField('firstname', 'First Name')}
                            {renderField('lastname', 'Last Name')}
                            {renderField('email', 'Email', 'email')}

                            {role === 'driver' && (
                                <>
                                    {renderField('phone', 'Mobile Number', 'tel')}
                                    {renderField('licenceNumber', 'Licence Number')}
                                    {renderField('color', 'Vehicle Colour')}
                                    {renderField('plate', 'Vehicle Plate')}
                                    {renderField('capacity', 'Capacity', 'number')}

                                    <label>
                                        Vehicle Type
                                        <select
                                            name="vehicleType"
                                            value={form.vehicleType}
                                            onChange={handleChange}
                                        >
                                            <option value="car">Car</option>
                                            <option value="motorcycle">Motorcycle</option>
                                            <option value="auto">Auto</option>
                                        </select>
                                    </label>
                                </>
                            )}

                            {renderField('currentPassword', 'Current Password', 'password', false)}
                            {renderField('password', 'New Password (Optional)', 'password', false)}

                            <button type="submit" disabled={loading}>
                                {loading ? 'Updating...' : 'Update Profile'}
                            </button>
                        </form>

                        <button className="danger-button" onClick={deleteAccount}>
                            Delete Account
                        </button>
                    </div>
                </div>
            ) : (
                <button onClick={loadProfile}>Load Profile</button>
            )}
        </div>
    );
}

export default AccountDashboard;
