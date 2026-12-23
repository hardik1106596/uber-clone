import { useState } from 'react';
import AuthForm from './components/AuthForm';
import AccountDashboard from './components/AccountDashboard';
import AdminDashboard from './components/AdminDashboard';
import './App.css';

function App() {
    const [role, setRole] = useState('user');

    const [tokens, setTokens] = useState({
        user: null,
        driver: null,
        admin: null
    });

    const roles = [
        { value: 'user', label: 'Passenger' },
        { value: 'driver', label: 'Driver' },
        { value: 'admin', label: 'Admin' }
    ];

    function handleLogin(accountRole, token) {
        setTokens(previous => ({
            ...previous,
            [accountRole]: token
        }));
    }

    function handleLogout(accountRole) {
        setTokens(previous => ({
            ...previous,
            [accountRole]: null
        }));
    }

    return (
        <>
            <header className="navbar">
                <h1>UBER</h1>
                <span>Backend Testing Portal</span>
            </header>

            <main className="container">
                <nav className="role-selector">
                    {roles.map(item => (
                        <button
                            key={item.value}
                            className={role === item.value ? 'active' : 'secondary'}
                            onClick={() => setRole(item.value)}
                        >
                            {item.label} {tokens[item.value] && '✓'}
                        </button>
                    ))}
                </nav>

                {!tokens[role] ? (
                    <AuthForm
                        key={role}
                        role={role}
                        onLogin={token => handleLogin(role, token)}
                    />
                ) : role === 'admin' ? (
                    <AdminDashboard
                        token={tokens.admin}
                        onLogout={() => handleLogout('admin')}
                    />
                ) : (
                    <AccountDashboard
                        key={role}
                        role={role}
                        token={tokens[role]}
                        onLogout={() => handleLogout(role)}
                    />
                )}
            </main>
        </>
    );
}

export default App;
