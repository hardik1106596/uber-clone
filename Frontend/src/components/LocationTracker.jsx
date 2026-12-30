import { useEffect, useRef, useState } from 'react';
import { apiRequest } from '../api';

function LocationTracker({ role, token }) {
    const [sharing, setSharing] = useState(false);
    const [message, setMessage] = useState('');
    const watchId = useRef(null);
    const lastSent = useRef(0);

    function startTracking()
    {
        if (!navigator.geolocation)
        {
            setMessage('GPS is not supported by this browser');
            return;
        }

        setMessage('Requesting location permission...');

        watchId.current = navigator.geolocation.watchPosition(
            async (position) => {
                const now = Date.now();

                // Send updates at most once every 5 seconds
                if (now - lastSent.current < 5000) return;

                lastSent.current = now;

                const { latitude, longitude } = position.coords;

                try {
                    await apiRequest(
                        `/${role}s/location`,
                        'PATCH',
                        { latitude, longitude },
                        token
                    );

                    setMessage('Location updated successfully');
                } catch (error) {
                    setMessage(error.message);
                }
            },
            (error) => {
                setMessage(error.message);
                stopTracking();
            },
            {
                enableHighAccuracy: true,
                maximumAge: 3000,
                timeout: 15000
            }
        );

        setSharing(true);
    }

    function stopTracking() {
        if (watchId.current !== null) {
            navigator.geolocation.clearWatch(watchId.current);
            watchId.current = null;
        }

        setSharing(false);
        setMessage('Location sharing stopped');
    }

    useEffect(() => {
        return () => {
            if (watchId.current !== null) {
                navigator.geolocation.clearWatch(watchId.current);
            }
        };
    }, []);

    return (
        <div className="panel">
            <h3>Location Sharing</h3>

            <p>{message || 'Location sharing is currently off'}</p>

            {!sharing ? (
                <button onClick={startTracking}>
                    Start Sharing Location
                </button>
            ) : (
                <button onClick={stopTracking}>
                    Stop Sharing Location
                </button>
            )}
        </div>
    );
}

export default LocationTracker;
