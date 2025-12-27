-- =====================================================
-- Supabase Database Setup for MMS
-- Run this in Supabase SQL Editor
-- =====================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- USERS TABLE (extends Supabase auth.users)
-- =====================================================
CREATE TABLE IF NOT EXISTS public.users (
    id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    first_name TEXT,
    last_name TEXT,
    role TEXT DEFAULT 'user' CHECK (role IN ('admin', 'manager', 'technician', 'user')),
    department TEXT,
    avatar_url TEXT,
    phone TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- TEAMS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS public.teams (
    id BIGSERIAL PRIMARY KEY,
    name TEXT UNIQUE NOT NULL,
    description TEXT,
    specialization TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- TEAM MEMBERS TABLE (Junction table)
-- =====================================================
CREATE TABLE IF NOT EXISTS public.team_members (
    id BIGSERIAL PRIMARY KEY,
    team_id BIGINT REFERENCES public.teams(id) ON DELETE CASCADE,
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    role TEXT DEFAULT 'Technician',
    joined_date DATE DEFAULT CURRENT_DATE,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(team_id, user_id)
);

-- =====================================================
-- EQUIPMENT TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS public.equipment (
    id BIGSERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    serial_number TEXT UNIQUE NOT NULL,
    category TEXT NOT NULL,
    department TEXT,
    location TEXT,
    assigned_employee TEXT,
    purchase_date DATE,
    warranty_end_date DATE,
    maintenance_team_id BIGINT REFERENCES public.teams(id),
    default_technician_id UUID REFERENCES public.users(id),
    description TEXT,
    is_scrapped BOOLEAN DEFAULT false,
    status TEXT DEFAULT 'Active' CHECK (status IN ('Active', 'Under Maintenance', 'Scrapped')),
    created_by UUID REFERENCES public.users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- MAINTENANCE REQUESTS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS public.maintenance_requests (
    id BIGSERIAL PRIMARY KEY,
    request_number TEXT UNIQUE NOT NULL,
    subject TEXT NOT NULL,
    description TEXT,
    request_type TEXT NOT NULL CHECK (request_type IN ('Corrective', 'Preventive')),
    equipment_id BIGINT REFERENCES public.equipment(id) ON DELETE CASCADE,
    equipment_category TEXT,
    maintenance_team_id BIGINT REFERENCES public.teams(id),
    assigned_technician_id UUID REFERENCES public.users(id),
    scheduled_date TIMESTAMP WITH TIME ZONE,
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    duration_hours DECIMAL(10,2),
    state TEXT DEFAULT 'New' CHECK (state IN ('New', 'In Progress', 'Repaired', 'Scrap')),
    priority TEXT DEFAULT 'Medium' CHECK (priority IN ('Low', 'Medium', 'High', 'Critical')),
    notes TEXT,
    is_overdue BOOLEAN DEFAULT false,
    created_by UUID REFERENCES public.users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- ACTIVITY LOGS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS public.activity_logs (
    id BIGSERIAL PRIMARY KEY,
    request_id BIGINT REFERENCES public.maintenance_requests(id) ON DELETE CASCADE,
    action TEXT NOT NULL,
    user_id UUID REFERENCES public.users(id),
    note TEXT,
    old_value TEXT,
    new_value TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- ENABLE ROW LEVEL SECURITY (RLS)
-- =====================================================

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.equipment ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.maintenance_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- RLS POLICIES
-- =====================================================

-- Users: Everyone can view, users can update own profile
CREATE POLICY "Public read access to users" ON public.users FOR SELECT USING (true);
CREATE POLICY "Users can update own profile" ON public.users FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Admins can manage all users" ON public.users FOR ALL USING (
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin')
);

-- Teams: Everyone can view, admins/managers can manage
CREATE POLICY "Public read access to teams" ON public.teams FOR SELECT USING (true);
CREATE POLICY "Admins and managers can manage teams" ON public.teams FOR ALL USING (
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role IN ('admin', 'manager'))
);

-- Team Members: Everyone can view, admins/managers can manage
CREATE POLICY "Public read access to team members" ON public.team_members FOR SELECT USING (true);
CREATE POLICY "Admins and managers can manage team members" ON public.team_members FOR ALL USING (
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role IN ('admin', 'manager'))
);

-- Equipment: Everyone can view, admins/managers can manage
CREATE POLICY "Public read access to equipment" ON public.equipment FOR SELECT USING (true);
CREATE POLICY "Admins and managers can manage equipment" ON public.equipment FOR ALL USING (
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role IN ('admin', 'manager'))
);

-- Maintenance Requests: Everyone can view
CREATE POLICY "Public read access to requests" ON public.maintenance_requests FOR SELECT USING (true);
-- Users can create requests
CREATE POLICY "Users can create requests" ON public.maintenance_requests FOR INSERT WITH CHECK (auth.uid() = created_by);
-- Technicians can update assigned requests
CREATE POLICY "Technicians can update assigned requests" ON public.maintenance_requests FOR UPDATE USING (
    assigned_technician_id = auth.uid() OR
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role IN ('admin', 'manager'))
);
-- Admins/managers can manage all
CREATE POLICY "Admins and managers can manage all requests" ON public.maintenance_requests FOR ALL USING (
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role IN ('admin', 'manager'))
);

-- Activity Logs: Everyone can view, users can create
CREATE POLICY "Public read access to activity logs" ON public.activity_logs FOR SELECT USING (true);
CREATE POLICY "Users can create activity logs" ON public.activity_logs FOR INSERT WITH CHECK (auth.uid() = user_id);

-- =====================================================
-- DATABASE FUNCTIONS
-- =====================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers for updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON public.users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_teams_updated_at BEFORE UPDATE ON public.teams
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_equipment_updated_at BEFORE UPDATE ON public.equipment
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_requests_updated_at BEFORE UPDATE ON public.maintenance_requests
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- SEED DATA (Optional)
-- =====================================================

-- Insert default teams
INSERT INTO public.teams (name, description, specialization) VALUES
('Mechanics', 'Team specialized in mechanical repairs', 'Mechanical repairs'),
('Electricians', 'Team specialized in electrical systems', 'Electrical systems'),
('IT Support', 'Team for computers and networks', 'Computers and networks'),
('HVAC Technicians', 'Heating and cooling specialists', 'Heating and cooling')
ON CONFLICT DO NOTHING;

-- Insert sample equipment
INSERT INTO public.equipment (name, serial_number, category, department, location, assigned_employee, purchase_date, warranty_end_date, status) VALUES
('CNC Machine 01', 'CNC-2023-001', 'Machine', 'Production', 'Factory Floor 1', 'Tom Wilson', '2022-01-15', '2024-01-15', 'Active'),
('Laptop Dell XPS', 'DELL-2023-456', 'Computer', 'IT', 'Office Room 12', 'Alice Brown', '2023-03-20', '2025-03-20', 'Active'),
('Forklift A-123', 'FL-2022-789', 'Vehicle', 'Warehouse', 'Warehouse Area B', 'Mike Davis', '2022-06-10', '2024-06-10', 'Active'),
('HVAC Unit 02', 'HVAC-2023-321', 'HVAC', 'Building', 'Building Main', 'Facilities Team', '2023-02-01', '2026-02-01', 'Active'),
('Printer Canon 500', 'CN-2023-888', 'Printer', 'Office', 'Office Lobby', 'Reception', '2023-05-15', '2024-05-15', 'Active')
ON CONFLICT DO NOTHING;

-- =====================================================
-- VIEWS
-- =====================================================

-- View for requests with equipment and team info
CREATE OR REPLACE VIEW public.requests_with_details AS
SELECT 
    r.*,
    e.name as equipment_name,
    e.serial_number as equipment_serial,
    t.name as team_name,
    u.email as technician_email,
    u.first_name as technician_first_name,
    u.last_name as technician_last_name
FROM public.maintenance_requests r
LEFT JOIN public.equipment e ON r.equipment_id = e.id
LEFT JOIN public.teams t ON r.maintenance_team_id = t.id
LEFT JOIN public.users u ON r.assigned_technician_id = u.id;

-- View for equipment with request counts
CREATE OR REPLACE VIEW public.equipment_with_stats AS
SELECT 
    e.*,
    COUNT(CASE WHEN r.state NOT IN ('Repaired', 'Scrap') THEN 1 END) as open_requests_count,
    COUNT(CASE WHEN r.state = 'Repaired' THEN 1 END) as completed_requests_count
FROM public.equipment e
LEFT JOIN public.maintenance_requests r ON e.id = r.equipment_id
GROUP BY e.id;

-- =====================================================
-- INDEXES FOR PERFORMANCE
-- =====================================================

CREATE INDEX idx_requests_equipment ON public.maintenance_requests(equipment_id);
CREATE INDEX idx_requests_team ON public.maintenance_requests(maintenance_team_id);
CREATE INDEX idx_requests_technician ON public.maintenance_requests(assigned_technician_id);
CREATE INDEX idx_requests_state ON public.maintenance_requests(state);
CREATE INDEX idx_requests_created ON public.maintenance_requests(created_at DESC);
CREATE INDEX idx_equipment_team ON public.equipment(maintenance_team_id);
CREATE INDEX idx_team_members_user ON public.team_members(user_id);
CREATE INDEX idx_team_members_team ON public.team_members(team_id);
CREATE INDEX idx_activity_request ON public.activity_logs(request_id);

PRINT 'Database setup completed successfully!';