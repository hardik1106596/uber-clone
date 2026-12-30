
import { useEffect, useState } from 'react';
import { apiRequest } from '../api';

const useLiveDrivers = (token) => {
    const [drivers, setDrivers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!token) {
            setLoading(false);
            return;
        }

        let active = true;

        const fetchDrivers = async () => {
            try {
                const response = await apiRequest(
                    '/admins/drivers/live',
                    'GET',
                    null,
                    token
                );

                if (active) {
                    setDrivers(response.drivers || []);
                    setError('');
                }
            } catch (err) {
                if (active) setError(err.message);
            } finally {
                if (active) setLoading(false);
            }
        };

        fetchDrivers();

        const interval = setInterval(fetchDrivers, 5000);

        return () => {
            active = false;
            clearInterval(interval);
        };
    }, [token]);

    return { drivers, loading, error };
};

export default useLiveDrivers;
