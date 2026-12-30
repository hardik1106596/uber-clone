import { useEffect, useState } from 'react';
import { apiRequest } from '../api';
import LiveDriverMap from './admin/LiveDriverMap';
import useLiveDrivers from '../hooks/useLiveDrivers';

function AdminDashboard({ token, onLogout }) {
    const [stats, setStats] = useState(null);
    const [records, setRecords] = useState([]);
    const [tab, setTab] = useState('users');
    const [search, setSearch] = useState('');
    const [status, setStatus] = useState('');
    const [selected, setSelected] = useState(null);
    const [error, setError] = useState('');
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);

    const { drivers: liveDrivers, loading: liveLoading, error: liveError } = useLiveDrivers(token);

    async function loadStats() {
        try {
            const data = await apiRequest('/admins/dashboard', 'GET', null, token);
            setStats(data);
        } catch (error) {
            setError(error.message);
        }
    }

    async function loadRecords() {
        try {
            const query = new URLSearchParams({
                page: String(page),
                limit: '10'
            });

            if (tab !== 'activity') {
                query.set('search', search);
                query.set('status', status);
            }

            const data = await apiRequest(`/admins/${tab}?${query}`, 'GET', null, token);

            setRecords(data[tab] || []);
            setTotalPages(data.totalPages || 1);
        } catch (error) {
            setError(error.message);
        }
    }

    useEffect(() => {
        loadStats();
    }, [token]);

    useEffect(() => {
        loadRecords();
    }, [tab, search, status, page, token]);

    async function refresh() {
        setError('');
        await Promise.all([loadStats(), loadRecords()]);
    }

    async function viewDetails(id) {
        try {
            const data = await apiRequest(`/admins/${tab}/${id}`, 'GET', null, token);
            setSelected(data.user || data.driver);
        } catch (error) {
            setError(error.message);
        }
    }

    async function logout() {
        try {
            await apiRequest('/admins/logout', 'POST', null, token);
            onLogout();
        } catch (error) {
            setError(error.message);
        }
    }

    function changeTab(value) {
        if (value === tab) return;

        setTab(value);
        setPage(1);
        setRecords([]);
        setSelected(null);
        setError('');
    }

    const cards = stats ? [
        ['Total Accounts', stats.overview.totalAccounts],
        ['Logged-in Accounts', stats.overview.loggedInAccounts],
        ['Logged-out Accounts', stats.overview.loggedOutAccounts],
        ['Total Passengers', stats.passengers.total],
        ['Logged-in Passengers', stats.passengers.loggedIn],
        ['Logged-out Passengers', stats.passengers.loggedOut],
        ['Total Drivers', stats.drivers.total],
        ['Logged-in Drivers', stats.drivers.loggedIn],
        ['Logged-out Drivers', stats.drivers.loggedOut],
        ['Verified Drivers', stats.drivers.verified],
        ['Unverified Drivers', stats.drivers.unverified],
        ['Cars', stats.drivers.vehicles.car],
        ['Motorcycles', stats.drivers.vehicles.motorcycle],
        ['Autos', stats.drivers.vehicles.auto]
    ] : [];

    return (
        <div className="dashboard">
            <div className="heading">
                <h2>Admin Dashboard</h2>

                <div className="actions">
                    <button onClick={refresh}>Refresh</button>
                    <button onClick={logout}>Logout</button>
                </div>
            </div>

            {error && <p className="error">{error}</p>}

            <div className="stats-grid">
                {cards.map(([label, value]) => (
                    <div className="stat-card" key={label}>
                        <p>{label}</p>
                        <h2>{value}</h2>
                    </div>
                ))}
            </div>

            <div className="panel">
                <div className="actions">
                    <button
                        className={tab === 'users' ? 'active' : 'secondary'}
                        onClick={() => changeTab('users')}
                    >
                        Passengers
                    </button>

                    <button
                        className={tab === 'drivers' ? 'active' : 'secondary'}
                        onClick={() => changeTab('drivers')}
                    >
                        Drivers
                    </button>

                    <button
                        className={tab === 'activity' ? 'active' : 'secondary'}
                        onClick={() => changeTab('activity')}
                    >
                        Activity
                    </button>
                </div>

                {tab !== 'activity' && (
                    <div className="filters">
                        <input
                            placeholder="Search name or email"
                            value={search}
                            onChange={event => {
                                setSearch(event.target.value);
                                setPage(1);
                            }}
                        />

                        <select
                            value={status}
                            onChange={event => {
                                setStatus(event.target.value);
                                setPage(1);
                            }}
                        >
                            <option value="">All Accounts</option>
                            <option value="loggedIn">Logged In</option>
                            <option value="loggedOut">Logged Out</option>
                        </select>
                    </div>
                )}

                <div className="table-container">
                    {tab === 'activity' ? (
                        <table>
                            <thead>
                                <tr>
                                    <th>Account ID</th>
                                    <th>Role</th>
                                    <th>Login Time</th>
                                    <th>Logout Time</th>
                                    <th>Status</th>
                                </tr>
                            </thead>

                            <tbody>
                                {records.map(item => (
                                    <tr key={item._id}>
                                        <td>{item.accountId}</td>
                                        <td>{item.role}</td>

                                        <td>
                                            {new Date(item.loginAt).toLocaleString()}
                                        </td>

                                        <td>
                                            {item.logoutAt
                                                ? new Date(item.logoutAt).toLocaleString()
                                                : '-'
                                            }
                                        </td>

                                        <td>{item.status}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    ) : (
                        <table>
                            <thead>
                                <tr>
                                    <th>Name</th>
                                    <th>Email</th>

                                    {tab === 'drivers' && (
                                        <>
                                            <th>Phone</th>
                                            <th>Vehicle</th>
                                        </>
                                    )}

                                    <th>Status</th>
                                    <th>Details</th>
                                </tr>
                            </thead>

                            <tbody>
                                {records.map(item => (
                                    <tr key={item._id}>
                                        <td>
                                            {item.fullname?.firstname} {item.fullname?.lastname}
                                        </td>

                                        <td>{item.email}</td>

                                        {tab === 'drivers' && (
                                            <>
                                                <td>{item.phone}</td>
                                                <td>{item.vehicle?.vehicleType}</td>
                                            </>
                                        )}

                                        <td>
                                            <span className={item.isLoggedIn ? 'online' : 'offline'}>
                                                {item.isLoggedIn ? 'Logged In' : 'Logged Out'}
                                            </span>
                                        </td>

                                        <td>
                                            <button onClick={() => viewDetails(item._id)}>
                                                View
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}

                    {!records.length && <p>No records found.</p>}
                </div>

                <div className="pagination">
                    <button
                        disabled={page <= 1}
                        onClick={() => setPage(page - 1)}
                    >
                        Previous
                    </button>

                    <span>Page {page} of {totalPages}</span>

                    <button
                        disabled={page >= totalPages}
                        onClick={() => setPage(page + 1)}
                    >
                        Next
                    </button>
                </div>
            </div>

            <section className="panel">
                <h2>Live Driver Map</h2>

                {liveLoading && <p>Loading live drivers...</p>}

                {liveError && (
                    <p className="error">{liveError}</p>
                )}

                {!liveLoading && !liveError && (
                    <>
                        <LiveDriverMap drivers={liveDrivers} />

                        <h3>Online Drivers: {liveDrivers.length}</h3>
                    </>
                )}
            </section>

            {selected && (
                <div className="panel">
                    <div className="heading">
                        <h3>Account Details</h3>
                        <button onClick={() => setSelected(null)}>Close</button>
                    </div>

                    <p>
                        <strong>Name:</strong> {selected.fullname?.firstname} {selected.fullname?.lastname}
                    </p>

                    <p><strong>Email:</strong> {selected.email}</p>
                    <p><strong>ID:</strong> {selected._id}</p>
                    <p><strong>Status:</strong> {selected.isLoggedIn ? 'Logged In' : 'Logged Out'}</p>

                    {selected.vehicle && (
                        <>
                            <h3>Driver Details</h3>
                            <p><strong>Phone:</strong> {selected.phone}</p>
                            <p><strong>Licence:</strong> {selected.licenceNumber}</p>
                            <p><strong>Vehicle:</strong> {selected.vehicle.vehicleType}</p>
                            <p><strong>Plate:</strong> {selected.vehicle.plate}</p>
                            <p><strong>Colour:</strong> {selected.vehicle.color}</p>
                            <p><strong>Capacity:</strong> {selected.vehicle.capacity}</p>
                            <p><strong>Verified:</strong> {selected.isVerified ? 'Yes' : 'No'}</p>
                        </>
                    )}
                </div>
            )}
        </div>

    );
}

export default AdminDashboard;
