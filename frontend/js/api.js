
const API_BASE_URL = (window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost') && window.location.port !== '5000'
    ? 'http://127.0.0.1:5000/api'
    : '/api';

async function apiRequest(endpoint, method = 'GET', data = null) {
    const headers = { 'Content-Type': 'application/json' };
    if (window.state && window.state.token) {
        headers['Authorization'] = `Bearer ${window.state.token}`;
    }

    const config = { method, headers };
    if (data) {
        config.body = JSON.stringify(data);
    }

    try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
        
        let resData;
        const contentType = response.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
            resData = await response.json();
        } else {
            const text = await response.text();
            resData = { message: text || `HTTP Error ${response.status}` };
        }

        if (!response.ok) {
            if (response.status === 401 && window.state && window.state.token) {
                showToast('Session expired. Please log in again.', 'error');
                if (typeof handleLogout === 'function') {
                    handleLogout();
                }
            }
            throw new Error(resData.message || 'API request failed');
        }

        return resData;
    } catch (error) {
        console.error(`[API Error] ${endpoint}:`, error.message);
        throw error;
    }
}
window.apiRequest = apiRequest;