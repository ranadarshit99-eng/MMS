// Database Manager (Simulated Backend)
class Database {
    constructor() {
        this.initialized = false;
    }

    init() {
        if (this.initialized) return;
        
        this.seedData();
        this.initialized = true;
    }

    // Generic CRUD operations
    get(key) {
        const data = localStorage.getItem(`mms_${key}`);
        return data ? JSON.parse(data) : null;
    }

    set(key, value) {
        localStorage.setItem(`mms_${key}`, JSON.stringify(value));
    }

    // Generate unique ID
    generateId(collection) {
        const items = this.get(collection) || [];
        return items.length > 0 ? Math.max(...items.map(i => i.id)) + 1 : 1;
    }

    // Generate request number
    generateRequestNumber() {
        const requests = this.get('requests') || [];
        const year = new Date().getFullYear();
        const count = requests.filter(r => r.request_number.includes(year)).length + 1;
        return `MR-${year}-${String(count).padStart(3, '0')}`;
    }

    // Format date helpers
    formatDate(dateStr) {
        if (!dateStr) return '-';
        const date = new Date(dateStr);
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    }

    formatDateTime(dateStr) {
        if (!dateStr) return '-';
        const date = new Date(dateStr);
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    }

    formatDateForInput(dateStr) {
        if (!dateStr) return '';
        return new Date(dateStr).toISOString().slice(0, 16);
    }

    // Check if overdue
    isOverdue(scheduledDate, state) {
        if (!scheduledDate || state === 'Repaired' || state === 'Scrap') return false;
        return new Date(scheduledDate) < new Date();
    }

    // Seed initial data
    seedData() {
        if (this.get('initialized')) return;

        // Users
        const users = [
            { id: 'admin_001', username: 'admin', email: 'admin@mms.com', password: 'admin123', firstName: 'System', lastName: 'Administrator', role: 'admin', department: 'IT', created_at: new Date().toISOString() },
            { id: 'manager_001', username: 'manager', email: 'manager@mms.com', password: 'manager123', firstName: 'John', lastName: 'Manager', role: 'manager', department: 'Operations', created_at: new Date().toISOString() },
            { id: 'tech_001', username: 'technician', email: 'tech@mms.com', password: 'tech123', firstName: 'Jane', lastName: 'Technician', role: 'technician', department: 'Maintenance', created_at: new Date().toISOString() },
            { id: 'user_001', username: 'user', email: 'user@mms.com', password: 'user123', firstName: 'Alice', lastName: 'User', role: 'user', department: 'Production', created_at: new Date().toISOString() }
        ];
        this.set('users', users);
        // Sync with mms_users for auth consistency
        localStorage.setItem('mms_users', JSON.stringify(users));

        // Teams
        const teams = [
            { id: 1, name: 'Mechanics', description: 'Team specialized in mechanical repairs', specialization: 'Mechanical repairs', created_at: new Date().toISOString() },
            { id: 2, name: 'Electricians', description: 'Team specialized in electrical systems', specialization: 'Electrical systems', created_at: new Date().toISOString() },
            { id: 3, name: 'IT Support', description: 'Team for computers and networks', specialization: 'Computers and networks', created_at: new Date().toISOString() },
            { id: 4, name: 'HVAC Technicians', description: 'Heating and cooling specialists', specialization: 'Heating and cooling', created_at: new Date().toISOString() }
        ];
        this.set('teams', teams);

        // Team Members
        const teamMembers = [
            { id: 1, team_id: 1, user_id: 3, name: 'John Doe', role: 'Lead', joined_date: '2023-01-15' },
            { id: 2, team_id: 2, user_id: 4, name: 'Jane Smith', role: 'Technician', joined_date: '2023-02-20' },
            { id: 3, team_id: 3, user_id: 5, name: 'Mike Johnson', role: 'Technician', joined_date: '2023-03-10' },
            { id: 4, team_id: 4, user_id: 6, name: 'Sarah Wilson', role: 'Lead', joined_date: '2023-04-05' },
            { id: 5, team_id: 1, user_id: 7, name: 'Bob Brown', role: 'Assistant', joined_date: '2023-05-12' },
            { id: 6, team_id: 3, user_id: 8, name: 'Alice Brown', role: 'Technician', joined_date: '2023-06-01' }
        ];
        this.set('teamMembers', teamMembers);

        // Equipment
        const equipment = [
            { id: 1, name: 'CNC Machine 01', serial_number: 'CNC-2023-001', purchase_date: '2022-01-15', warranty_end_date: '2024-01-15', department: 'Production', assigned_employee: 'Tom Wilson', location: 'Factory Floor 1', maintenance_team_id: 1, default_technician_id: 1, is_scrapped: false, category: 'Machine', status: 'Active', created_at: new Date().toISOString() },
            { id: 2, name: 'Laptop Dell XPS', serial_number: 'DELL-2023-456', purchase_date: '2023-03-20', warranty_end_date: '2025-03-20', department: 'IT', assigned_employee: 'Alice Brown', location: 'Office Room 12', maintenance_team_id: 3, default_technician_id: 3, is_scrapped: false, category: 'Computer', status: 'Active', created_at: new Date().toISOString() },
            { id: 3, name: 'Forklift A-123', serial_number: 'FL-2022-789', purchase_date: '2022-06-10', warranty_end_date: '2024-06-10', department: 'Warehouse', assigned_employee: 'Mike Davis', location: 'Warehouse Area B', maintenance_team_id: 1, default_technician_id: 5, is_scrapped: false, category: 'Vehicle', status: 'Active', created_at: new Date().toISOString() },
            { id: 4, name: 'HVAC Unit 02', serial_number: 'HVAC-2023-321', purchase_date: '2023-02-01', warranty_end_date: '2026-02-01', department: 'Building', assigned_employee: 'Facilities Team', location: 'Building Main', maintenance_team_id: 4, default_technician_id: 4, is_scrapped: false, category: 'HVAC', status: 'Active', created_at: new Date().toISOString() },
            { id: 5, name: 'Printer Canon 500', serial_number: 'CN-2023-888', purchase_date: '2023-05-15', warranty_end_date: '2024-05-15', department: 'Office', assigned_employee: 'Reception', location: 'Office Lobby', maintenance_team_id: 3, default_technician_id: 6, is_scrapped: false, category: 'Printer', status: 'Active', created_at: new Date().toISOString() },
            { id: 6, name: 'Old Server Rack', serial_number: 'SRV-2020-001', purchase_date: '2020-01-01', warranty_end_date: '2022-01-01', department: 'IT', assigned_employee: 'IT Department', location: 'Server Room', maintenance_team_id: 3, default_technician_id: 3, is_scrapped: true, category: 'Computer', status: 'Scrapped', created_at: new Date().toISOString() }
        ];
        this.set('equipment', equipment);

        // Maintenance Requests
        const today = new Date();
        const lastWeek = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
        const nextWeek = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
        const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);
        const twoDaysAgo = new Date(today.getTime() - 2 * 24 * 60 * 60 * 1000);

        const requests = [
            { id: 1, request_number: 'MR-2024-001', subject: 'Oil leak on CNC Machine', description: 'Noticed oil leaking from the base of the machine during operation', request_type: 'Corrective', equipment_id: 1, equipment_category: 'Machine', maintenance_team_id: 1, assigned_technician_id: 'tech_001', scheduled_date: null, started_at: null, completed_at: null, duration_hours: null, state: 'New', priority: 'High', is_overdue: false, notes: '', created_by: 'user_001', created_at: lastWeek.toISOString() },
            { id: 2, request_number: 'MR-2024-002', subject: 'Laptop screen flickering', description: 'Screen starts flickering when on battery power', request_type: 'Corrective', equipment_id: 2, equipment_category: 'Computer', maintenance_team_id: 3, assigned_technician_id: 'tech_001', scheduled_date: null, started_at: twoDaysAgo.toISOString(), completed_at: null, duration_hours: null, state: 'In Progress', priority: 'Medium', is_overdue: false, notes: 'Replacing screen today', created_by: 'user_001', created_at: twoDaysAgo.toISOString() },
            { id: 3, request_number: 'MR-2024-003', subject: 'Routine forklift inspection', description: 'Monthly safety inspection required', request_type: 'Preventive', equipment_id: 3, equipment_category: 'Vehicle', maintenance_team_id: 1, assigned_technician_id: 'tech_001', scheduled_date: nextWeek.toISOString(), started_at: null, completed_at: null, duration_hours: null, state: 'New', priority: 'Low', is_overdue: false, notes: 'Check brakes, lights, and hydraulic system', created_by: 'admin_001', created_at: today.toISOString() },
            { id: 4, request_number: 'MR-2024-004', subject: 'HVAC filter replacement', description: 'Replace air filters in main HVAC unit', request_type: 'Preventive', equipment_id: 4, equipment_category: 'HVAC', maintenance_team_id: 4, assigned_technician_id: 'tech_001', scheduled_date: yesterday.toISOString(), started_at: yesterday.toISOString(), completed_at: yesterday.toISOString(), duration_hours: 1.5, state: 'Repaired', priority: 'Medium', is_overdue: false, notes: 'Filters replaced successfully', created_by: 'admin_001', created_at: lastWeek.toISOString() },
            { id: 5, request_number: 'MR-2024-005', subject: 'Printer paper jam', description: 'Paper jam error that won\'t clear', request_type: 'Corrective', equipment_id: 5, equipment_category: 'Printer', maintenance_team_id: 3, assigned_technician_id: 'tech_001', scheduled_date: twoDaysAgo.toISOString(), started_at: null, completed_at: null, duration_hours: null, state: 'Pending Confirmation', priority: 'High', is_overdue: false, notes: 'Paper jam cleared. Please confirm.', created_by: 'user_001', created_at: twoDaysAgo.toISOString() }
        ];
        this.set('requests', requests);

        // Activity Logs
        const activityLogs = [
            { id: 1, request_id: 2, action: 'started', user_id: 3, timestamp: twoDaysAgo.toISOString(), note: 'Started diagnostics' },
            { id: 2, request_id: 4, action: 'scheduled', user_id: 1, timestamp: lastWeek.toISOString(), note: 'Scheduled for maintenance' },
            { id: 3, request_id: 4, action: 'completed', user_id: 4, timestamp: yesterday.toISOString(), note: 'Filter replacement completed' }
        ];
        this.set('activityLogs', activityLogs);

        // Departments
        const departments = ['Production', 'HR', 'IT', 'Sales', 'Finance', 'Warehouse', 'Building', 'Office'];
        this.set('departments', departments);

        // Categories
        const categories = ['Machine', 'Vehicle', 'Computer', 'Printer', 'HVAC', 'Other'];
        this.set('categories', categories);

        // Work Centers
        const workCenters = [
            { id: 1, name: 'Main Assembly Line', department: 'Production', location: 'Section A' },
            { id: 2, name: 'Quality Lab', department: 'Quality Control', location: 'Building 2' },
            { id: 3, name: 'Data Center', department: 'IT', location: 'Basement' },
            { id: 4, name: 'Packaging Hub', department: 'Logistics', location: 'Warehouse North' },
            { id: 5, name: 'Stamping Station', department: 'Production', location: 'Section C' }
        ];
        this.set('workCenters', workCenters);

        this.set('initialized', true);
    }
}

// Global instance
const db = new Database();