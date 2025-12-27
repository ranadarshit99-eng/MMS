"""
FastAPI Backend for Maintenance Management System
Supabase Database Integration
"""
from fastapi import FastAPI, HTTPException, Depends, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime, date
from enum import Enum
from jose import jwt, JWTError
import os
from supabase import create_client, Client

# Configuration
SUPABASE_URL = os.getenv("SUPABASE_URL", "https://your-project.supabase.co")
SUPABASE_KEY = os.getenv("SUPABASE_KEY", "your-anon-key")
JWT_SECRET = os.getenv("JWT_SECRET", "your-jwt-secret")

# Initialize Supabase client
supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

# Security
security = HTTPBearer()

app = FastAPI(
    title="Maintenance Management System API",
    description="API for MMS with Supabase Database",
    version="1.0.0"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ============ Pydantic Models ============

class UserRole(str, Enum):
    admin = "admin"
    manager = "manager"
    technician = "technician"
    user = "user"

class RequestType(str, Enum):
    corrective = "Corrective"
    preventive = "Preventive"

class RequestState(str, Enum):
    new = "New"
    in_progress = "In Progress"
    repaired = "Repaired"
    scrap = "Scrap"

class Priority(str, Enum):
    low = "Low"
    medium = "Medium"
    high = "High"
    critical = "Critical"

class EquipmentStatus(str, Enum):
    active = "Active"
    under_maintenance = "Under Maintenance"
    scrapped = "Scrapped"

# User Models
class UserBase(BaseModel):
    email: EmailStr
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    department: Optional[str] = None

class UserCreate(UserBase):
    password: str
    role: UserRole = UserRole.user

class UserUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    department: Optional[str] = None
    phone: Optional[str] = None
    avatar_url: Optional[str] = None

class UserResponse(UserBase):
    id: str
    role: str
    is_active: bool
    created_at: datetime
    
    class Config:
        from_attributes = True

# Team Models
class TeamBase(BaseModel):
    name: str
    description: Optional[str] = None
    specialization: str

class TeamCreate(TeamBase):
    pass

class TeamUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    specialization: Optional[str] = None
    is_active: Optional[bool] = None

class TeamResponse(TeamBase):
    id: int
    is_active: bool
    created_at: datetime
    
    class Config:
        from_attributes = True

# Team Member Models
class TeamMemberBase(BaseModel):
    team_id: int
    user_id: str
    role: str = "Technician"

class TeamMemberCreate(TeamMemberBase):
    pass

class TeamMemberResponse(BaseModel):
    id: int
    team_id: int
    user_id: str
    role: str
    joined_date: date
    user: Optional[UserResponse] = None
    
    class Config:
        from_attributes = True

# Equipment Models
class EquipmentBase(BaseModel):
    name: str
    serial_number: str
    category: str
    department: Optional[str] = None
    location: Optional[str] = None
    assigned_employee: Optional[str] = None

class EquipmentCreate(EquipmentBase):
    purchase_date: Optional[date] = None
    warranty_end_date: Optional[date] = None
    maintenance_team_id: Optional[int] = None
    default_technician_id: Optional[str] = None
    description: Optional[str] = None
    status: EquipmentStatus = EquipmentStatus.active

class EquipmentUpdate(BaseModel):
    name: Optional[str] = None
    serial_number: Optional[str] = None
    category: Optional[str] = None
    department: Optional[str] = None
    location: Optional[str] = None
    assigned_employee: Optional[str] = None
    purchase_date: Optional[date] = None
    warranty_end_date: Optional[date] = None
    maintenance_team_id: Optional[int] = None
    default_technician_id: Optional[str] = None
    description: Optional[str] = None
    status: Optional[EquipmentStatus] = None
    is_scrapped: Optional[bool] = None

class EquipmentResponse(EquipmentBase):
    id: int
    purchase_date: Optional[date] = None
    warranty_end_date: Optional[date] = None
    maintenance_team_id: Optional[int] = None
    default_technician_id: Optional[str] = None
    description: Optional[str] = None
    is_scrapped: bool
    status: str
    created_by: Optional[str] = None
    created_at: datetime
    updated_at: Optional[datetime] = None
    
    class Config:
        from_attributes = True

# Maintenance Request Models
class MaintenanceRequestBase(BaseModel):
    subject: str
    description: Optional[str] = None
    request_type: RequestType
    equipment_id: int

class MaintenanceRequestCreate(MaintenanceRequestBase):
    equipment_category: Optional[str] = None
    maintenance_team_id: Optional[int] = None
    assigned_technician_id: Optional[str] = None
    scheduled_date: Optional[datetime] = None
    priority: Priority = Priority.medium

class MaintenanceRequestUpdate(BaseModel):
    subject: Optional[str] = None
    description: Optional[str] = None
    request_type: Optional[RequestType] = None
    equipment_id: Optional[int] = None
    equipment_category: Optional[str] = None
    maintenance_team_id: Optional[int] = None
    assigned_technician_id: Optional[str] = None
    scheduled_date: Optional[datetime] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    duration_hours: Optional[float] = None
    state: Optional[RequestState] = None
    priority: Optional[Priority] = None
    notes: Optional[str] = None

class MaintenanceRequestResponse(MaintenanceRequestBase):
    id: int
    request_number: str
    equipment_category: Optional[str] = None
    maintenance_team_id: Optional[int] = None
    assigned_technician_id: Optional[str] = None
    scheduled_date: Optional[datetime] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    duration_hours: Optional[float] = None
    state: str
    priority: str
    notes: Optional[str] = None
    is_overdue: bool
    created_by: Optional[str] = None
    created_at: datetime
    updated_at: Optional[datetime] = None
    equipment: Optional[EquipmentResponse] = None
    
    class Config:
        from_attributes = True

# Auth Models
class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

# ============ Helper Functions ============

def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Get current authenticated user from JWT token"""
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=["HS256"])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid token")
        
        # Get user from Supabase
        response = supabase.table("users").select("*").eq("id", user_id).execute()
        
        if not response.data:
            raise HTTPException(status_code=401, detail="User not found")
        
        return response.data[0]
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")

def check_admin(user = Depends(get_current_user)):
    """Check if user is admin"""
    if user.get("role") not in ["admin", "manager"]:
        raise HTTPException(status_code=403, detail="Not enough permissions")
    return user

# ============ Authentication Routes ============

@app.post("/auth/login", response_model=TokenResponse)
async def login(login_data: LoginRequest):
    """Authenticate user and return JWT token"""
    try:
        # Sign in with Supabase
        response = supabase.auth.sign_in_with_password({
            "email": login_data.email,
            "password": login_data.password
        })
        
        if response.user is None:
            raise HTTPException(status_code=401, detail="Invalid credentials")
        
        # Get user profile
        user_response = supabase.table("users").select("*").eq("id", response.user.id).execute()
        user_data = user_response.data[0] if user_response.data else {
            "id": response.user.id,
            "email": response.user.email,
            "role": "user"
        }
        
        # Create JWT token
        token_data = {
            "sub": response.user.id,
            "email": response.user.email,
            "role": user_data.get("role", "user")
        }
        access_token = jwt.encode(token_data, JWT_SECRET, algorithm="HS256")
        
        return TokenResponse(
            access_token=access_token,
            user=UserResponse(**user_data)
        )
    except Exception as e:
        raise HTTPException(status_code=401, detail=str(e))

@app.post("/auth/signup", response_model=UserResponse)
async def signup(user_data: UserCreate):
    """Register new user"""
    try:
        # Sign up with Supabase Auth
        auth_response = supabase.auth.sign_up({
            "email": user_data.email,
            "password": user_data.password
        })
        
        if auth_response.user is None:
            raise HTTPException(status_code=400, detail="Registration failed")
        
        # Create user profile
        profile_data = {
            "id": auth_response.user.id,
            "email": user_data.email,
            "first_name": user_data.first_name,
            "last_name": user_data.last_name,
            "department": user_data.department,
            "role": user_data.role.value
        }
        
        user_response = supabase.table("users").insert(profile_data).execute()
        
        return UserResponse(**user_response.data[0])
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.post("/auth/logout")
async def logout():
    """Sign out user"""
    try:
        supabase.auth.sign_out()
        return {"message": "Successfully signed out"}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.get("/auth/me", response_model=UserResponse)
async def get_me(current_user = Depends(get_current_user)):
    """Get current user profile"""
    return UserResponse(**current_user)

# ============ User Routes ============

@app.get("/users", response_model=List[UserResponse])
async def get_users(current_user = Depends(check_admin)):
    """Get all users (admin/manager only)"""
    response = supabase.table("users").select("*").execute()
    return [UserResponse(**user) for user in response.data]

@app.get("/users/{user_id}", response_model=UserResponse)
async def get_user(user_id: str, current_user = Depends(get_current_user)):
    """Get user by ID"""
    if current_user["id"] != user_id and current_user["role"] not in ["admin", "manager"]:
        raise HTTPException(status_code=403, detail="Not enough permissions")
    
    response = supabase.table("users").select("*").eq("id", user_id).execute()
    
    if not response.data:
        raise HTTPException(status_code=404, detail="User not found")
    
    return UserResponse(**response.data[0])

@app.patch("/users/{user_id}", response_model=UserResponse)
async def update_user(user_id: str, user_update: UserUpdate, current_user = Depends(get_current_user)):
    """Update user profile"""
    if current_user["id"] != user_id and current_user["role"] not in ["admin"]:
        raise HTTPException(status_code=403, detail="Not enough permissions")
    
    update_data = {k: v for k, v in user_update.model_dump().items() if v is not None}
    update_data["updated_at"] = datetime.now().isoformat()
    
    response = supabase.table("users").update(update_data).eq("id", user_id).execute()
    
    if not response.data:
        raise HTTPException(status_code=404, detail="User not found")
    
    return UserResponse(**response.data[0])

# ============ Team Routes ============

@app.get("/teams", response_model=List[TeamResponse])
async def get_teams(current_user = Depends(get_current_user)):
    """Get all teams"""
    response = supabase.table("teams").select("*").eq("is_active", True).execute()
    return [TeamResponse(**team) for team in response.data]

@app.get("/teams/{team_id}", response_model=TeamResponse)
async def get_team(team_id: int, current_user = Depends(get_current_user)):
    """Get team by ID"""
    response = supabase.table("teams").select("*").eq("id", team_id).execute()
    
    if not response.data:
        raise HTTPException(status_code=404, detail="Team not found")
    
    return TeamResponse(**response.data[0])

@app.post("/teams", response_model=TeamResponse)
async def create_team(team_data: TeamCreate, current_user = Depends(check_admin)):
    """Create new team"""
    response = supabase.table("teams").insert(team_data.model_dump()).execute()
    return TeamResponse(**response.data[0])

@app.patch("/teams/{team_id}", response_model=TeamResponse)
async def update_team(team_id: int, team_update: TeamUpdate, current_user = Depends(check_admin)):
    """Update team"""
    update_data = {k: v for k, v in team_update.model_dump().items() if v is not None}
    update_data["updated_at"] = datetime.now().isoformat()
    
    response = supabase.table("teams").update(update_data).eq("id", team_id).execute()
    
    if not response.data:
        raise HTTPException(status_code=404, detail="Team not found")
    
    return TeamResponse(**response.data[0])

@app.delete("/teams/{team_id}")
async def delete_team(team_id: int, current_user = Depends(check_admin)):
    """Soft delete team"""
    response = supabase.table("teams").update({"is_active": False}).eq("id", team_id).execute()
    
    if not response.data:
        raise HTTPException(status_code=404, detail="Team not found")
    
    return {"message": "Team deleted successfully"}

# ============ Team Member Routes ============

@app.get("/teams/{team_id}/members", response_model=List[TeamMemberResponse])
async def get_team_members(team_id: int, current_user = Depends(get_current_user)):
    """Get all members of a team"""
    response = supabase.table("team_members").select("*, users(*)") \
        .eq("team_id", team_id) \
        .eq("is_active", True) \
        .execute()
    
    return [TeamMemberResponse(**{
        **member,
        "user": UserResponse(**member["users"]) if member.get("users") else None
    }) for member in response.data]

@app.post("/teams/{team_id}/members")
async def add_team_member(team_id: int, member_data: TeamMemberCreate, current_user = Depends(check_admin)):
    """Add member to team"""
    response = supabase.table("team_members").insert({
        "team_id": team_id,
        "user_id": member_data.user_id,
        "role": member_data.role,
        "joined_date": date.today().isoformat()
    }).execute()
    
    return {"message": "Member added successfully", "data": response.data}

@app.delete("/teams/{team_id}/members/{member_id}")
async def remove_team_member(team_id: int, member_id: int, current_user = Depends(check_admin)):
    """Remove member from team"""
    supabase.table("team_members").update({"is_active": False}).eq("id", member_id).execute()
    return {"message": "Member removed successfully"}

# ============ Equipment Routes ============

@app.get("/equipment", response_model=List[EquipmentResponse])
async def get_equipment(
    department: Optional[str] = None,
    category: Optional[str] = None,
    status: Optional[str] = None,
    current_user = Depends(get_current_user)
):
    """Get all equipment with optional filters"""
    query = supabase.table("equipment").select("*")
    
    if department:
        query = query.eq("department", department)
    if category:
        query = query.eq("category", category)
    if status:
        query = query.eq("status", status)
    
    response = query.execute()
    return [EquipmentResponse(**eq) for eq in response.data]

@app.get("/equipment/{equipment_id}", response_model=EquipmentResponse)
async def get_equipment_by_id(equipment_id: int, current_user = Depends(get_current_user)):
    """Get equipment by ID"""
    response = supabase.table("equipment").select("*").eq("id", equipment_id).execute()
    
    if not response.data:
        raise HTTPException(status_code=404, detail="Equipment not found")
    
    return EquipmentResponse(**response.data[0])

@app.post("/equipment", response_model=EquipmentResponse)
async def create_equipment(equipment_data: EquipmentCreate, current_user = Depends(get_current_user)):
    """Create new equipment"""
    data = equipment_data.model_dump()
    data["created_by"] = current_user["id"]
    
    response = supabase.table("equipment").insert(data).execute()
    return EquipmentResponse(**response.data[0])

@app.patch("/equipment/{equipment_id}", response_model=EquipmentResponse)
async def update_equipment(equipment_id: int, equipment_update: EquipmentUpdate, current_user = Depends(check_admin)):
    """Update equipment"""
    update_data = {k: v for k, v in equipment_update.model_dump().items() if v is not None}
    update_data["updated_at"] = datetime.now().isoformat()
    
    response = supabase.table("equipment").update(update_data).eq("id", equipment_id).execute()
    
    if not response.data:
        raise HTTPException(status_code=404, detail="Equipment not found")
    
    return EquipmentResponse(**response.data[0])

@app.delete("/equipment/{equipment_id}")
async def delete_equipment(equipment_id: int, current_user = Depends(check_admin)):
    """Delete equipment"""
    # Check for active requests
    requests = supabase.table("maintenance_requests") \
        .select("id") \
        .eq("equipment_id", equipment_id) \
        .not_("state", "eq", "Repaired") \
        .not_("state", "eq", "Scrap") \
        .execute()
    
    if requests.data:
        raise HTTPException(status_code=400, detail="Cannot delete equipment with active maintenance requests")
    
    supabase.table("equipment").delete().eq("id", equipment_id).execute()
    return {"message": "Equipment deleted successfully"}

# ============ Maintenance Request Routes ============

@app.get("/requests", response_model=List[MaintenanceRequestResponse])
async def get_requests(
    state: Optional[str] = None,
    team_id: Optional[int] = None,
    equipment_id: Optional[int] = None,
    priority: Optional[str] = None,
    type: Optional[str] = None,
    overdue: Optional[bool] = None,
    current_user = Depends(get_current_user)
):
    """Get maintenance requests with filters"""
    query = supabase.table("maintenance_requests").select("*, equipment(*)")
    
    if state:
        query = query.eq("state", state)
    if team_id:
        query = query.eq("maintenance_team_id", team_id)
    if equipment_id:
        query = query.eq("equipment_id", equipment_id)
    if priority:
        query = query.eq("priority", priority)
    if type:
        query = query.eq("request_type", type)
    if overdue is not None:
        query = query.eq("is_overdue", overdue)
    
    response = query.order("created_at", desc=True).execute()
    
    return [MaintenanceRequestResponse(**{
        **req,
        "equipment": EquipmentResponse(**req["equipment"]) if req.get("equipment") else None
    }) for req in response.data]

@app.get("/requests/{request_id}", response_model=MaintenanceRequestResponse)
async def get_request_by_id(request_id: int, current_user = Depends(get_current_user)):
    """Get maintenance request by ID"""
    response = supabase.table("maintenance_requests") \
        .select("*, equipment(*), users!maintenance_requests_created_by_fkey(*)") \
        .eq("id", request_id) \
        .execute()
    
    if not response.data:
        raise HTTPException(status_code=404, detail="Request not found")
    
    req = response.data[0]
    return MaintenanceRequestResponse(**{
        **req,
        "equipment": EquipmentResponse(**req["equipment"]) if req.get("equipment") else None
    })

@app.post("/requests", response_model=MaintenanceRequestResponse)
async def create_request(request_data: MaintenanceRequestCreate, current_user = Depends(get_current_user)):
    """Create new maintenance request"""
    # Generate request number
    year = datetime.now().year
    count_response = supabase.table("maintenance_requests") \
        .select("id") \
        .like("request_number", f"MR-{year}%") \
        .execute()
    request_number = f"MR-{year}-{str(len(count_response.data) + 1).zfill(3)}"
    
    # Get equipment details for auto-fill
    eq_response = supabase.table("equipment").select("*").eq("id", request_data.equipment_id).execute()
    if eq_response.data:
        equipment = eq_response.data[0]
        if not request_data.equipment_category:
            request_data.equipment_category = equipment["category"]
        if not request_data.maintenance_team_id:
            request_data.maintenance_team_id = equipment["maintenance_team_id"]
        if not request_data.assigned_technician_id:
            request_data.assigned_technician_id = equipment["default_technician_id"]
    
    data = request_data.model_dump()
    data["request_number"] = request_number
    data["created_by"] = current_user["id"]
    data["state"] = "New"
    
    # Check if overdue
    if data.get("scheduled_date"):
        scheduled = datetime.fromisoformat(data["scheduled_date"])
        data["is_overdue"] = scheduled < datetime.now()
    else:
        data["is_overdue"] = False
    
    response = supabase.table("maintenance_requests").insert(data).execute()
    
    # Log activity
    supabase.table("activity_logs").insert({
        "request_id": response.data[0]["id"],
        "action": "created",
        "user_id": current_user["id"],
        "note": "Request created"
    }).execute()
    
    return MaintenanceRequestResponse(**response.data[0])

@app.patch("/requests/{request_id}", response_model=MaintenanceRequestResponse)
async def update_request(request_id: int, request_update: MaintenanceRequestUpdate, current_user = Depends(get_current_user)):
    """Update maintenance request"""
    update_data = {k: v for k, v in request_update.model_dump().items() if v is not None}
    update_data["updated_at"] = datetime.now().isoformat()
    
    # Recalculate overdue
    if update_data.get("scheduled_date") or update_data.get("state"):
        current = supabase.table("maintenance_requests").select("*").eq("id", request_id).execute()
        if current.data:
            current_req = current.data[0]
            scheduled = update_data.get("scheduled_date") or current_req.get("scheduled_date")
            state = update_data.get("state") or current_req.get("state")
            
            if scheduled and state not in ["Repaired", "Scrap"]:
                scheduled_dt = datetime.fromisoformat(scheduled) if isinstance(scheduled, str) else scheduled
                update_data["is_overdue"] = scheduled_dt < datetime.now()
            else:
                update_data["is_overdue"] = False
    
    response = supabase.table("maintenance_requests").update(update_data).eq("id", request_id).execute()
    
    if not response.data:
        raise HTTPException(status_code=404, detail="Request not found")
    
    # Log activity if state changed
    if update_data.get("state"):
        supabase.table("activity_logs").insert({
            "request_id": request_id,
            "action": f"state_changed_to_{update_data['state']}",
            "user_id": current_user["id"],
            "note": f"State changed to {update_data['state']}"
        }).execute()
    
    return MaintenanceRequestResponse(**response.data[0])

@app.post("/requests/{request_id}/start")
async def start_request(request_id: int, current_user = Depends(get_current_user)):
    """Start working on request"""
    response = supabase.table("maintenance_requests").update({
        "state": "In Progress",
        "started_at": datetime.now().isoformat(),
        "updated_at": datetime.now().isoformat()
    }).eq("id", request_id).execute()
    
    if not response.data:
        raise HTTPException(status_code=404, detail="Request not found")
    
    supabase.table("activity_logs").insert({
        "request_id": request_id,
        "action": "started",
        "user_id": current_user["id"],
        "note": "Work started"
    }).execute()
    
    return {"message": "Request started"}

@app.post("/requests/{request_id}/complete")
async def complete_request(
    request_id: int, 
    duration_hours: float,
    current_user = Depends(get_current_user)
):
    """Mark request as repaired"""
    if duration_hours <= 0:
        raise HTTPException(status_code=400, detail="Duration must be positive")
    
    response = supabase.table("maintenance_requests").update({
        "state": "Repaired",
        "completed_at": datetime.now().isoformat(),
        "duration_hours": duration_hours,
        "is_overdue": False,
        "updated_at": datetime.now().isoformat()
    }).eq("id", request_id).execute()
    
    if not response.data:
        raise HTTPException(status_code=404, detail="Request not found")
    
    supabase.table("activity_logs").insert({
        "request_id": request_id,
        "action": "completed",
        "user_id": current_user["id"],
        "note": f"Duration: {duration_hours} hours"
    }).execute()
    
    return {"message": "Request completed"}

@app.post("/requests/{request_id}/scrap")
async def scrap_request(request_id: int, current_user = Depends(get_current_user)):
    """Mark request as scrap and equipment as scrapped"""
    # Get request details
    request = supabase.table("maintenance_requests").select("*").eq("id", request_id).execute()
    if not request.data:
        raise HTTPException(status_code=404, detail="Request not found")
    
    req_data = request.data[0]
    
    # Update request
    supabase.table("maintenance_requests").update({
        "state": "Scrap",
        "is_overdue": False,
        "updated_at": datetime.now().isoformat()
    }).eq("id", request_id).execute()
    
    # Update equipment
    if req_data.get("equipment_id"):
        supabase.table("equipment").update({
            "is_scrapped": True,
            "status": "Scrapped",
            "updated_at": datetime.now().isoformat()
        }).eq("id", req_data["equipment_id"]).execute()
    
    supabase.table("activity_logs").insert({
        "request_id": request_id,
        "action": "scrapped",
        "user_id": current_user["id"],
        "note": f"Equipment scrapped due to maintenance request {req_data['request_number']}"
    }).execute()
    
    return {"message": "Request scrapped and equipment marked as scrapped"}

@app.delete("/requests/{request_id}")
async def delete_request(request_id: int, current_user = Depends(check_admin)):
    """Delete maintenance request"""
    supabase.table("activity_logs").delete().eq("request_id", request_id).execute()
    supabase.table("maintenance_requests").delete().eq("id", request_id).execute()
    return {"message": "Request deleted"}

# ============ Reports Routes ============

@app.get("/reports/stats")
async def get_stats(current_user = Depends(get_current_user)):
    """Get dashboard statistics"""
    requests = supabase.table("maintenance_requests").select("*").execute()
    equipment = supabase.table("equipment").select("*").execute()
    
    now = datetime.now()
    this_month = now.month
    this_year = now.year
    
    stats = {
        "total_equipment": len([e for e in equipment.data if not e.get("is_scrapped")]),
        "active_requests": len([r for r in requests.data if r["state"] not in ["Repaired", "Scrap"]]),
        "overdue_requests": len([r for r in requests.data if r["is_overdue"]]),
        "completed_this_month": len([
            r for r in requests.data 
            if r["state"] == "Repaired" and r.get("completed_at") and
            datetime.fromisoformat(r["completed_at"]).month == this_month and
            datetime.fromisoformat(r["completed_at"]).year == this_year
        ]),
        "requests_by_state": {},
        "requests_by_priority": {},
        "equipment_by_status": {}
    }
    
    # Count by state
    for r in requests.data:
        state = r["state"]
        stats["requests_by_state"][state] = stats["requests_by_state"].get(state, 0) + 1
    
    # Count by priority
    for r in requests.data:
        priority = r["priority"]
        stats["requests_by_priority"][priority] = stats["requests_by_priority"].get(priority, 0) + 1
    
    # Count equipment by status
    for e in equipment.data:
        status = e["status"]
        stats["equipment_by_status"][status] = stats["equipment_by_status"].get(status, 0) + 1
    
    return stats

@app.get("/reports/requests-by-team")
async def get_requests_by_team(current_user = Depends(get_current_user)):
    """Get request count by team"""
    teams = supabase.table("teams").select("*").eq("is_active", True).execute()
    requests = supabase.table("maintenance_requests").select("*").execute()
    
    result = []
    for team in teams.data:
        count = len([r for r in requests.data if r["maintenance_team_id"] == team["id"]])
        result.append({
            "team_id": team["id"],
            "team_name": team["name"],
            "count": count
        })
    
    return result

@app.get("/reports/requests-by-category")
async def get_requests_by_category(current_user = Depends(get_current_user)):
    """Get request count by equipment category"""
    requests = supabase.table("maintenance_requests").select("equipment_category").execute()
    
    counts = {}
    for r in requests.data:
        cat = r.get("equipment_category") or "Unknown"
        counts[cat] = counts.get(cat, 0) + 1
    
    return [{"category": k, "count": v} for k, v in counts.items()]

# ============ Activity Log Routes ============

@app.get("/requests/{request_id}/activity")
async def get_request_activity(request_id: int, current_user = Depends(get_current_user)):
    """Get activity log for a request"""
    response = supabase.table("activity_logs") \
        .select("*, users!activity_logs_user_id_fkey(email, first_name, last_name)") \
        .eq("request_id", request_id) \
        .order("created_at", desc=True) \
        .execute()
    
    return response.data

# ============ Run with: uvicorn main:app --reload ============

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)