import { useState } from 'react';
import { apiRequest } from '../api';

function DriverStatus({ token }) {
    const [isOnline, setIsOnline] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const toggleStatus = async () => {
        const newStatus = !isOnline;

        try {
            setLoading(true);
            setError('');

            const response = await apiRequest(
                '/drivers/status',
                'PATCH',
                { isOnline: newStatus },
                token
            );

            setIsOnline(response.isOnline);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div>
            <h2>Driver Availability</h2>

            <h3>
                Status: {isOnline ? 'Online' : 'Offline'}
            </h3>

            <button onClick={toggleStatus} disabled={loading}>
                {loading
                    ? 'Updating...'
                    : isOnline
                    ? 'Go Offline'
                    : 'Go Online'}
            </button>

            {error && <p>{error}</p>}
        </div>
    );
}

export default DriverStatus;
