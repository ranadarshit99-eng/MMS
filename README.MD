# Maintenance Management System (MMS)

A comprehensive web application for tracking company assets and managing maintenance requests.

## 🏗️ Architecture

### Frontend
- **HTML5/CSS3/JavaScript** - Pure web technologies
- **Tailwind CSS** - Utility-first CSS framework
- **Font Awesome** - Icon library
- **LocalStorage** - Client-side data persistence (demo mode)

### Backend (Optional - for production)
- **FastAPI** - Modern Python web framework
- **Supabase** - PostgreSQL database as a service
- **JWT Authentication** - Secure user authentication

## 📁 Project Structure

```
MMS/
├── index.html              # Main application
├── login.html              # Authentication page
├── README.md               # This file
├── js/
│   ├── i18n.js            # Internationalization
│   ├── database.js        # Local database (demo mode)
│   ├── auth.js            # Authentication manager
│   ├── api-service.js     # API client for backend
│   ├── app.js             # Main application logic
│   └── supabase-config.js # Supabase configuration
├── backend/
│   ├── main.py            # FastAPI application
│   ├── requirements.txt   # Python dependencies
│   └── database-setup.sql # Database schema
└── i18n/
    └── locales/
        ├── en.json        # English translations
        ├── es.json        # Spanish translations
        ├── fr.json        # French translations
        ├── pt.json        # Portuguese translations
        └── ar.json        # Arabic translations
```

## 🚀 Quick Start (Demo Mode)

1. **Open the application**
   ```bash
   # Simply open index.html in a browser
   # Or use a local server
   npx serve .
   ```

2. **Login with demo credentials**
   - **Admin:** admin@mms.com / admin123
   - **Manager:** manager@mms.com / manager123
   - **Technician:** tech@mms.com / tech123
   - **User:** user@mms.com / user123

## 🗄️ Supabase Setup (Production Mode)

### Step 1: Create Supabase Project

1. Go to [Supabase](https://supabase.com) and create a new project
2. Note your project URL and anon key

### Step 2: Setup Database

1. Go to Supabase SQL Editor
2. Copy and paste the contents of `backend/database-setup.sql`
3. Run the SQL script

### Step 3: Configure Environment

Edit `js/supabase-config.js`:
```javascript
const SUPABASE_URL = 'https://your-project.supabase.co';
const SUPABASE_ANON_KEY = 'your-anon-key';
```

### Step 4: Run FastAPI Backend

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload
```

### Step 5: Update API URL

Edit `js/api-service.js`:
```javascript
const API_BASE_URL = 'http://localhost:8000';
```

## 🔐 User Roles

| Role | Permissions |
|------|-------------|
| **Admin** | Full access to everything |
| **Manager** | Create/edit/assign requests, manage equipment & teams |
| **Technician** | View and update assigned requests |
| **User** | Create requests, view own requests |

## 📱 Features

### Dashboard
- Overview statistics
- Quick actions
- Recent requests

### Request Management
- Kanban board with drag-and-drop
- List view with search and filters
- Calendar view for scheduling
- Request details with activity log

### Equipment Tracking
- Equipment inventory
- Maintenance history
- Equipment details with smart button

### Team Management
- Team overview
- Member management
- Assigned equipment tracking

### Reports & Analytics
- Request statistics
- Team performance
- Equipment status overview

## 🌐 Internationalization

Supported languages:
- 🇺🇸 English (en)
- 🇪🇸 Español (es)
- 🇫🇷 Français (fr)
- 🇧🇷 Português (pt)
- 🇸🇦 العربية (ar)

## 🎨 UI Components

### State Colors
| State | Color |
|-------|-------|
| New | Gray |
| In Progress | Orange |
| Repaired | Green |
| Scrap | Red |

### Priority Colors
| Priority | Color |
|----------|-------|
| Low | Gray |
| Medium | Yellow |
| High | Orange |
| Critical | Red |

## 📄 API Endpoints

### Authentication
- `POST /auth/login` - User login
- `POST /auth/signup` - User registration
- `POST /auth/logout` - User logout
- `GET /auth/me` - Get current user

### Users
- `GET /users` - List all users
- `GET /users/{id}` - Get user by ID
- `PATCH /users/{id}` - Update user

### Teams
- `GET /teams` - List all teams
- `POST /teams` - Create team
- `PATCH /teams/{id}` - Update team
- `DELETE /teams/{id}` - Delete team
- `GET /teams/{id}/members` - Get team members

### Equipment
- `GET /equipment` - List equipment
- `POST /equipment` - Create equipment
- `GET /equipment/{id}` - Get equipment by ID
- `PATCH /equipment/{id}` - Update equipment
- `DELETE /equipment/{id}` - Delete equipment

### Requests
- `GET /requests` - List requests
- `POST /requests` - Create request
- `GET /requests/{id}` - Get request by ID
- `PATCH /requests/{id}` - Update request
- `POST /requests/{id}/start` - Start request
- `POST /requests/{id}/complete` - Complete request
- `POST /requests/{id}/scrap` - Mark as scrap

### Reports
- `GET /reports/stats` - Dashboard statistics
- `GET /reports/requests-by-team` - Requests by team
- `GET /reports/requests-by-category` - Requests by category

## 🔧 Development

### Adding New Translations

1. Copy `i18n/locales/en.json`
2. Translate all strings
3. Save as `xx.json` where xx is the language code
4. Add language option to the selector

### Customizing Colors

Edit Tailwind classes in the HTML:
```html
<!-- Primary color -->
<div class="bg-blue-600">...</div>

<!-- State colors -->
<span class="badge-new">New</span>
<span class="badge-inprogress">In Progress</span>
<span class="badge-repaired">Repaired</span>
<span class="badge-scrap">Scrap</span>
```

## 📝 License

MIT License - Feel free to use for personal or commercial projects.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Open a Pull Request

## 📧 Support

For questions or issues, please open a GitHub issue.