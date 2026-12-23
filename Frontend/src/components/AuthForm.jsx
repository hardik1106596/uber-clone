import { useState } from 'react';
import { apiRequest } from '../api';

function AuthForm({ role, onLogin }) {
    const [mode, setMode] = useState('login');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const [form, setForm] = useState({
        firstname: '',
        lastname: '',
        email: '',
        password: '',
        adminId: '',
        phone: '',
        licenceNumber: '',
        color: '',
        plate: '',
        capacity: 4,
        vehicleType: 'car'
    });

    const roleName = role === 'user' ? 'Passenger'
        : role === 'driver' ? 'Driver' : 'Admin';

    function handleChange(event) {
        setForm(previous => ({
            ...previous,
            [event.target.name]: event.target.value
        }));
    }

    async function handleSubmit(event) {
        event.preventDefault();
        setError('');
        setLoading(true);

        try {
            const body = role === 'admin'
                ? { adminId: form.adminId, password: form.password }
                : { email: form.email, password: form.password };

            if (mode === 'register') {
                body.fullname = {
                    firstname: form.firstname,
                    lastname: form.lastname
                };

                if (role === 'driver') {
                    body.phone = form.phone;
                    body.licenceNumber = form.licenceNumber;

                    body.vehicle = {
                        color: form.color,
                        plate: form.plate,
                        capacity: Number(form.capacity),
                        vehicleType: form.vehicleType
                    };
                }
            }

            const data = await apiRequest(`/${role}s/${mode}`, 'POST', body);
            const token = data.token || data.tokenl;

            if (!token) {
                throw new Error('Token missing from server response');
            }

            onLogin(token);
        } catch (error) {
            setError(error.message);
        } finally {
            setLoading(false);
        }
    }

    function renderField(name, label, type = 'text') {
        return (
            <label>
                {label}
                <input
                    name={name}
                    type={type}
                    value={form[name]}
                    onChange={handleChange}
                    required
                />
            </label>
        );
    }

    function changeMode() {
        setMode(mode === 'login' ? 'register' : 'login');
        setError('');
    }

    return (
        <div className="auth-card">
            <h2>{roleName} {mode === 'login' ? 'Login' : 'Registration'}</h2>
            <p className="subtitle">Enter your account details</p>

            <form onSubmit={handleSubmit}>
                {mode === 'register' && (
                    <>
                        {renderField('firstname', 'First Name')}
                        {renderField('lastname', 'Last Name')}
                    </>
                )}

                {role === 'admin'
                    ? renderField('adminId', 'Admin ID')
                    : renderField('email', 'Email', 'email')
                }

                {renderField('password', 'Password', 'password')}

                {role === 'driver' && mode === 'register' && (
                    <>
                        <h3>Driver Details</h3>
                        {renderField('phone', 'Mobile Number', 'tel')}
                        {renderField('licenceNumber', 'Licence Number')}

                        <h3>Vehicle Details</h3>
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

                {error && <p className="error">{error}</p>}

                <button type="submit" disabled={loading}>
                    {loading ? 'Please wait...' : mode === 'login' ? 'Login' : 'Register'}
                </button>
            </form>

            {role !== 'admin' && (
                <button className="link-button" onClick={changeMode}>
                    {mode === 'login'
                        ? 'Create New Account'
                        : 'Already registered? Login'
                    }
                </button>
            )}
        </div>
    );
}

export default AuthForm;
