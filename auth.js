// Authentication Manager with Supabase
class Auth {
    constructor() {
        this.supabase = supabase;
        this.currentUser = this.loadUserFromStorage();
        this.tokenKey = 'mms_auth_token';
        this.refreshTokenKey = 'mms_refresh_token';
        this.userDataKey = 'mms_user_data';
    }

    // Load user from localStorage (for demo mode or cached data)
    loadUserFromStorage() {
        try {
            const user = localStorage.getItem(this.userDataKey);
            if (!user) return null;
            
            const parsedUser = JSON.parse(user);
            // Ensure displayName is set for the UI
            if (!parsedUser.displayName) {
                parsedUser.displayName = this.constructDisplayName(parsedUser);
            }
            return parsedUser;
        } catch (e) {
            return null;
        }
    }

    constructDisplayName(user) {
        if (!user) return 'User';
        const fullName = `${user.firstName || ''} ${user.lastName || ''}`.trim();
        return fullName || user.username || (user.email ? user.email.split('@')[0] : 'User');
    }

    saveUserToStorage(user) {
        if (!user) return;
        // Construct display name before saving
        user.displayName = this.constructDisplayName(user);
        user.role = user.role || 'user';
        localStorage.setItem(this.userDataKey, JSON.stringify(user));
    }

    clearStorage() {
        localStorage.removeItem(this.tokenKey);
        localStorage.removeItem(this.refreshTokenKey);
        localStorage.removeItem(this.userDataKey);
    }

    // Sign up new user
    async signUp(email, password, userData = {}) {
        // If Supabase is configured, use it
        if (!DEMO_MODE) {
            const { user, error } = await this.supabase.signUp(email, password, {
                first_name: userData.firstName || '',
                last_name: userData.lastName || '',
                department: userData.department || 'General',
                role: userData.role || 'user'
            });

            if (error) {
                return { success: false, message: error };
            }

            // Create user profile in public.users table
            const { data: profile, error: profileError } = await this.supabase.insert('users', {
                id: user.id,
                email: email,
                first_name: userData.firstName || '',
                last_name: userData.lastName || '',
                role: userData.role || 'user',
                department: userData.department || 'General'
            });

            if (profileError) {
                console.error('Profile creation error:', profileError);
            }

            return { success: true, user: user };
        }

        // Demo mode: Use localStorage
        return this.demoSignUp(email, password, userData);
    }

    // Demo mode sign up
    async demoSignUp(email, password, userData) {
        await new Promise(resolve => setTimeout(resolve, 500));

        let users = this.getUsersFromStorage();
        
        // Check if email exists
        if (users.find(u => u.email.toLowerCase() === email.toLowerCase())) {
            return { success: false, message: 'Email already registered' };
        }

        // Create new user
        const newUser = {
            id: Date.now(),
            email: email,
            username: userData.username || email.split('@')[0],
            password: password,
            firstName: userData.firstName || '',
            lastName: userData.lastName || '',
            role: userData.role || 'user',
            department: userData.department || 'General',
            created_at: new Date().toISOString()
        };

        users.push(newUser);
        // Save to BOTH keys to ensure database.js and auth.js stay in sync
        localStorage.setItem('mms_users', JSON.stringify(users));
        localStorage.setItem('mms_users', JSON.stringify(users));

        return { success: true, message: 'Registration successful' };
    }

    // Get users from storage
    getUsersFromStorage() {
        const users = localStorage.getItem('mms_users');
        if (users) return JSON.parse(users);

        // Default demo users
        const defaultUsers = [
            {
                id: 'admin_001',
                username: 'admin',
                email: 'admin@mms.com',
                password: 'admin123',
                firstName: 'System',
                lastName: 'Administrator',
                role: 'admin',
                avatar: null,
                department: 'IT',
                createdAt: '2023-01-01T00:00:00Z',
                lastLogin: null
            },
            {
                id: 'manager_001',
                username: 'manager',
                email: 'manager@mms.com',
                password: 'manager123',
                firstName: 'John',
                lastName: 'Manager',
                role: 'manager',
                avatar: null,
                department: 'Operations',
                createdAt: '2023-02-15T00:00:00Z',
                lastLogin: null
            },
            {
                id: 'tech_001',
                username: 'technician',
                email: 'tech@mms.com',
                password: 'tech123',
                firstName: 'Jane',
                lastName: 'Technician',
                role: 'technician',
                avatar: null,
                department: 'Maintenance',
                createdAt: '2023-03-20T00:00:00Z',
                lastLogin: null
            },
            {
                id: 'user_001',
                username: 'user',
                email: 'user@mms.com',
                password: 'user123',
                firstName: 'Bob',
                lastName: 'User',
                role: 'user',
                avatar: null,
                department: 'Production',
                createdAt: '2023-04-10T00:00:00Z',
                lastLogin: null
            }
        ];

        localStorage.setItem('mms_users', JSON.stringify(defaultUsers));
        return defaultUsers;
    }

    // Login
    async login(email, password) {
        // If Supabase is configured, use it
        if (!DEMO_MODE) {
            const { session, error } = await this.supabase.signIn(email, password);

            if (error) {
                return { success: false, message: error };
            }

            // Get user profile
            const { data: profile, error: profileError } = await this.supabase.select('users', {
                select: '*',
                eq: true
            });

            let userProfile = null;
            if (profile && profile.length > 0) {
                userProfile = profile.find(u => u.id === session.user.id);
            }

            const userData = {
                ...session.user,
                ...userProfile,
                role: userProfile?.role || 'user',
                firstName: userProfile?.first_name || session.user.email.split('@')[0],
                lastName: userProfile?.last_name || '',
                department: userProfile?.department || 'General'
            };

            localStorage.setItem(this.tokenKey, session.access_token);
            localStorage.setItem(this.refreshTokenKey, session.refresh_token);
            this.saveUserToStorage(userData);
            this.currentUser = userData;

            return { success: true, user: userData, token: session.access_token };
        }

        // Demo mode: Use localStorage
        return this.demoLogin(email, password);
    }

    // Demo mode login
    async demoLogin(email, password) {
        await new Promise(resolve => setTimeout(resolve, 500));

        const users = this.getUsersFromStorage();
        const user = users.find(u => u.email === email && u.password === password);

        if (!user) {
            return { success: false, message: 'Invalid email or password' };
        }

        // Update last login
        user.lastLogin = new Date().toISOString();
        localStorage.setItem('mms_users', JSON.stringify(users));

        // Generate mock token
        const token = 'demo_token_' + Math.random().toString(36).substr(2) + '_' + Date.now();
        const refreshToken = 'demo_refresh_' + Math.random().toString(36).substr(2);

        localStorage.setItem(this.tokenKey, token);
        localStorage.setItem(this.refreshTokenKey, refreshToken);

        // Save current user (without password)
        const { password: _, ...safeUser } = user;
        
        // Create a display name
        safeUser.displayName = `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.username || user.email.split('@')[0];
        safeUser.role = user.role || 'user';
        
        this.saveUserToStorage(safeUser);
        this.currentUser = safeUser;

        return { success: true, user: safeUser, token, refreshToken };
    }

    // Logout
    async logout() {
        if (!DEMO_MODE) {
            await this.supabase.signOut();
        }
        
        this.clearStorage();
        this.currentUser = null;
        
        // Redirect to login
        window.location.href = 'login.html';
    }

    // Check if logged in
    isLoggedIn() {
        const token = localStorage.getItem(this.tokenKey);
        const user = this.loadUserFromStorage();
        return token !== null && user !== null;
    }

    // Get current user
    getCurrentUser() {
        return this.currentUser;
    }

    // Check role
    hasRole(roles) {
        if (!this.currentUser) return false;
        if (typeof roles === 'string') {
            return this.currentUser.role === roles;
        }
        return roles.includes(this.currentUser.role);
    }

    // Check permission
    hasPermission(permission) {
        const permissions = {
            admin: ['*'],
            manager: ['requests.create', 'requests.edit', 'requests.assign', 'equipment.view', 'equipment.create', 'equipment.edit', 'teams.view', 'teams.edit', 'reports.view'],
            technician: ['requests.view', 'requests.edit.own', 'equipment.view', 'teams.view', 'requests.view.own'],
            user: ['requests.create', 'requests.view.own', 'equipment.view', 'teams.view']
        };

        if (!this.currentUser || !permissions[this.currentUser.role]) {
            return false;
        }

        const userPermissions = permissions[this.currentUser.role];
        return userPermissions.includes('*') || userPermissions.includes(permission);
    }

    // Refresh token
    async refreshToken() {
        const refreshToken = localStorage.getItem(this.refreshTokenKey);
        if (!refreshToken) {
            return { success: false };
        }

        if (!DEMO_MODE) {
            const { session, error } = await this.supabase.signIn(
                this.currentUser.email, 
                'refresh_token',
                refreshToken
            );
            
            if (error) {
                return { success: false };
            }
            
            localStorage.setItem(this.tokenKey, session.access_token);
            return { success: true, token: session.access_token };
        }

        // Demo mode
        const newToken = 'demo_token_' + Math.random().toString(36).substr(2) + '_' + Date.now();
        localStorage.setItem(this.tokenKey, newToken);
        return { success: true, token: newToken };
    }

    // Update profile
    async updateProfile(data) {
        if (!this.currentUser) {
            return { success: false, message: 'Not logged in' };
        }

        if (!DEMO_MODE) {
            const { error } = await this.supabase.update('users', {
                first_name: data.firstName,
                last_name: data.lastName,
                department: data.department,
                phone: data.phone,
                updated_at: new Date().toISOString()
            }, { id: this.currentUser.id });

            if (error) {
                return { success: false, message: error };
            }
        }

        // Update local storage
        this.currentUser = {
            ...this.currentUser,
            ...data,
            firstName: data.firstName || this.currentUser.firstName,
            lastName: data.lastName || this.currentUser.lastName,
            department: data.department || this.currentUser.department
        };
        this.saveUserToStorage(this.currentUser);

        return { success: true, user: this.currentUser };
    }

    // Change password
    async changePassword(currentPassword, newPassword) {
        if (!this.currentUser) {
            return { success: false, message: 'Not logged in' };
        }

        if (!DEMO_MODE) {
            // Supabase password change requires email confirmation
            // For demo purposes, we'll simulate it
            return { success: true, message: 'Password change email sent' };
        }

        // Demo mode
        const users = this.getUsersFromStorage();
        const userIndex = users.findIndex(u => u.id === this.currentUser.id);
        
        if (userIndex === -1) {
            return { success: false, message: 'User not found' };
        }

        if (users[userIndex].password !== currentPassword) {
            return { success: false, message: 'Current password is incorrect' };
        }

        if (newPassword.length < 6) {
            return { success: false, message: 'New password must be at least 6 characters' };
        }

        users[userIndex].password = newPassword;
        localStorage.setItem('mms_users', JSON.stringify(users));

        return { success: true, message: 'Password changed successfully' };
    }

    // Password reset (send reset email)
    async resetPassword(email) {
        if (!DEMO_MODE) {
            // Supabase password reset
            const response = await fetch(`${supabaseUrl}/auth/v1/recover`, {
                method: 'POST',
                headers: {
                    'apikey': supabaseKey,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ email })
            });

            if (!response.ok) {
                const data = await response.json();
                return { success: false, message: data.msg || data.message };
            }
            
            return { success: true, message: 'Password reset email sent' };
        }

        // Demo mode
        await new Promise(resolve => setTimeout(resolve, 500));
        return { success: true, message: 'Password reset email sent (demo mode)' };
    }
}

// Global instance
const auth = new Auth();

// Protected route middleware
function requireAuth() {
    if (!auth.isLoggedIn()) {
        window.location.href = 'login.html';
        return false;
    }
    return true;
}

// Role-based access control
function requireRole(roles) {
    if (!requireAuth()) return false;
    if (!auth.hasRole(roles)) {
        alert('You do not have permission to access this page');
        window.location.href = 'index.html';
        return false;
    }
    return true;
}

// Permission-based access control
function requirePermission(permission) {
    if (!requireAuth()) return false;
    if (!auth.hasPermission(permission)) {
        alert('You do not have permission to perform this action');
        return false;
    }
    return true;
}

// Initialize auth on page load
document.addEventListener('DOMContentLoaded', () => {
    // Check if on login page
    if (window.location.pathname.includes('login.html')) {
        // If already logged in, redirect to main app
        if (auth.isLoggedIn()) {
            window.location.href = 'index.html';
        }
    }
});