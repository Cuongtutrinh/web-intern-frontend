const API_BASE_URL = 'http://localhost:8080/auth';
const API_USERS_URL = 'http://localhost:8080/api/users';

async function login(username, password) {
    const response = await fetch(`${API_BASE_URL}/token`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username, password }),
    });

    if (!response.ok) {
        throw new Error('Login failed');
    }

    const data = await response.json();
    // Lưu token và thông tin user
    if (data.result && data.result.token) {
        localStorage.setItem('token', data.result.token);
        localStorage.setItem('authenticated', data.result.authenticated);
    }
    return data;
}

async function register(username, password, email) {
    const response = await fetch(`${API_USERS_URL}/createUser`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username, password, email }),
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Registration failed');
    }

    const data = await response.json();
    return data;
}

async function introspect(token) {
    const response = await fetch(`${API_BASE_URL}/introspect`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ token }),
    });

    if (!response.ok) {
        throw new Error('Token validation failed');
    }

    const data = await response.json();
    return data;
}

async function logout() {
    const token = localStorage.getItem('token');
    if (token) {
        try {
            await fetch(`${API_BASE_URL}/logout`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ token })
            });
        } catch (error) {
            console.error('Logout error:', error);
        }
    }
    localStorage.removeItem('token');
    localStorage.removeItem('authenticated');
    window.location.href = '../index.html';
}