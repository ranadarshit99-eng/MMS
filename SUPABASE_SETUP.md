# Supabase Setup Guide for Maintenance Management System

This guide will help you set up Supabase for the MMS application.

## Prerequisites

1. A Supabase account (free at https://supabase.com)
2. Node.js and Python installed

## Step 1: Create Supabase Project

1. Go to https://supabase.com and sign in
2. Click "New Project"
3. Enter project details:
   - Name: `mms-project`
   - Database Password: `your-secure-password`
4. Wait for project creation (2-3 minutes)

## Step 2: Get Project Credentials

1. Go to Project Settings (gear icon) → API
2. Copy these values:
   - **Project URL**: `https://xxxxx.supabase.co`
   - **anon public key**: `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...`

## Step 3: Update Configuration Files

### Update `js/supabase-config.js`

```javascript
const SUPABASE_URL = 'https://xxxxx.supabase.co';
const SUPABASE_ANON_KEY = 'your-anon-key-here';
```

### Update `backend/.env`

```env
SUPABASE_URL=https://xxxxx.supabase.co
SUPABASE_KEY=your-anon-key
JWT_SECRET=your-super-secret-jwt-key-min-32-chars
```

## Step 4: Run Database Setup

1. Go to Supabase Dashboard → SQL Editor
2. Copy contents of `backend/database-setup.sql`
3. Click "Run" to execute

## Step 5: Enable CORS

1. Go to Project Settings → API
2. Under "CORS", add your origins:
   ```
   http://localhost:3000
   http://localhost:5500
   http://127.0.0.1:5500
   ```

## Step 6: Enable Email Auth (Optional)

1. Go to Authentication → Providers
2. Enable "Email" provider
3. Configure email templates if needed

## Database Schema

The system uses these tables:

### `users` - User profiles
```sql
id (UUID, PK) - references auth.users
email (text, unique)
first_name (text)
last_name (text)
role (text) - admin, manager, technician, user
department (text)
is_active (boolean)
created_at (timestamp)
```

### `teams` - Maintenance teams
```sql
id (bigint, PK)
name (text, unique)
description (text)
specialization (text)
is_active (boolean)
created_at (timestamp)
```

### `team_members` - Team membership
```sql
id (bigint, PK)
team_id (bigint, FK → teams)
user_id (UUID, FK → users)
role (text) - Lead, Technician, Assistant
joined_date (date)
is_active (boolean)
```

### `equipment` - Company assets
```sql
id (bigint, PK)
name (text)
serial_number (text, unique)
category (text)
department (text)
location (text)
assigned_employee (text)
purchase_date (date)
warranty_end_date (date)
maintenance_team_id (bigint, FK → teams)
default_technician_id (UUID, FK → users)
is_scrapped (boolean)
status (text)
created_at (timestamp)
```

### `maintenance_requests` - Maintenance tickets
```sql
id (bigint, PK)
request_number (text, unique)
subject (text)
description (text)
request_type (text) - Corrective, Preventive
equipment_id (bigint, FK → equipment)
equipment_category (text)
maintenance_team_id (bigint, FK → teams)
assigned_technician_id (UUID, FK → users)
scheduled_date (timestamp)
started_at (timestamp)
completed_at (timestamp)
duration_hours (decimal)
state (text) - New, In Progress, Repaired, Scrap
priority (text) - Low, Medium, High, Critical
is_overdue (boolean)
notes (text)
created_by (UUID, FK → users)
created_at (timestamp)
```

### `activity_logs` - Audit trail
```sql
id (bigint, PK)
request_id (bigint, FK → maintenance_requests)
action (text)
user_id (UUID, FK → users)
note (text)
created_at (timestamp)
```

## User Roles

| Role | Permissions |
|------|-------------|
| `admin` | Full system access |
| `manager` | Create/assign requests, manage equipment & teams |
| `technician` | View/update assigned requests |
| `user` | Create requests |

## Testing

1. Open `index.html` in a browser
2. Login with demo credentials:
   - Admin: `admin@mms.com` / `admin123`
   - Manager: `manager@mms.com` / `manager123`
   - Technician: `tech1@mms.com` / `tech123`
   - User: `user1@mms.com` / `user123`

## Production Deployment

### Frontend
1. Build: `npm run build`
2. Deploy to Vercel/Netlify/AWS S3

### Backend
```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8000
```

### Environment Variables
```bash
export SUPABASE_URL="https://xxxxx.supabase.co"
export SUPABASE_KEY="your-anon-key"
export JWT_SECRET="your-32-character-secret-key"
```

## Troubleshooting

### CORS Errors
Add your domain to Supabase CORS settings

### Auth Errors
- Check if email confirmations are required
- Disable "Confirm email" in Authentication → Settings

### Database Errors
- Verify SQL was executed successfully
- Check table names match (case-sensitive)
- Ensure RLS policies are set

## Support

For issues, open a GitHub issue or contact support.