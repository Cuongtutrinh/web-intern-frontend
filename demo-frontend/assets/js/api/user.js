const API_USERS_BASE_URL = 'http://localhost:8080/api/users';

async function fetchUserInfo() {
    try {
        const response = await fetch(`${API_USERS_BASE_URL}/myinfo`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        if (!response.ok) {
            throw new Error('Failed to fetch user information');
        }
        return await response.json();
    } catch (error) {
        console.error(error);
        throw error;
    }
}

async function fetchAllUsers() {
    try {
        const response = await fetch(`${API_USERS_BASE_URL}`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        if (!response.ok) {
            throw new Error('Failed to fetch users');
        }
        return await response.json();
    } catch (error) {
        console.error(error);
        throw error;
    }
}

async function updateUserRole(userId, role) {
    try {
        const response = await fetch(`${API_USERS_BASE_URL}/editUsers/${userId}/role`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify({ role })
        });
        if (!response.ok) {
            throw new Error('Failed to update user role');
        }
        return await response.json();
    } catch (error) {
        console.error(error);
        throw error;
    }
}