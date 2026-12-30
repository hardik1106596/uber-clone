
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

const LiveDriverMap = ({ drivers = [] }) => {
    const validDrivers = drivers.filter(driver => {
        const coordinates = driver.location?.coordinates;

        return (
            driver.isOnline &&
            Array.isArray(coordinates) &&
            coordinates.length === 2 &&
            coordinates.every(Number.isFinite)
        );
    });

    return (
        <div style={{ height: '450px', width: '100%' }}>
            <MapContainer
                center={[23.0225, 72.5714]}
                zoom={12}
                style={{ height: '100%', width: '100%' }}
            >
                <TileLayer
                    attribution='&copy; OpenStreetMap contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />

                {validDrivers.map(driver => {
                    const [longitude, latitude] =
                        driver.location.coordinates;

                    return (
                        <Marker
                            key={driver._id}
                            position={[latitude, longitude]}
                        >
                            <Popup>
                                <strong>
                                    {driver.fullname?.firstname}{' '}
                                    {driver.fullname?.lastname}
                                </strong>
                                <br />
                                Status: Online
                            </Popup>
                        </Marker>
                    );
                })}
            </MapContainer>
        </div>
    );
};

export default LiveDriverMap;
