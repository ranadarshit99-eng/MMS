// API Service for communicating with FastAPI Backend
const API_BASE_URL = 'http://localhost:8000';

class ApiService {
    constructor() {
        this.baseUrl = API_BASE_URL;
        this.token = localStorage.getItem('mms_auth_token');
    }

    // Set auth token
    setToken(token) {
        this.token = token;
        localStorage.setItem('mms_auth_token', token);
    }

    // Clear auth token
    clearToken() {
        this.token = null;
        localStorage.removeItem('mms_auth_token');
    }

    // Get headers
    getHeaders() {
        const headers = {
            'Content-Type': 'application/json'
        };
        if (this.token) {
            headers['Authorization'] = `Bearer ${this.token}`;
        }
        return headers;
    }

    // Generic request method
    async request(endpoint, options = {}) {
        const url = `${this.baseUrl}${endpoint}`;
        const config = {
            ...options,
            headers: {
                ...this.getHeaders(),
                ...options.headers
            }
        };

        try {
            const response = await fetch(url, config);
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.detail || data.message || 'Request failed');
            }

            return { data, error: null };
        } catch (error) {
            console.error(`API Error [${endpoint}]:`, error);
            return { data: null, error: error.message };
        }
    }

    // ============ AUTH ENDPOINTS ============

    async login(email, password) {
        return this.request('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password })
        });
    }

    async signup(userData) {
        return this.request('/auth/signup', {
            method: 'POST',
            body: JSON.stringify(userData)
        });
    }

    async logout() {
        const result = await this.request('/auth/logout', { method: 'POST' });
        this.clearToken();
        return result;
    }

    async getCurrentUser() {
        return this.request('/auth/me');
    }

    // ============ USER ENDPOINTS ============

    async getUsers() {
        return this.request('/users');
    }

    async getUser(userId) {
        return this.request(`/users/${userId}`);
    }

    async updateUser(userId, userData) {
        return this.request(`/users/${userId}`, {
            method: 'PATCH',
            body: JSON.stringify(userData)
        });
    }

    // ============ TEAM ENDPOINTS ============

    async getTeams() {
        return this.request('/teams');
    }

    async getTeam(teamId) {
        return this.request(`/teams/${teamId}`);
    }

    async createTeam(teamData) {
        return this.request('/teams', {
            method: 'POST',
            body: JSON.stringify(teamData)
        });
    }

    async updateTeam(teamId, teamData) {
        return this.request(`/teams/${teamId}`, {
            method: 'PATCH',
            body: JSON.stringify(teamData)
        });
    }

    async deleteTeam(teamId) {
        return this.request(`/teams/${teamId}`, { method: 'DELETE' });
    }

    async getTeamMembers(teamId) {
        return this.request(`/teams/${teamId}/members`);
    }

    async addTeamMember(teamId, memberData) {
        return this.request(`/teams/${teamId}/members`, {
            method: 'POST',
            body: JSON.stringify(memberData)
        });
    }

    async removeTeamMember(teamId, memberId) {
        return this.request(`/teams/${teamId}/members/${memberId}`, { method: 'DELETE' });
    }

    // ============ EQUIPMENT ENDPOINTS ============

    async getEquipment(filters = {}) {
        let endpoint = '/equipment';
        const params = new URLSearchParams();
        
        if (filters.department) params.append('department', filters.department);
        if (filters.category) params.append('category', filters.category);
        if (filters.status) params.append('status', filters.status);
        
        if (params.toString()) {
            endpoint += `?${params.toString()}`;
        }
        
        return this.request(endpoint);
    }

    async getEquipmentById(equipmentId) {
        return this.request(`/equipment/${equipmentId}`);
    }

    async createEquipment(equipmentData) {
        return this.request('/equipment', {
            method: 'POST',
            body: JSON.stringify(equipmentData)
        });
    }

    async updateEquipment(equipmentId, equipmentData) {
        return this.request(`/equipment/${equipmentId}`, {
            method: 'PATCH',
            body: JSON.stringify(equipmentData)
        });
    }

    async deleteEquipment(equipmentId) {
        return this.request(`/equipment/${equipmentId}`, { method: 'DELETE' });
    }

    // ============ MAINTENANCE REQUEST ENDPOINTS ============

    async getRequests(filters = {}) {
        let endpoint = '/requests';
        const params = new URLSearchParams();
        
        if (filters.state) params.append('state', filters.state);
        if (filters.team_id) params.append('team_id', filters.team_id);
        if (filters.equipment_id) params.append('equipment_id', filters.equipment_id);
        if (filters.priority) params.append('priority', filters.priority);
        if (filters.type) params.append('type', filters.type);
        if (filters.overdue !== undefined) params.append('overdue', filters.overdue);
        
        if (params.toString()) {
            endpoint += `?${params.toString()}`;
        }
        
        return this.request(endpoint);
    }

    async getRequestById(requestId) {
        return this.request(`/requests/${requestId}`);
    }

    async createRequest(requestData) {
        return this.request('/requests', {
            method: 'POST',
            body: JSON.stringify(requestData)
        });
    }

    async updateRequest(requestId, requestData) {
        return this.request(`/requests/${requestId}`, {
            method: 'PATCH',
            body: JSON.stringify(requestData)
        });
    }

    async startRequest(requestId) {
        return this.request(`/requests/${requestId}/start`, { method: 'POST' });
    }

    async completeRequest(requestId, durationHours) {
        return this.request(`/requests/${requestId}/complete`, {
            method: 'POST',
            body: JSON.stringify({ duration_hours: durationHours })
        });
    }

    async scrapRequest(requestId) {
        return this.request(`/requests/${requestId}/scrap`, { method: 'POST' });
    }

    async deleteRequest(requestId) {
        return this.request(`/requests/${requestId}`, { method: 'DELETE' });
    }

    async getRequestActivity(requestId) {
        return this.request(`/requests/${requestId}/activity`);
    }

    // ============ REPORT ENDPOINTS ============

    async getStats() {
        return this.request('/reports/stats');
    }

    async getRequestsByTeam() {
        return this.request('/reports/requests-by-team');
    }

    async getRequestsByCategory() {
        return this.request('/reports/requests-by-category');
    }
}

// Global instance
const api = new ApiService();

// Helper function for async operations
async function handleApiCall(apiFunction, ...args) {
    const { data, error } = await apiFunction(...args);
    if (error) {
        showToast(error, 'error');
        return null;
    }
    return data;
}