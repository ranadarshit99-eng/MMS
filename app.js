// ==================== UTILITY FUNCTIONS ====================
function generateId(collection) { return db.generateId(collection); }
function generateRequestNumber() { return db.generateRequestNumber(); }
function formatDate(dateStr) { return db.formatDate(dateStr); }
function formatDateTime(dateStr) { return db.formatDateTime(dateStr); }
function formatDateForInput(dateStr) { return db.formatDateForInput(dateStr); }
function isOverdue(scheduledDate, state) { return db.isOverdue(scheduledDate, state); }

function showToast(message, type = 'success') {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    
    const toast = document.createElement('div');
    const colors = {
        success: 'bg-green-500',
        error: 'bg-red-500',
        warning: 'bg-yellow-500',
        info: 'bg-blue-500'
    };
    const icons = {
        success: 'fa-check-circle',
        error: 'fa-exclamation-circle',
        warning: 'fa-exclamation-triangle',
        info: 'fa-info-circle'
    };
    toast.className = `toast ${colors[type]} text-white px-4 py-3 rounded-lg shadow-lg flex items-center gap-2`;
    toast.innerHTML = `<i class="fas ${icons[type]}"></i><span>${i18n.t(message) || message}</span>`;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}

function showLoading(show) {
    const overlay = document.getElementById('loadingOverlay');
    if (overlay) overlay.classList.toggle('hidden', !show);
}

function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebarOverlay');
    sidebar.classList.toggle('-translate-x-full');
    overlay.classList.toggle('hidden');
}

// ==================== NAVIGATION ====================
let currentPageData = {};

function navigateTo(page, params = {}) {
    currentPageData = params;
    
    // Update sidebar active state
    document.querySelectorAll('.sidebar-item').forEach(item => item.classList.remove('active'));
    const navItem = document.getElementById(`nav-${page}`);
    if (navItem) navItem.classList.add('active');

    // Close mobile sidebar
    document.getElementById('sidebar').classList.add('-translate-x-full');
    document.getElementById('sidebarOverlay').classList.add('hidden');

    const mainContent = document.getElementById('mainContent');
    mainContent.innerHTML = '';

    switch(page) {
        case 'dashboard': renderDashboard(); break;
        case 'kanban': renderKanban(); break;
        case 'requests': renderRequestList(); break;
        case 'calendar': renderCalendar(); break;
        case 'equipment': renderEquipmentList(); break;
        case 'equipment-detail': renderEquipmentDetail(params.id); break;
        case 'equipment-form': renderEquipmentForm(params.id); break;
        case 'teams': renderTeamsList(); break;
        case 'team-detail': renderTeamDetail(params.id); break;
        case 'team-form': renderTeamForm(params.id); break;
        case 'reports': renderReports(); break;
        default: renderDashboard();
    }
}

// ==================== DATA MANAGEMENT ====================
function resetAllData() {
    if (!confirm('Are you sure you want to reset ALL data? This will delete all requests, equipment, teams, and members. Demo users will be preserved.')) {
        return;
    }

    // Clear all localStorage data
    localStorage.removeItem('mms_initialized');
    localStorage.removeItem('mms_equipment');
    localStorage.removeItem('mms_requests');
    localStorage.removeItem('mms_teams');
    localStorage.removeItem('mms_teamMembers');
    localStorage.removeItem('mms_activityLogs');

    // Reinitialize database
    db.initialized = false;
    db.init();

    showToast('All data has been reset to defaults!', 'success');
    navigateTo('dashboard');
}

function exportData() {
    const data = {
        equipment: db.get('equipment') || [],
        requests: db.get('requests') || [],
        teams: db.get('teams') || [],
        teamMembers: db.get('teamMembers') || [],
        activityLogs: db.get('activityLogs') || []
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mms-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);

    showToast('Data exported successfully!', 'success');
}

// ==================== DASHBOARD ====================
function renderDashboard() {
    updatePageTitle(i18n.t('dashboard.title'), 'Home');

    const equipment = db.get('equipment') || [];
    const requests = db.get('requests') || [];
    const user = auth.getCurrentUser();
    const userDisplayName = user ? (user.displayName || user.firstName || 'User') : 'User';

    const totalEquipment = equipment.filter(e => !e.is_scrapped).length;
    const activeRequests = requests.filter(r => !['Repaired', 'Scrap'].includes(r.state)).length;
    const overdueRequests = requests.filter(r => r.is_overdue).length;
    const completedMonth = requests.filter(r => {
        if (r.state !== 'Repaired' || !r.completed_at) return false;
        const compDate = new Date(r.completed_at);
        const now = new Date();
        return compDate.getMonth() === now.getMonth() && compDate.getFullYear() === now.getFullYear();
    }).length;

    const mainContent = document.getElementById('mainContent');
    mainContent.innerHTML = `
        <div class="fade-in space-y-6">
            <div class="flex items-center justify-between">
                <h1 class="text-2xl font-bold text-gray-800">Welcome, ${userDisplayName}</h1>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div class="bg-white rounded-xl shadow-sm p-5 border-b-4 border-blue-500">
                    <p class="text-sm text-gray-500" data-i18n="dashboard.totalEquipment">${i18n.t('dashboard.totalEquipment')}</p>
                    <p class="text-2xl font-bold text-gray-800">${totalEquipment}</p>
                </div>
                <div class="bg-white rounded-xl shadow-sm p-5 border-b-4 border-orange-500">
                    <p class="text-sm text-gray-500" data-i18n="dashboard.activeRequests">${i18n.t('dashboard.activeRequests')}</p>
                    <p class="text-2xl font-bold text-gray-800">${activeRequests}</p>
                </div>
                <div class="bg-white rounded-xl shadow-sm p-5 border-b-4 border-red-500">
                    <p class="text-sm text-gray-500" data-i18n="dashboard.overdueRequests">${i18n.t('dashboard.overdueRequests')}</p>
                    <p class="text-2xl font-bold text-red-600">${overdueRequests}</p>
                </div>
                <div class="bg-white rounded-xl shadow-sm p-5 border-b-4 border-green-500">
                    <p class="text-sm text-gray-500" data-i18n="dashboard.completedThisMonth">${i18n.t('dashboard.completedThisMonth')}</p>
                    <p class="text-2xl font-bold text-gray-800">${completedMonth}</p>
                </div>
            </div>

            <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div class="lg:col-span-2 bg-white rounded-xl shadow-sm p-5">
                    <h3 class="text-lg font-semibold text-gray-800 mb-4" data-i18n="dashboard.recentRequests">${i18n.t('dashboard.recentRequests')}</h3>
                    <div class="space-y-4" id="recentRequests">
                        ${renderRecentRequests()}
                    </div>
                </div>

                <div class="bg-white rounded-xl shadow-sm p-5">
                    <h3 class="text-lg font-semibold text-gray-800 mb-4" data-i18n="dashboard.quickActions">${i18n.t('dashboard.quickActions')}</h3>
                    <div class="grid grid-cols-1 gap-2">
                        <button onclick="openNewRequestModal()" class="w-full py-2 px-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition flex items-center justify-center gap-2">
                            <i class="fas fa-plus-circle"></i> ${i18n.t('dashboard.newRequest')}
                        </button>
                        <button onclick="navigateTo('equipment-form')" class="w-full py-2 px-4 border border-blue-600 text-blue-600 rounded-lg hover:bg-blue-50 transition flex items-center justify-center gap-2">
                            <i class="fas fa-tools"></i> ${i18n.t('dashboard.addEquipment')}
                        </button>
                        <button onclick="navigateTo('reports')" class="w-full py-2 px-4 border border-gray-300 text-gray-600 rounded-lg hover:bg-gray-50 transition flex items-center justify-center gap-2">
                            <i class="fas fa-chart-line"></i> ${i18n.t('dashboard.viewReports')}
                        </button>
                    </div>
                    
                    <div class="mt-8">
                        <h3 class="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4" data-i18n="dashboard.requestOverview">${i18n.t('dashboard.requestOverview')}</h3>
                        <div class="grid grid-cols-2 gap-4">
                            ${renderMiniKanban()}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
}

function renderRecentRequests() {
    const requests = db.get('requests') || [];
    const equipment = db.get('equipment') || [];
    const recent = requests.slice(-5).reverse();

    if (recent.length === 0) {
        return `<p class="text-gray-500 text-center py-4">${i18n.t('messages.noData')}</p>`;
    }

    return recent.map(r => {
        const eq = equipment.find(e => e.id === r.equipment_id);
        const stateClass = `badge-${r.state.replace(' ', '').toLowerCase()}`;
        
        return `
            <div class="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                <div class="flex-1">
                    <div class="flex items-center gap-2">
                        <span class="text-xs font-mono text-gray-500">${r.request_number}</span>
                        <span class="text-xs px-2 py-0.5 rounded ${stateClass}">${i18n.t(`requests.state.${r.state.replace(' ', '').toLowerCase()}`) || r.state}</span>
                    </div>
                    <p class="text-sm font-medium text-gray-800 truncate">${r.subject}</p>
                    <p class="text-xs text-gray-500">${eq ? eq.name : 'Unknown'}</p>
                </div>
                <span class="text-xs px-2 py-1 rounded priority-${r.priority.toLowerCase()}">${i18n.t(`requests.priority.${r.priority.toLowerCase()}`) || r.priority}</span>
            </div>
        `;
    }).join('');
}

function renderMiniKanban() {
    const requests = db.get('requests') || [];
    const states = ['New', 'In Progress', 'Repaired', 'Scrap'];
    
    return states.map(state => {
        const count = requests.filter(r => r.state === state).length;
        const colors = {
            'New': 'bg-gray-500',
            'In Progress': 'bg-orange-500',
            'Repaired': 'bg-green-500',
            'Scrap': 'bg-red-500'
        };
        return `
            <div class="text-center p-4 bg-gray-50 rounded-lg">
                <p class="text-3xl font-bold ${count > 0 ? colors[state].replace('bg-', 'text-') : 'text-gray-400'}">${count}</p>
                <p class="text-sm text-gray-500">${i18n.t(`requests.state.${state.replace(' ', '').toLowerCase()}`) || state}</p>
            </div>
        `;
    }).join('');
}

function updatePageTitle(title, breadcrumb) {
    document.getElementById('pageTitle').innerHTML = `
        <h2 class="text-xl font-bold text-gray-800">${title}</h2>
        <p class="text-sm text-gray-500">${breadcrumb}</p>
    `;
}

// ==================== KANBAN BOARD ====================
function renderKanban(filters = {}) {
    updatePageTitle(i18n.t('nav.kanban'), 'Requests / Kanban');

    const requests = db.get('requests') || [];
    const equipment = db.get('equipment') || [];
    const teamMembers = db.get('teamMembers') || [];

    let filteredRequests = requests;
    
    // Apply filters
    if (filters.team) {
        filteredRequests = filteredRequests.filter(r => r.maintenance_team_id == filters.team);
    }
    if (filters.category) {
        filteredRequests = filteredRequests.filter(r => r.equipment_category === filters.category);
    }
    if (filters.priority) {
        filteredRequests = filteredRequests.filter(r => r.priority === filters.priority);
    }
    if (filters.type) {
        filteredRequests = filteredRequests.filter(r => r.request_type === filters.type);
    }

    const states = ['New', 'In Progress', 'Repaired', 'Scrap'];
    const categories = [...new Set(equipment.map(e => e.category))];
    const teams = db.get('teams') || [];

    const mainContent = document.getElementById('mainContent');
    mainContent.innerHTML = `
        <div class="fade-in space-y-4">
            <div class="bg-white rounded-xl shadow-sm p-4 flex flex-wrap gap-3 items-center">
                <span class="text-sm font-medium text-gray-700">${i18n.t('common.filter')}:</span>
                <select id="filterTeam" onchange="applyKanbanFilters()" class="px-3 py-1.5 border rounded-lg text-sm">
                    <option value="">${i18n.t('requests.filters.team')}</option>
                    ${teams.map(t => `<option value="${t.id}">${t.name}</option>`).join('')}
                </select>
                <select id="filterCategory" onchange="applyKanbanFilters()" class="px-3 py-1.5 border rounded-lg text-sm">
                    <option value="">${i18n.t('requests.filters.category')}</option>
                    ${categories.map(c => `<option value="${c}">${c}</option>`).join('')}
                </select>
                <select id="filterPriority" onchange="applyKanbanFilters()" class="px-3 py-1.5 border rounded-lg text-sm">
                    <option value="">${i18n.t('requests.filters.priority')}</option>
                    <option value="Low">${i18n.t('requests.priority.low')}</option>
                    <option value="Medium">${i18n.t('requests.priority.medium')}</option>
                    <option value="High">${i18n.t('requests.priority.high')}</option>
                    <option value="Critical">${i18n.t('requests.priority.critical')}</option>
                </select>
                <select id="filterType" onchange="applyKanbanFilters()" class="px-3 py-1.5 border rounded-lg text-sm">
                    <option value="">${i18n.t('requests.filters.type')}</option>
                    <option value="Corrective">${i18n.t('requests.type.corrective')}</option>
                    <option value="Preventive">${i18n.t('requests.type.preventive')}</option>
                </select>
                <button onclick="resetKanbanFilters()" class="px-3 py-1.5 text-sm text-blue-500 hover:bg-blue-50 rounded-lg">${i18n.t('requests.filters.reset')}</button>
            </div>

            <div class="flex overflow-x-auto gap-4 pb-4" id="kanbanBoard">
                ${states.map(state => renderKanbanColumn(state, filteredRequests, equipment, teamMembers)).join('')}
            </div>
        </div>
    `;

    // Initialize drag and drop
    initDragAndDrop();
}

function renderKanbanColumn(state, requests, equipment, teamMembers) {
    const columnRequests = requests.filter(r => r.state === state);
    const columnColors = {
        'New': 'border-gray-400',
        'In Progress': 'border-orange-400',
        'Repaired': 'border-green-400',
        'Scrap': 'border-red-400'
    };

    return `
        <div class="bg-gray-100 rounded-xl p-3 kanban-column min-w-[300px] flex-shrink-0" data-state="${state}">
            <div class="flex items-center justify-between mb-3 pb-2 border-b-2 ${columnColors[state] || 'border-gray-400'}">
                <h3 class="font-semibold text-gray-700">${i18n.t(`requests.state.${state.replace(' ', '').toLowerCase()}`) || state}</h3>
                <span class="bg-white px-2 py-1 rounded-full text-sm font-medium text-gray-600">${columnRequests.length}</span>
            </div>
            <div class="space-y-3 h-full" ondragover="handleDragOver(event)" ondrop="handleDrop(event, '${state}')">
                ${columnRequests.map(r => renderKanbanCard(r, equipment, teamMembers)).join('')}
            </div>
        </div>
    `;
}

function renderKanbanCard(request, equipment, teamMembers) {
    let targetName = 'Unknown';
    if (request.equipment_id) {
        const eq = equipment.find(e => e.id === request.equipment_id);
        targetName = eq ? eq.name : 'Unknown';
    } else if (request.work_center_id) {
        const workCenters = db.get('workCenters') || [];
        const wc = workCenters.find(w => w.id === request.work_center_id);
        targetName = wc ? `[WC] ${wc.name}` : 'Unknown Work Center';
    }

    const technician = teamMembers.find(m => m.id === request.assigned_technician_id);
    
    let borderClass = '';
    let statusBadge = '';
    
    if (request.is_overdue) {
        borderClass = 'border-l-4 border-l-red-500';
        statusBadge = '<span class="bg-red-500 text-white text-[10px] px-1.5 py-0.5 rounded font-bold uppercase">Overdue</span>';
    }

    const typeColor = request.request_type === 'Preventive' ? 'bg-blue-100 text-blue-700' : 'bg-orange-100 text-orange-700';
    
    return `
        <div class="card bg-white rounded-lg shadow-sm p-3 cursor-pointer hover:shadow-md transition ${borderClass}" 
             draggable="true" 
             data-id="${request.id}"
             onclick="openRequestDetail(${request.id})">
            <div class="flex items-center justify-between mb-2">
                <span class="text-xs font-mono text-gray-400">${request.request_number}</span>
                ${statusBadge}
            </div>
            <p class="font-semibold text-gray-800 text-sm mb-2 line-clamp-2">${request.subject}</p>
            <div class="flex items-center gap-2 mb-2">
                <i class="fas ${request.work_center_id ? 'fa-industry' : 'fa-server'} text-gray-400 text-[10px]"></i>
                <span class="text-[11px] text-gray-500 truncate">${targetName}</span>
            </div>
            <div class="flex items-center gap-2 mb-2">
                <span class="text-[10px] px-1.5 py-0.5 rounded font-medium ${typeColor}">${i18n.t(`requests.type.${request.request_type.toLowerCase()}`) || request.request_type}</span>
                <span class="text-[10px] px-1.5 py-0.5 rounded font-medium priority-${request.priority.toLowerCase()}">${i18n.t(`requests.priority.${request.priority.toLowerCase()}`) || request.priority}</span>
            </div>
            ${request.scheduled_date ? `
                <div class="flex items-center gap-2 text-[11px] text-gray-400">
                    <i class="fas fa-calendar"></i>
                    <span class="${request.is_overdue ? 'text-red-500 font-semibold' : ''}">${formatDate(request.scheduled_date)}</span>
                </div>
            ` : ''}
            <div class="flex items-center gap-2 mt-2 pt-2 border-t border-gray-50">
                <div class="w-5 h-5 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-white text-[10px] font-bold">
                    ${technician ? technician.name.charAt(0) : '?'}
                </div>
                <span class="text-[11px] text-gray-500 truncate">${technician ? technician.name : 'Unassigned'}</span>
            </div>
        </div>
    `;
}

function initDragAndDrop() {
    const cards = document.querySelectorAll('[draggable="true"]');
    cards.forEach(card => {
        card.addEventListener('dragstart', handleDragStart);
        card.addEventListener('dragend', handleDragEnd);
    });
}

function handleDragStart(e) {
    e.target.classList.add('dragging');
    e.dataTransfer.setData('text/plain', e.target.dataset.id);
}

function handleDragEnd(e) {
    e.target.classList.remove('dragging');
}

function handleDragOver(e) {
    e.preventDefault();
    e.currentTarget.classList.add('drag-over');
}

function handleDrop(e, newState) {
    e.preventDefault();
    e.currentTarget.classList.remove('drag-over');
    
    const requestId = parseInt(e.dataTransfer.getData('text/plain'));
    updateRequestState(requestId, newState);
}

function updateRequestState(requestId, newState) {
    const requests = db.get('requests') || [];
    const request = requests.find(r => r.id === requestId);
    if (!request) return;

    const oldState = request.state;
    request.state = newState;
    request.updated_at = new Date().toISOString();

    if (newState === 'In Progress' && !request.started_at) {
        request.started_at = new Date().toISOString();
    }
    if (newState === 'Repaired') {
        request.completed_at = new Date().toISOString();
        if (!request.duration_hours) {
            showToast('messages.durationRequired', 'warning');
            return;
        }
    }
    if (newState === 'Scrap') {
        const equipment = db.get('equipment') || [];
        const eq = equipment.find(e => e.id === request.equipment_id);
        if (eq) {
            eq.is_scrapped = true;
            eq.status = 'Scrapped';
            db.set('equipment', equipment);
        }
    }

    request.is_overdue = isOverdue(request.scheduled_date, newState);

    db.set('requests', requests);
    showToast(`Request moved to ${newState}`);
    renderKanban(getCurrentFilters());
}

function applyKanbanFilters() {
    const filters = {
        team: document.getElementById('filterTeam')?.value,
        category: document.getElementById('filterCategory')?.value,
        priority: document.getElementById('filterPriority')?.value,
        type: document.getElementById('filterType')?.value
    };
    setCurrentFilters(filters);
    renderKanban(filters);
}

function resetKanbanFilters() {
    document.querySelectorAll('#kanbanBoard select').forEach(s => s.value = '');
    setCurrentFilters({});
    renderKanban({});
}

let currentFilters = {};
function setCurrentFilters(filters) { currentFilters = filters; }
function getCurrentFilters() { return currentFilters; }

// ==================== REQUEST LIST ====================
function renderRequestList() {
    const user = auth.getCurrentUser();
    const isUserOnly = user && user.role === 'user';
    const filterOwn = currentPageData && currentPageData.filter === 'own';

    updatePageTitle(filterOwn ? 'My Support Tickets' : i18n.t('requests.title'), filterOwn ? 'Home / My Tickets' : 'Requests / List View');

    const requests = db.get('requests') || [];
    const equipment = db.get('equipment') || [];
    const teams = db.get('teams') || [];
    const teamMembers = db.get('teamMembers') || [];

    // Filter by ownership if requested
    let displayRequests = requests;
    if (filterOwn) {
        displayRequests = requests.filter(r => r.created_by === user.id);
    }

    const mainContent = document.getElementById('mainContent');
    mainContent.innerHTML = `
        <div class="fade-in space-y-4">
            <!-- Search and Filters -->
            <div class="bg-white rounded-xl shadow-sm p-4 flex flex-wrap gap-3 items-center">
                <div class="flex-1 min-w-64">
                    <div class="relative">
                        <i class="fas fa-search absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"></i>
                        <input type="text" id="requestSearch" placeholder="${i18n.t('requests.search')}" 
                               class="w-full pl-10 pr-4 py-2 border rounded-lg text-sm"
                               oninput="filterRequestList()">
                    </div>
                </div>
                ${!isUserOnly ? `
                <select id="listFilterTeam" onchange="filterRequestList()" class="px-3 py-2 border rounded-lg text-sm">
                    <option value="">${i18n.t('requests.allTeams')}</option>
                    ${teams.map(t => `<option value="${t.id}">${t.name}</option>`).join('')}
                </select>
                ` : ''}
                <select id="listFilterState" onchange="filterRequestList()" class="px-3 py-2 border rounded-lg text-sm">
                    <option value="">${i18n.t('requests.allStates')}</option>
                    <option value="New">${i18n.t('requests.state.new')}</option>
                    <option value="Accepted">Accepted</option>
                    <option value="In Progress">${i18n.t('requests.state.inProgress')}</option>
                    <option value="Pending Confirmation">Pending Confirmation</option>
                    <option value="Repaired">${i18n.t('requests.state.repaired')}</option>
                    <option value="Scrap">${i18n.t('requests.state.scrap')}</option>
                </select>
                <select id="listFilterPriority" onchange="filterRequestList()" class="px-3 py-2 border rounded-lg text-sm">
                    <option value="">${i18n.t('requests.allPriorities')}</option>
                    <option value="Low">${i18n.t('requests.priority.low')}</option>
                    <option value="Medium">${i18n.t('requests.priority.medium')}</option>
                    <option value="High">${i18n.t('requests.priority.high')}</option>
                    <option value="Critical">${i18n.t('requests.priority.critical')}</option>
                </select>
            </div>

            <!-- Table -->
            <div class="bg-white rounded-xl shadow-sm overflow-hidden">
                <table class="w-full">
                    <thead class="bg-gray-50">
                        <tr>
                            <th class="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">${i18n.t('requests.columns.requestNumber')}</th>
                            <th class="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">${i18n.t('requests.columns.subject')}</th>
                            <th class="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">${i18n.t('requests.columns.equipment')}</th>
                            <th class="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">${i18n.t('requests.columns.type')}</th>
                            <th class="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">${i18n.t('requests.columns.technician')}</th>
                            <th class="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">${i18n.t('requests.columns.state')}</th>
                            <th class="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">${i18n.t('requests.columns.priority')}</th>
                            <th class="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">${i18n.t('requests.columns.actions')}</th>
                        </tr>
                    </thead>
                    <tbody id="requestTableBody" class="divide-y divide-gray-200">
                        ${renderRequestTableRows(displayRequests, equipment, teams, teamMembers)}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

function renderRequestTableRows(requests, equipment, teams, teamMembers) {
    if (requests.length === 0) {
        return `<tr><td colspan="8" class="px-4 py-8 text-center text-gray-500">${i18n.t('messages.noData')}</td></tr>`;
    }

    const workCenters = db.get('workCenters') || [];

    return requests.map(r => {
        let targetName = 'Unknown';
        if (r.equipment_id) {
            const eq = equipment.find(e => e.id === r.equipment_id);
            targetName = eq ? eq.name : 'Unknown';
        } else if (r.work_center_id) {
            const wc = workCenters.find(w => w.id === r.work_center_id);
            targetName = wc ? wc.name : 'Unknown Work Center';
        }

        const technician = teamMembers.find(m => m.id === r.assigned_technician_id);
        
        return `
            <tr class="hover:bg-gray-50 transition">
                <td class="px-4 py-3 text-sm font-mono text-gray-600">${r.request_number}</td>
                <td class="px-4 py-3 text-sm font-medium text-gray-800">${r.subject}</td>
                <td class="px-4 py-3 text-sm text-gray-600">
                    <div class="flex items-center gap-2">
                        <i class="fas ${r.work_center_id ? 'fa-industry text-purple-500' : 'fa-server text-blue-500'} text-xs"></i>
                        ${targetName}
                    </div>
                </td>
                <td class="px-4 py-3">
                    <span class="text-xs px-2 py-1 rounded ${r.request_type === 'Preventive' ? 'bg-blue-100 text-blue-700' : 'bg-orange-100 text-orange-700'}">${i18n.t(`requests.type.${r.request_type.toLowerCase()}`) || r.request_type}</span>
                </td>
                <td class="px-4 py-3 text-sm text-gray-600">${technician ? technician.name : '-'}</td>
                <td class="px-4 py-3">
                    <span class="text-xs px-2 py-1 rounded badge-${r.state.replace(' ', '').toLowerCase()}">${i18n.t(`requests.state.${r.state.replace(' ', '').toLowerCase()}`) || r.state}</span>
                </td>
                <td class="px-4 py-3">
                    <span class="text-xs px-2 py-1 rounded priority-${r.priority.toLowerCase()}">${i18n.t(`requests.priority.${r.priority.toLowerCase()}`) || r.priority}</span>
                </td>
                <td class="px-4 py-3">
                    <button onclick="openRequestDetail(${r.id})" class="text-blue-500 hover:text-blue-700 p-1 flex items-center gap-1">
                        <i class="fas fa-eye"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

function filterRequestList() {
    const search = document.getElementById('requestSearch').value.toLowerCase();
    const team = document.getElementById('listFilterTeam').value;
    const state = document.getElementById('listFilterState').value;
    const priority = document.getElementById('listFilterPriority').value;

    let requests = db.get('requests') || [];
    
    if (search) {
        requests = requests.filter(r => 
            r.request_number.toLowerCase().includes(search) ||
            r.subject.toLowerCase().includes(search)
        );
    }
    if (team) {
        requests = requests.filter(r => r.maintenance_team_id == team);
    }
    if (state) {
        requests = requests.filter(r => r.state === state);
    }
    if (priority) {
        requests = requests.filter(r => r.priority === priority);
    }

    const equipment = db.get('equipment') || [];
    const teams = db.get('teams') || [];
    const teamMembers = db.get('teamMembers') || [];

    document.getElementById('requestTableBody').innerHTML = renderRequestTableRows(requests, equipment, teams, teamMembers);
}

// ==================== CALENDAR VIEW ====================
function renderCalendar(year = null, month = null) {
    updatePageTitle(i18n.t('nav.calendar'), 'Requests / Calendar View');

    const now = new Date();
    const currentYear = year || now.getFullYear();
    const currentMonth = month || now.getMonth();
    
    const requests = db.get('requests') || [];
    const equipment = db.get('equipment') || [];

    const firstDay = new Date(currentYear, currentMonth, 1);
    const lastDay = new Date(currentYear, currentMonth + 1, 0);
    const startDay = firstDay.getDay();
    const totalDays = lastDay.getDate();

    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

    const prevMonth = currentMonth === 0 ? 11 : currentMonth - 1;
    const prevYear = currentMonth === 0 ? currentYear - 1 : currentYear;
    const nextMonth = currentMonth === 11 ? 0 : currentMonth + 1;
    const nextYear = currentMonth === 11 ? currentYear + 1 : currentYear;

    let calendarDays = '';
    
    for (let i = 0; i < startDay; i++) {
        calendarDays += '<div class="p-2 bg-gray-50"></div>';
    }

    for (let day = 1; day <= totalDays; day++) {
        const date = new Date(currentYear, currentMonth, day);
        const dateStr = date.toISOString().split('T')[0];
        const dayRequests = requests.filter(r => r.scheduled_date && r.scheduled_date.split('T')[0] === dateStr);
        const isToday = date.toDateString() === now.toDateString();

        calendarDays += `
            <div class="calendar-day p-2 min-h-24 border border-gray-100 ${isToday ? 'bg-blue-50' : 'bg-white'}" 
                 onclick="handleCalendarDateClick('${dateStr}')">
                <div class="flex items-center justify-between mb-1">
                    <span class="text-sm font-medium ${isToday ? 'text-blue-600' : 'text-gray-700'}">${day}</span>
                    ${dayRequests.length > 0 ? `<span class="text-xs text-gray-500">${dayRequests.length}</span>` : ''}
                </div>
                <div class="space-y-1">
                    ${dayRequests.slice(0, 3).map(r => {
                        const eq = equipment.find(e => e.id === r.equipment_id);
                        const typeColor = r.request_type === 'Preventive' ? 'bg-blue-500' : 'bg-orange-500';
                        const overdueClass = r.is_overdue ? 'border border-red-500' : '';
                        return `
                            <div class="calendar-event ${typeColor} text-white truncate ${overdueClass}" 
                                 onclick="event.stopPropagation(); openRequestDetail(${r.id})"
                                 title="${r.subject} - ${eq ? eq.name : ''}">
                                ${r.request_number}
                            </div>
                        `;
                    }).join('')}
                    ${dayRequests.length > 3 ? `<div class="text-xs text-gray-500">+${dayRequests.length - 3} ${i18n.t('calendar.more')}</div>` : ''}
                </div>
            </div>
        `;
    }

    const mainContent = document.getElementById('mainContent');
    mainContent.innerHTML = `
        <div class="fade-in space-y-4">
            <!-- Calendar Header -->
            <div class="bg-white rounded-xl shadow-sm p-4 flex items-center justify-between">
                <button onclick="renderCalendar(${prevYear}, ${prevMonth})" class="p-2 hover:bg-gray-100 rounded-lg">
                    <i class="fas fa-chevron-left text-gray-600"></i>
                </button>
                <h3 class="text-xl font-bold text-gray-800">${monthNames[currentMonth]} ${currentYear}</h3>
                <button onclick="renderCalendar(${nextYear}, ${nextMonth})" class="p-2 hover:bg-gray-100 rounded-lg">
                    <i class="fas fa-chevron-right text-gray-600"></i>
                </button>
            </div>

            <!-- Legend -->
            <div class="flex flex-wrap gap-4 text-sm">
                <div class="flex items-center gap-2">
                    <span class="w-3 h-3 rounded bg-blue-500"></span>
                    <span class="text-gray-600">${i18n.t('calendar.preventive')}</span>
                </div>
                <div class="flex items-center gap-2">
                    <span class="w-3 h-3 rounded bg-orange-500"></span>
                    <span class="text-gray-600">${i18n.t('calendar.corrective')}</span>
                </div>
                <div class="flex items-center gap-2">
                    <span class="w-3 h-3 rounded border-2 border-red-500"></span>
                    <span class="text-gray-600">${i18n.t('calendar.overdue')}</span>
                </div>
            </div>

            <!-- Calendar Grid -->
            <div class="bg-white rounded-xl shadow-sm overflow-hidden">
                <div class="grid grid-cols-7 bg-gray-100">
                    ${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => `
                        <div class="p-2 text-center text-xs font-semibold text-gray-600 uppercase">${day}</div>
                    `).join('')}
                </div>
                <div class="grid grid-cols-7" id="calendarDays">
                    ${calendarDays}
                </div>
            </div>
        </div>
    `;
}

function handleCalendarDateClick(dateStr) {
    openNewRequestModal(dateStr);
}

// ==================== REQUEST MODAL ====================
function openNewRequestModal(prefillDate = null) {
    const equipment = db.get('equipment') || [];
    const workCenters = db.get('workCenters') || [];
    const teams = db.get('teams') || [];
    const teamMembers = db.get('teamMembers') || [];
    const availableEquipment = equipment.filter(e => !e.is_scrapped);

    const modalContent = document.getElementById('modalContent');
    modalContent.innerHTML = `
        <div class="bg-white rounded-xl shadow-xl w-full max-w-2xl mt-4 md:mt-10 fade-in">
            <div class="flex items-center justify-between p-4 border-b">
                <h3 class="text-lg font-semibold text-gray-800">${i18n.t('modal.newRequest')}</h3>
                <button onclick="closeModal()" class="p-2 hover:bg-gray-100 rounded-lg">
                    <i class="fas fa-times text-gray-500"></i>
                </button>
            </div>
            <form onsubmit="saveRequest(event)" class="p-4 space-y-4 max-h-[80vh] overflow-y-auto">
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div class="md:col-span-2">
                        <label class="block text-sm font-medium text-gray-700 mb-1">${i18n.t('requests.columns.subject')} *</label>
                        <input type="text" name="subject" required class="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500" placeholder="">
                    </div>
                    
                    <div class="md:col-span-2 bg-gray-50 p-3 rounded-lg flex items-center gap-6">
                        <span class="text-sm font-semibold text-gray-700">${i18n.t('requests.requestTarget')}:</span>
                        <label class="flex items-center gap-2 cursor-pointer">
                            <input type="radio" name="target_type" value="equipment" checked onchange="toggleRequestTarget(this.value)" class="w-4 h-4 text-blue-600">
                            <span class="text-sm text-gray-700">${i18n.t('equipment.title')}</span>
                        </label>
                        <label class="flex items-center gap-2 cursor-pointer">
                            <input type="radio" name="target_type" value="workcenter" onchange="toggleRequestTarget(this.value)" class="w-4 h-4 text-blue-600">
                            <span class="text-sm text-gray-700">${i18n.t('requests.workCenter')}</span>
                        </label>
                    </div>

                    <div id="equipmentTargetSection">
                        <label class="block text-sm font-medium text-gray-700 mb-1">${i18n.t('equipment.title')} *</label>
                        <select name="equipment_id" id="equipmentSelect" class="w-full px-3 py-2 border rounded-lg" onchange="autoFillEquipment(this.value)">
                            <option value="">${i18n.t('messages.selectEquipment')}</option>
                            ${availableEquipment.map(e => `<option value="${e.id}">${e.name} (${e.category})</option>`).join('')}
                        </select>
                    </div>

                    <div id="workCenterTargetSection" class="hidden">
                        <label class="block text-sm font-medium text-gray-700 mb-1">${i18n.t('requests.workCenter')} *</label>
                        <select name="work_center_id" id="workCenterSelect" class="w-full px-3 py-2 border rounded-lg">
                            <option value="">${i18n.t('requests.selectWorkCenter')}</option>
                            ${workCenters.map(wc => `<option value="${wc.id}">${wc.name} (${wc.department})</option>`).join('')}
                        </select>
                    </div>

                    <div class="md:col-span-2">
                        <label class="block text-sm font-medium text-gray-700 mb-1">${i18n.t('equipment.fields.description')}</label>
                        <textarea name="description" rows="3" class="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"></textarea>
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-1">${i18n.t('requests.columns.type')} *</label>
                        <select name="request_type" required class="w-full px-3 py-2 border rounded-lg">
                            <option value="Corrective">${i18n.t('requests.type.corrective')}</option>
                            <option value="Preventive">${i18n.t('requests.type.preventive')}</option>
                        </select>
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-1">${i18n.t('requests.columns.priority')} *</label>
                        <select name="priority" required class="w-full px-3 py-2 border rounded-lg">
                            <option value="Low">${i18n.t('requests.priority.low')}</option>
                            <option value="Medium">${i18n.t('requests.priority.medium')}</option>
                            <option value="High">${i18n.t('requests.priority.high')}</option>
                            <option value="Critical">${i18n.t('requests.priority.critical')}</option>
                        </select>
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-1">${i18n.t('equipment.fields.category')}</label>
                        <input type="text" name="equipment_category" readonly class="w-full px-3 py-2 border rounded-lg bg-gray-50 text-gray-500">
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-1">${i18n.t('equipment.fields.maintenanceTeam')}</label>
                        <select name="maintenance_team_id" class="w-full px-3 py-2 border rounded-lg">
                            <option value="">${i18n.t('messages.selectTeam')}</option>
                            ${teams.map(t => `<option value="${t.id}">${t.name}</option>`).join('')}
                        </select>
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-1">${i18n.t('equipment.fields.defaultTechnician')}</label>
                        <select name="assigned_technician_id" class="w-full px-3 py-2 border rounded-lg">
                            <option value="">${i18n.t('messages.selectTechnician')}</option>
                            ${teamMembers.map(m => `<option value="${m.id}">${m.name} (${m.role})</option>`).join('')}
                        </select>
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-1">${i18n.t('requests.columns.scheduled')}</label>
                        <input type="datetime-local" name="scheduled_date" value="${prefillDate ? formatDateForInput(prefillDate) : ''}" class="w-full px-3 py-2 border rounded-lg">
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-1">${i18n.t('messages.notes') || 'Notes'}</label>
                        <textarea name="notes" rows="2" class="w-full px-3 py-2 border rounded-lg"></textarea>
                    </div>
                </div>
                <div class="flex justify-end gap-3 pt-4 border-t">
                    <button type="button" onclick="closeModal()" class="px-4 py-2 border rounded-lg text-gray-700 hover:bg-gray-50">${i18n.t('modal.cancel')}</button>
                    <button type="submit" class="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">${i18n.t('modal.create')}</button>
                </div>
            </form>
        </div>
    `;
    document.getElementById('modalContainer').classList.remove('hidden');
}

function toggleRequestTarget(value) {
    const eqSection = document.getElementById('equipmentTargetSection');
    const wcSection = document.getElementById('workCenterTargetSection');
    const eqSelect = document.getElementById('equipmentSelect');
    const wcSelect = document.getElementById('workCenterSelect');

    if (value === 'equipment') {
        eqSection.classList.remove('hidden');
        wcSection.classList.add('hidden');
        eqSelect.setAttribute('required', 'true');
        wcSelect.removeAttribute('required');
        wcSelect.value = '';
    } else {
        eqSection.classList.add('hidden');
        wcSection.classList.remove('hidden');
        wcSelect.setAttribute('required', 'true');
        eqSelect.removeAttribute('required');
        eqSelect.value = '';
        // Clear category when switching to WC
        const catInput = document.querySelector('input[name="equipment_category"]');
        if (catInput) catInput.value = 'Work Center';
    }
}

function autoFillEquipment(equipmentId) {
    if (!equipmentId) return;
    
    const equipment = db.get('equipment') || [];
    const eq = equipment.find(e => e.id == equipmentId);
    if (!eq) return;

    const form = document.querySelector('form');
    const catInput = form.querySelector('[name="equipment_category"]');
    const teamSelect = form.querySelector('[name="maintenance_team_id"]');
    const techSelect = form.querySelector('[name="assigned_technician_id"]');

    if (catInput) catInput.value = eq.category || '';
    if (teamSelect) teamSelect.value = eq.maintenance_team_id || '';
    if (techSelect) techSelect.value = eq.default_technician_id || '';
}

function saveRequest(event) {
    event.preventDefault();
    const form = event.target;
    const formData = new FormData(form);
    const targetType = formData.get('target_type');

    const requests = db.get('requests') || [];
    let equipmentId = null;
    let workCenterId = null;
    let category = '';

    if (targetType === 'equipment') {
        equipmentId = parseInt(formData.get('equipment_id'));
        const equipment = db.get('equipment') || [];
        const eq = equipment.find(e => e.id === equipmentId);
        category = eq ? eq.category : '';
    } else {
        workCenterId = parseInt(formData.get('work_center_id'));
        category = 'Work Center';
    }

    const newRequest = {
        id: generateId('requests'),
        request_number: generateRequestNumber(),
        subject: formData.get('subject'),
        description: formData.get('description'),
        request_type: formData.get('request_type'),
        equipment_id: equipmentId,
        work_center_id: workCenterId,
        equipment_category: category,
        maintenance_team_id: parseInt(formData.get('maintenance_team_id')) || null,
        assigned_technician_id: parseInt(formData.get('assigned_technician_id')) || null,
        scheduled_date: formData.get('scheduled_date') ? new Date(formData.get('scheduled_date')).toISOString() : null,
        started_at: null,
        completed_at: null,
        duration_hours: null,
        state: 'New',
        priority: formData.get('priority'),
        is_overdue: false,
        notes: formData.get('notes'),
        created_by: auth.getCurrentUser()?.id || 1,
        created_at: new Date().toISOString()
    };

    newRequest.is_overdue = isOverdue(newRequest.scheduled_date, newRequest.state);

    requests.push(newRequest);
    db.set('requests', requests);

    showToast('messages.created', 'success');
    closeModal();
    navigateTo('requests');
}

function openRequestDetail(requestId) {
    const requests = db.get('requests') || [];
    const equipment = db.get('equipment') || [];
    const workCenters = db.get('workCenters') || [];
    const teams = db.get('teams') || [];
    const teamMembers = db.get('teamMembers') || [];
    const activityLogs = db.get('activityLogs') || [];

    const request = requests.find(r => r.id === requestId);
    if (!request) return;

    let targetName = 'Unknown';
    let targetType = 'Equipment';
    let targetCategory = request.equipment_category || '';

    if (request.equipment_id) {
        const eq = equipment.find(e => e.id === request.equipment_id);
        targetName = eq ? eq.name : 'Unknown';
    } else if (request.work_center_id) {
        const wc = workCenters.find(w => w.id === request.work_center_id);
        targetName = wc ? wc.name : 'Unknown Work Center';
        targetType = 'Work Center';
    }

    const team = teams.find(t => t.id === request.maintenance_team_id);
    const technician = teamMembers.find(m => m.id === request.assigned_technician_id);
    const logs = activityLogs.filter(l => l.request_id === requestId).sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    const modalContent = document.getElementById('modalContent');
    modalContent.innerHTML = `
        <div class="bg-white rounded-xl shadow-xl w-full max-w-3xl mt-4 md:mt-10 fade-in">
            <div class="flex items-center justify-between p-4 border-b bg-gradient-to-r from-blue-600 to-blue-700 rounded-t-xl">
                <div>
                    <div class="flex items-center gap-2 text-white">
                        <span class="font-mono">${request.request_number}</span>
                        <span class="text-xs px-2 py-1 rounded badge-${request.state.replace(' ', '').toLowerCase()}">${i18n.t(`requests.state.${request.state.replace(' ', '').toLowerCase()}`) || request.state}</span>
                        <span class="text-xs px-2 py-1 rounded priority-${request.priority.toLowerCase()}">${i18n.t(`requests.priority.${request.priority.toLowerCase()}`) || request.priority}</span>
                    </div>
                    <h3 class="text-lg font-semibold text-white mt-1">${request.subject}</h3>
                </div>
                <button onclick="closeModal()" class="p-2 hover:bg-white/20 rounded-lg text-white">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            
            <div class="p-4 space-y-4 max-h-[70vh] overflow-y-auto">
                <!-- Details Grid -->
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div class="bg-gray-50 p-3 rounded-lg">
                        <p class="text-xs text-gray-500 uppercase">${targetType}</p>
                        <p class="font-medium text-gray-800">${targetName}</p>
                        <p class="text-sm text-gray-500">${targetCategory}</p>
                    </div>
                    <div class="bg-gray-50 p-3 rounded-lg">
                        <p class="text-xs text-gray-500 uppercase">${i18n.t('requests.columns.type')}</p>
                        <p class="font-medium text-gray-800">${i18n.t(`requests.type.${request.request_type.toLowerCase()}`) || request.request_type}</p>
                    </div>
                    <div class="bg-gray-50 p-3 rounded-lg">
                        <p class="text-xs text-gray-500 uppercase">${i18n.t('equipment.fields.maintenanceTeam')}</p>
                        <p class="font-medium text-gray-800">${team ? team.name : 'Unassigned'}</p>
                    </div>
                    <div class="bg-gray-50 p-3 rounded-lg">
                        <p class="text-xs text-gray-500 uppercase">${i18n.t('equipment.fields.defaultTechnician')}</p>
                        <p class="font-medium text-gray-800">${technician ? technician.name : 'Unassigned'}</p>
                    </div>
                    <div class="bg-gray-50 p-3 rounded-lg">
                        <p class="text-xs text-gray-500 uppercase">${i18n.t('requests.columns.scheduled')}</p>
                        <p class="font-medium ${request.is_overdue ? 'text-red-500' : 'text-gray-800'}">${formatDateTime(request.scheduled_date)}</p>
                        ${request.is_overdue ? '<span class="text-xs text-red-500">OVERDUE</span>' : ''}
                    </div>
                    <div class="bg-gray-50 p-3 rounded-lg">
                        <p class="text-xs text-gray-500 uppercase">Duration</p>
                        <p class="font-medium text-gray-800">${request.duration_hours ? request.duration_hours + ' hours' : 'Not completed'}</p>
                    </div>
                </div>

                <div>
                    <p class="text-sm font-medium text-gray-700 mb-1">${i18n.t('equipment.fields.description')}</p>
                    <p class="text-gray-600 bg-gray-50 p-3 rounded-lg">${request.description || 'No description'}</p>
                </div>

                <div>
                    <p class="text-sm font-medium text-gray-700 mb-1">${i18n.t('messages.notes') || 'Notes'}</p>
                    <p class="text-gray-600 bg-yellow-50 p-3 rounded-lg">${request.notes || 'No notes'}</p>
                </div>

                <div class="flex flex-wrap gap-2 pt-4 border-t">
                    ${request.state === 'New' ? `
                        <button onclick="updateRequestStateAction(${request.id}, 'In Progress')" class="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2">
                            <i class="fas fa-play"></i> ${i18n.t('common.startWork')}
                        </button>
                    ` : ''}
                    
                    ${request.state === 'In Progress' ? `
                        <button onclick="openMarkRepairedModal(${request.id})" class="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 flex items-center gap-2">
                            <i class="fas fa-check"></i> ${i18n.t('common.markRepaired')}
                        </button>
                    ` : ''}
                    
                    ${['New', 'In Progress'].includes(request.state) ? `
                        <button onclick="openScrapConfirmation(${request.id})" class="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 flex items-center gap-2">
                            <i class="fas fa-trash"></i> ${i18n.t('common.markScrap')}
                        </button>
                    ` : ''}
                    
                    ${eq ? `<button onclick="navigateTo('equipment-detail', {id: ${eq.id}}); closeModal();" class="px-4 py-2 border text-gray-700 rounded-lg hover:bg-gray-50 flex items-center gap-2"><i class="fas fa-server"></i> ${i18n.t('common.view')}</button>` : ''}
                </div>

                <div class="pt-4 border-t">
                    <h4 class="text-sm font-semibold text-gray-700 mb-2">Activity Log</h4>
                    <div class="space-y-2" id="activityLog">
                        ${logs.length > 0 ? logs.map(log => `
                            <div class="flex items-start gap-2 text-sm">
                                <div class="w-2 h-2 rounded-full bg-blue-500 mt-1.5"></div>
                                <div>
                                    <span class="font-medium text-gray-700">${log.action}</span>
                                    <span class="text-gray-500"> - ${formatDateTime(log.timestamp)}</span>
                                    ${log.note ? `<p class="text-gray-600">${log.note}</p>` : ''}
                                </div>
                            </div>
                        `).join('') : '<p class="text-sm text-gray-500">No activity recorded</p>'}
                    </div>
                </div>
            </div>
        </div>
    `;
    document.getElementById('modalContainer').classList.remove('hidden');
}

function openMarkRepairedModal(requestId) {
    const modalContent = document.getElementById('modalContent');
    modalContent.innerHTML = `
        <div class="bg-white rounded-xl shadow-xl w-full max-w-md mt-4 md:mt-10 fade-in">
            <div class="p-4 border-b">
                <h3 class="text-lg font-semibold text-gray-800">${i18n.t('modal.markRepaired')}</h3>
            </div>
            <form onsubmit="markRepaired(event, ${requestId})" class="p-4">
                <p class="text-sm text-gray-600 mb-4">Please enter the duration spent on this repair:</p>
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">Duration (hours) *</label>
                    <input type="number" name="duration_hours" step="0.5" min="0" required class="w-full px-3 py-2 border rounded-lg" placeholder="e.g., 1.5">
                </div>
                <div class="flex justify-end gap-3 mt-4">
                    <button type="button" onclick="openRequestDetail(${requestId})" class="px-4 py-2 border rounded-lg text-gray-700 hover:bg-gray-50">${i18n.t('modal.cancel')}</button>
                    <button type="submit" class="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600">${i18n.t('common.markRepaired')}</button>
                </div>
            </form>
        </div>
    `;
}

function updateRequestStateAction(requestId, newState, note = '') {
    const requests = db.get('requests') || [];
    const request = requests.find(r => r.id === requestId);
    if (!request) return;

    const oldState = request.state;
    request.state = newState;
    request.updated_at = new Date().toISOString();

    if (newState === 'In Progress' && !request.started_at) {
        request.started_at = new Date().toISOString();
    }
    
    if (newState === 'Repaired') {
        request.is_overdue = false;
    }

    db.set('requests', requests);
    
    // Log activity
    const activityLogs = db.get('activityLogs') || [];
    activityLogs.push({
        id: generateId('activityLogs'),
        request_id: requestId,
        action: newState,
        user_id: auth.getCurrentUser()?.id || 1,
        timestamp: new Date().toISOString(),
        note: note || `State changed from ${oldState} to ${newState}`
    });
    db.set('activityLogs', activityLogs);

    showToast(`Request updated to ${newState}`);
    
    // Refresh view
    if (document.getElementById('kanbanBoard')) {
        renderKanban(getCurrentFilters());
    } else {
        openRequestDetail(requestId);
    }
}

function markRepaired(event, requestId) {
    event.preventDefault();
    const form = event.target;
    const duration = parseFloat(form.querySelector('[name="duration_hours"]').value);

    const requests = db.get('requests') || [];
    const request = requests.find(r => r.id === requestId);
    if (!request) return;

    request.state = 'Pending Confirmation';
    request.completed_at = new Date().toISOString();
    request.duration_hours = duration;
    request.is_overdue = false;
    request.updated_at = new Date().toISOString();

    db.set('requests', requests);
    
    const activityLogs = db.get('activityLogs') || [];
    activityLogs.push({
        id: generateId('activityLogs'),
        request_id: requestId,
        action: 'finished_work',
        user_id: auth.getCurrentUser()?.id || 1,
        timestamp: new Date().toISOString(),
        note: `Work finished. Duration: ${duration} hours. Waiting for user confirmation.`
    });
    db.set('activityLogs', activityLogs);

    showToast('Work finished! Waiting for user confirmation.', 'success');
    closeModal();
    
    if (document.getElementById('kanbanBoard')) {
        renderKanban(getCurrentFilters());
    } else {
        navigateTo('requests');
    }
}

function openScrapConfirmation(requestId) {
    const requests = db.get('requests') || [];
    const equipment = db.get('equipment') || [];
    const request = requests.find(r => r.id === requestId);
    const eq = equipment.find(e => e.id === request.equipment_id);

    const modalContent = document.getElementById('modalContent');
    modalContent.innerHTML = `
        <div class="bg-white rounded-xl shadow-xl w-full max-w-md mt-4 md:mt-10 fade-in">
            <div class="p-4 border-b bg-red-500 rounded-t-xl">
                <h3 class="text-lg font-semibold text-white">${i18n.t('modal.confirmScrap')}</h3>
            </div>
            <div class="p-4">
                <p class="text-gray-600 mb-4">This action will:</p>
                <ul class="text-sm text-gray-600 space-y-2 mb-4">
                    <li class="flex items-center gap-2"><i class="fas fa-check text-green-500"></i> ${i18n.t('modal.markRepaired')} "${eq ? eq.name : 'Unknown'}"</li>
                    <li class="flex items-center gap-2"><i class="fas fa-check text-green-500"></i> ${i18n.t('messages.scrapWarning')}</li>
                </ul>
                <p class="text-red-500 font-medium text-sm mb-4">${i18n.t('messages.confirmScrapAction')}</p>
                <div class="flex justify-end gap-3">
                    <button onclick="openRequestDetail(${requestId})" class="px-4 py-2 border rounded-lg text-gray-700 hover:bg-gray-50">${i18n.t('modal.cancel')}</button>
                    <button onclick="confirmScrap(${requestId})" class="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600">${i18n.t('common.confirm')}</button>
                </div>
            </div>
        </div>
    `;
}

function confirmScrap(requestId) {
    const requests = db.get('requests') || [];
    const equipment = db.get('equipment') || [];
    const activityLogs = db.get('activityLogs') || [];

    const request = requests.find(r => r.id === requestId);
    if (!request) return;

    const eq = equipment.find(e => e.id === request.equipment_id);

    request.state = 'Scrap';
    request.updated_at = new Date().toISOString();
    request.is_overdue = false;

    if (eq) {
        eq.is_scrapped = true;
        eq.status = 'Scrapped';
        eq.updated_at = new Date().toISOString();
    }

    db.set('requests', requests);
    db.set('equipment', equipment);

    activityLogs.push({
        id: generateId('activityLogs'),
        request_id: requestId,
        action: 'scrapped',
        user_id: 1,
        timestamp: new Date().toISOString(),
        note: `Equipment scrapped due to maintenance request ${request.request_number}`
    });
    db.set('activityLogs', activityLogs);

    showToast('messages.created', 'success');
    closeModal();
    navigateTo('kanban');
}

function updateRequestStateWithDuration(requestId, newState) {
    const requests = db.get('requests') || [];
    const request = requests.find(r => r.id === requestId);
    if (!request) return;

    request.state = newState;
    request.started_at = new Date().toISOString();
    request.updated_at = new Date().toISOString();

    db.set('requests', requests);
    showToast('messages.created', 'success');
    openRequestDetail(requestId);
}

// ==================== EQUIPMENT ====================
function renderEquipmentList() {
    updatePageTitle(i18n.t('equipment.title'), 'Equipment / All Equipment');

    const equipment = db.get('equipment') || [];
    const teams = db.get('teams') || [];
    const requests = db.get('requests') || [];

    const departments = [...new Set(equipment.map(e => e.department))];
    const categories = [...new Set(equipment.map(e => e.category))];

    const mainContent = document.getElementById('mainContent');
    mainContent.innerHTML = `
        <div class="fade-in space-y-4">
            <div class="flex flex-wrap gap-3 items-center justify-between">
                <div class="flex flex-wrap gap-3">
                    <select id="eqFilterDept" onchange="filterEquipment()" class="px-3 py-2 border rounded-lg text-sm">
                        <option value="">${i18n.t('equipment.allDepartments')}</option>
                        ${departments.map(d => `<option value="${d}">${d}</option>`).join('')}
                    </select>
                    <select id="eqFilterCat" onchange="filterEquipment()" class="px-3 py-2 border rounded-lg text-sm">
                        <option value="">${i18n.t('equipment.allCategories')}</option>
                        ${categories.map(c => `<option value="${c}">${c}</option>`).join('')}
                    </select>
                    <select id="eqFilterStatus" onchange="filterEquipment()" class="px-3 py-2 border rounded-lg text-sm">
                        <option value="">${i18n.t('equipment.allStatus')}</option>
                        <option value="Active">${i18n.t('equipment.status.active')}</option>
                        <option value="Under Maintenance">${i18n.t('equipment.status.underMaintenance')}</option>
                        <option value="Scrapped">${i18n.t('equipment.status.scrapped')}</option>
                    </select>
                </div>
                <button onclick="navigateTo('equipment-form')" class="px-4 py-2 bg-blue-600 text-white rounded-lg flex items-center gap-2 hover:bg-blue-700">
                    <i class="fas fa-plus"></i> ${i18n.t('equipment.addEquipment')}
                </button>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" id="equipmentGrid">
                ${equipment.map(eq => renderEquipmentCard(eq, teams, requests)).join('')}
            </div>
        </div>
    `;
}

function renderEquipmentCard(eq, teams, requests) {
    const team = teams.find(t => t.id === eq.maintenance_team_id);
    const openRequests = requests.filter(r => r.equipment_id === eq.id && !['Repaired', 'Scrap'].includes(r.state));
    const statusClass = eq.status === 'Active' ? 'bg-green-100 text-green-700' : eq.status === 'Under Maintenance' ? 'bg-orange-100 text-orange-700' : 'bg-red-100 text-red-700';
    const scrappedClass = eq.is_scrapped ? 'opacity-60' : '';

    return `
        <div class="bg-white rounded-xl shadow-sm p-4 hover:shadow-md transition ${scrappedClass}">
            <div class="flex items-start justify-between mb-3">
                <div class="flex items-center gap-3">
                    <div class="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                        <i class="fas fa-server text-blue-500"></i>
                    </div>
                    <div>
                        <h4 class="font-semibold text-gray-800">${eq.name}</h4>
                        <p class="text-xs text-gray-500 font-mono">${eq.serial_number}</p>
                    </div>
                </div>
                <span class="text-xs px-2 py-1 rounded ${statusClass}">${i18n.t(`equipment.status.${eq.status.replace(' ', '').toLowerCase()}`) || eq.status}</span>
            </div>
            <div class="space-y-2 text-sm">
                <div class="flex items-center gap-2 text-gray-600">
                    <i class="fas fa-tag w-4"></i>
                    <span>${eq.category}</span>
                </div>
                <div class="flex items-center gap-2 text-gray-600">
                    <i class="fas fa-building w-4"></i>
                    <span>${eq.department}</span>
                </div>
                <div class="flex items-center gap-2 text-gray-600">
                    <i class="fas fa-map-marker-alt w-4"></i>
                    <span>${eq.location}</span>
                </div>
                <div class="flex items-center gap-2 text-gray-600">
                    <i class="fas fa-users w-4"></i>
                    <span>${team ? team.name : 'Unassigned'}</span>
                </div>
            </div>
            ${openRequests.length > 0 ? `
                <div class="mt-3 pt-3 border-t">
                    <span class="text-xs text-orange-600 font-medium"><i class="fas fa-exclamation-circle"></i> ${openRequests.length} open maintenance request${openRequests.length > 1 ? 's' : ''}</span>
                </div>
            ` : ''}
            <div class="flex gap-2 mt-3 pt-3 border-t">
                <button onclick="navigateTo('equipment-detail', {id: ${eq.id}})" class="flex-1 px-3 py-1.5 text-sm bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100">
                    <i class="fas fa-eye"></i> ${i18n.t('common.view')}
                </button>
                <button onclick="navigateTo('equipment-form', {id: ${eq.id}})" class="flex-1 px-3 py-1.5 text-sm border border-gray-300 text-gray-600 rounded-lg hover:bg-gray-50">
                    <i class="fas fa-edit"></i> ${i18n.t('common.edit')}
                </button>
            </div>
        </div>
    `;
}

function filterEquipment() {
    const dept = document.getElementById('eqFilterDept').value;
    const cat = document.getElementById('eqFilterCat').value;
    const status = document.getElementById('eqFilterStatus').value;

    let equipment = db.get('equipment') || [];
    
    if (dept) equipment = equipment.filter(e => e.department === dept);
    if (cat) equipment = equipment.filter(e => e.category === cat);
    if (status) equipment = equipment.filter(e => e.status === status);

    const teams = db.get('teams') || [];
    const requests = db.get('requests') || [];

    const grid = document.getElementById('equipmentGrid');
    grid.innerHTML = equipment.map(eq => renderEquipmentCard(eq, teams, requests)).join('');
}

function renderEquipmentDetail(id) {
    const equipment = db.get('equipment') || [];
    const teams = db.get('teams') || [];
    const requests = db.get('requests') || [];
    const teamMembers = db.get('teamMembers') || [];

    const eq = equipment.find(e => e.id === id);
    if (!eq) {
        showToast('Equipment not found', 'error');
        navigateTo('equipment');
        return;
    }

    const team = teams.find(t => t.id === eq.maintenance_team_id);
    const technician = teamMembers.find(m => m.id === eq.default_technician_id);
    const equipmentRequests = requests.filter(r => r.equipment_id === id);
    const openRequests = equipmentRequests.filter(r => !['Repaired', 'Scrap'].includes(r.state));

    updatePageTitle(eq.name, `Equipment / ${eq.name}`);

    const mainContent = document.getElementById('mainContent');
    mainContent.innerHTML = `
        <div class="fade-in space-y-6">
            <div class="bg-white rounded-xl shadow-sm p-4 flex flex-wrap items-center justify-between gap-4">
                <div class="flex items-center gap-4">
                    <div class="w-14 h-14 rounded-xl bg-blue-100 flex items-center justify-center">
                        <i class="fas fa-server text-blue-500 text-2xl"></i>
                    </div>
                    <div>
                        <h2 class="text-xl font-bold text-gray-800">${eq.name}</h2>
                        <p class="text-sm text-gray-500 font-mono">${eq.serial_number}</p>
                    </div>
                </div>
                <div class="flex items-center gap-3">
                    <span class="text-xs px-3 py-1.5 rounded-full ${eq.status === 'Active' ? 'bg-green-100 text-green-700' : eq.status === 'Under Maintenance' ? 'bg-orange-100 text-orange-700' : 'bg-red-100 text-red-700'}">${i18n.t(`equipment.status.${eq.status.replace(' ', '').toLowerCase()}`) || eq.status}</span>
                    ${eq.is_scrapped ? '<span class="text-xs px-3 py-1.5 rounded-full bg-red-100 text-red-700 font-medium">' + i18n.t('equipment.scrapped') + '</span>' : ''}
                    <button onclick="navigateTo('equipment-form', {id: ${id}})" class="px-3 py-2 border rounded-lg text-gray-600 hover:bg-gray-50">
                        <i class="fas fa-edit"></i>
                    </button>
                </div>
            </div>

            <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div class="lg:col-span-2 space-y-4">
                    <div class="bg-white rounded-xl shadow-sm p-5">
                        <h3 class="text-lg font-semibold text-gray-800 mb-4">${i18n.t('equipment.details')}</h3>
                        <div class="grid grid-cols-2 gap-4">
                            <div>
                                <p class="text-xs text-gray-500 uppercase">${i18n.t('equipment.fields.category')}</p>
                                <p class="font-medium text-gray-800">${eq.category}</p>
                            </div>
                            <div>
                                <p class="text-xs text-gray-500 uppercase">${i18n.t('equipment.fields.department')}</p>
                                <p class="font-medium text-gray-800">${eq.department}</p>
                            </div>
                            <div>
                                <p class="text-xs text-gray-500 uppercase">${i18n.t('equipment.fields.location')}</p>
                                <p class="font-medium text-gray-800">${eq.location}</p>
                            </div>
                            <div>
                                <p class="text-xs text-gray-500 uppercase">${i18n.t('equipment.fields.assignedEmployee')}</p>
                                <p class="font-medium text-gray-800">${eq.assigned_employee || 'Not assigned'}</p>
                            </div>
                        </div>
                    </div>

                    <div class="bg-white rounded-xl shadow-sm p-5">
                        <h3 class="text-lg font-semibold text-gray-800 mb-4">${i18n.t('equipment.purchaseInfo')}</h3>
                        <div class="grid grid-cols-2 gap-4">
                            <div>
                                <p class="text-xs text-gray-500 uppercase">${i18n.t('equipment.fields.purchaseDate')}</p>
                                <p class="font-medium text-gray-800">${formatDate(eq.purchase_date)}</p>
                            </div>
                            <div>
                                <p class="text-xs text-gray-500 uppercase">${i18n.t('equipment.fields.warrantyEndDate')}</p>
                                <p class="font-medium ${new Date(eq.warranty_end_date) < new Date() ? 'text-red-500' : 'text-gray-800'}">${formatDate(eq.warranty_end_date)}</p>
                            </div>
                        </div>
                    </div>

                    <div class="bg-white rounded-xl shadow-sm p-5">
                        <h3 class="text-lg font-semibold text-gray-800 mb-4">${i18n.t('equipment.maintenanceInfo')}</h3>
                        <div class="grid grid-cols-2 gap-4">
                            <div>
                                <p class="text-xs text-gray-500 uppercase">${i18n.t('equipment.fields.maintenanceTeam')}</p>
                                <p class="font-medium text-gray-800">${team ? team.name : 'Not assigned'}</p>
                            </div>
                            <div>
                                <p class="text-xs text-gray-500 uppercase">${i18n.t('equipment.fields.defaultTechnician')}</p>
                                <p class="font-medium text-gray-800">${technician ? technician.name : 'Not assigned'}</p>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="space-y-4">
                    <button onclick="filterRequestsByEquipment(${id})" class="w-full bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl p-4 flex items-center justify-between hover:from-blue-700 hover:to-blue-800 transition shadow-lg">
                        <div class="flex items-center gap-3">
                            <div class="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                                <i class="fas fa-clipboard-list text-xl"></i>
                            </div>
                            <div class="text-left">
                                <p class="font-semibold">${i18n.t('equipment.maintenanceRequests')}</p>
                                <p class="text-sm text-blue-200">${openRequests.length} open requests</p>
                            </div>
                        </div>
                        <i class="fas fa-arrow-right"></i>
                    </button>

                    <div class="bg-white rounded-xl shadow-sm p-5">
                        <h3 class="text-lg font-semibold text-gray-800 mb-4">${i18n.t('equipment.recentRequests')}</h3>
                        <div class="space-y-3">
                            ${equipmentRequests.slice(-5).reverse().map(r => `
                                <div class="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
                                    <div class="flex-1 min-w-0">
                                        <p class="text-xs font-mono text-gray-500">${r.request_number}</p>
                                        <p class="text-sm font-medium text-gray-800 truncate">${r.subject}</p>
                                    </div>
                                    <span class="text-xs px-2 py-0.5 rounded ml-2 badge-${r.state.replace(' ', '').toLowerCase()}">${i18n.t(`requests.state.${r.state.replace(' ', '').toLowerCase()}`) || r.state}</span>
                                </div>
                            `).join('')}
                            ${equipmentRequests.length === 0 ? `<p class="text-sm text-gray-500 text-center py-4">${i18n.t('messages.noData')}</p>` : ''}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
}

function filterRequestsByEquipment(equipmentId) {
    navigateTo('requests');
    setTimeout(() => {
        const requests = db.get('requests') || [];
        const equipment = db.get('equipment') || [];
        const teams = db.get('teams') || [];
        const teamMembers = db.get('teamMembers') || [];

        const filteredRequests = requests.filter(r => r.equipment_id === equipmentId);
        document.getElementById('requestTableBody').innerHTML = renderRequestTableRows(filteredRequests, equipment, teams, teamMembers);
        showToast(`Showing ${filteredRequests.length} requests for this equipment`);
    }, 100);
}

function renderEquipmentForm(id = null) {
    const equipment = db.get('equipment') || [];
    const teams = db.get('teams') || [];
    const departments = ['Production', 'HR', 'IT', 'Sales', 'Finance', 'Warehouse', 'Building', 'Office'];
    const categories = ['Machine', 'Vehicle', 'Computer', 'Printer', 'HVAC', 'Other'];

    const eq = id ? equipment.find(e => e.id === id) : null;

    updatePageTitle(eq ? i18n.t('modal.editEquipment') : i18n.t('modal.addEquipment'), `Equipment / ${eq ? 'Edit' : 'New'}`);

    const mainContent = document.getElementById('mainContent');
    mainContent.innerHTML = `
        <div class="fade-in max-w-3xl">
            <form onsubmit="saveEquipment(event, ${id || 'null'})" class="bg-white rounded-xl shadow-sm p-6 space-y-6">
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div class="md:col-span-2">
                        <label class="block text-sm font-medium text-gray-700 mb-1">${i18n.t('equipment.fields.name')} *</label>
                        <input type="text" name="name" required value="${eq?.name || ''}" class="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
                    </div>
                    <div class="md:col-span-2">
                        <label class="block text-sm font-medium text-gray-700 mb-1">${i18n.t('equipment.fields.serialNumber')} *</label>
                        <input type="text" name="serial_number" required value="${eq?.serial_number || ''}" class="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-1">${i18n.t('equipment.fields.category')} *</label>
                        <select name="category" required class="w-full px-3 py-2 border rounded-lg">
                            <option value="">Select</option>
                            ${categories.map(c => `<option value="${c}" ${eq?.category === c ? 'selected' : ''}>${c}</option>`).join('')}
                        </select>
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-1">${i18n.t('equipment.fields.department')} *</label>
                        <select name="department" required class="w-full px-3 py-2 border rounded-lg">
                            <option value="">Select</option>
                            ${departments.map(d => `<option value="${d}" ${eq?.department === d ? 'selected' : ''}>${d}</option>`).join('')}
                        </select>
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-1">${i18n.t('equipment.fields.location')} *</label>
                        <input type="text" name="location" required value="${eq?.location || ''}" class="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-1">${i18n.t('equipment.fields.assignedEmployee')}</label>
                        <input type="text" name="assigned_employee" value="${eq?.assigned_employee || ''}" class="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-1">${i18n.t('equipment.fields.purchaseDate')}</label>
                        <input type="date" name="purchase_date" value="${eq?.purchase_date || ''}" class="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-1">${i18n.t('equipment.fields.warrantyEndDate')}</label>
                        <input type="date" name="warranty_end_date" value="${eq?.warranty_end_date || ''}" class="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-1">${i18n.t('equipment.fields.maintenanceTeam')}</label>
                        <select name="maintenance_team_id" class="w-full px-3 py-2 border rounded-lg">
                            <option value="">Select</option>
                            ${teams.map(t => `<option value="${t.id}" ${eq?.maintenance_team_id === t.id ? 'selected' : ''}>${t.name}</option>`).join('')}
                        </select>
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-1">${i18n.t('equipment.fields.status')}</label>
                        <select name="status" class="w-full px-3 py-2 border rounded-lg">
                            <option value="Active" ${eq?.status === 'Active' ? 'selected' : ''}>${i18n.t('equipment.status.active')}</option>
                            <option value="Under Maintenance" ${eq?.status === 'Under Maintenance' ? 'selected' : ''}>${i18n.t('equipment.status.underMaintenance')}</option>
                            <option value="Scrapped" ${eq?.status === 'Scrapped' ? 'selected' : ''}>${i18n.t('equipment.status.scrapped')}</option>
                        </select>
                    </div>
                </div>
                <div class="flex justify-end gap-3 pt-4 border-t">
                    <button type="button" onclick="navigateTo('equipment')" class="px-4 py-2 border rounded-lg text-gray-700 hover:bg-gray-50">${i18n.t('modal.cancel')}</button>
                    <button type="submit" class="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">${eq ? i18n.t('modal.update') : i18n.t('modal.create')}</button>
                </div>
            </form>
        </div>
    `;
}

function saveEquipment(event, id) {
    event.preventDefault();
    const form = event.target;
    const formData = new FormData(form);

    let equipment = db.get('equipment') || [];

    if (id) {
        const index = equipment.findIndex(e => e.id === id);
        if (index !== -1) {
            equipment[index] = {
                ...equipment[index],
                name: formData.get('name'),
                serial_number: formData.get('serial_number'),
                category: formData.get('category'),
                department: formData.get('department'),
                location: formData.get('location'),
                assigned_employee: formData.get('assigned_employee'),
                purchase_date: formData.get('purchase_date'),
                warranty_end_date: formData.get('warranty_end_date'),
                maintenance_team_id: parseInt(formData.get('maintenance_team_id')) || null,
                status: formData.get('status'),
                updated_at: new Date().toISOString()
            };
        }
        showToast('messages.updated', 'success');
    } else {
        equipment.push({
            id: generateId('equipment'),
            name: formData.get('name'),
            serial_number: formData.get('serial_number'),
            category: formData.get('category'),
            department: formData.get('department'),
            location: formData.get('location'),
            assigned_employee: formData.get('assigned_employee'),
            purchase_date: formData.get('purchase_date'),
            warranty_end_date: formData.get('warranty_end_date'),
            maintenance_team_id: parseInt(formData.get('maintenance_team_id')) || null,
            is_scrapped: false,
            status: formData.get('status') || 'Active',
            created_at: new Date().toISOString()
        });
        showToast('messages.created', 'success');
    }

    db.set('equipment', equipment);
    navigateTo('equipment');
}

// ==================== TEAMS ====================
function renderTeamsList() {
    updatePageTitle(i18n.t('teams.title'), 'Teams / All Teams');

    const teams = db.get('teams') || [];
    const teamMembers = db.get('teamMembers') || [];
    const equipment = db.get('equipment') || [];
    const requests = db.get('requests') || [];

    const mainContent = document.getElementById('mainContent');
    mainContent.innerHTML = `
        <div class="fade-in space-y-4">
            <div class="flex justify-end">
                <button onclick="navigateTo('team-form')" class="px-4 py-2 bg-blue-600 text-white rounded-lg flex items-center gap-2 hover:bg-blue-700">
                    <i class="fas fa-plus"></i> ${i18n.t('teams.addTeam')}
                </button>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                ${teams.map(team => {
                    const members = teamMembers.filter(m => m.team_id === team.id);
                    const assignedEquipment = equipment.filter(e => e.maintenance_team_id === team.id);
                    const activeRequests = requests.filter(r => r.maintenance_team_id === team.id && !['Repaired', 'Scrap'].includes(r.state));

                    return `
                        <div class="bg-white rounded-xl shadow-sm p-5 hover:shadow-md transition">
                            <div class="flex items-start justify-between mb-3">
                                <div class="w-12 h-12 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center">
                                    <i class="fas fa-users text-white text-xl"></i>
                                </div>
                                <div class="flex gap-1">
                                    <button onclick="navigateTo('team-detail', {id: ${team.id}})" class="p-2 text-blue-500 hover:bg-blue-50 rounded-lg">
                                        <i class="fas fa-eye"></i>
                                    </button>
                                    <button onclick="navigateTo('team-form', {id: ${team.id}})" class="p-2 text-gray-500 hover:bg-gray-100 rounded-lg">
                                        <i class="fas fa-edit"></i>
                                    </button>
                                </div>
                            </div>
                            <h3 class="text-lg font-semibold text-gray-800">${team.name}</h3>
                            <p class="text-sm text-gray-500 mb-3">${team.specialization}</p>
                            <div class="grid grid-cols-3 gap-2 text-center">
                                <div class="bg-gray-50 rounded-lg p-2">
                                    <p class="text-lg font-bold text-gray-800">${members.length}</p>
                                    <p class="text-xs text-gray-500">${i18n.t('teams.members')}</p>
                                </div>
                                <div class="bg-gray-50 rounded-lg p-2">
                                    <p class="text-lg font-bold text-gray-800">${assignedEquipment.length}</p>
                                    <p class="text-xs text-gray-500">${i18n.t('teams.equipment')}</p>
                                </div>
                                <div class="bg-gray-50 rounded-lg p-2">
                                    <p class="text-lg font-bold text-gray-800">${activeRequests.length}</p>
                                    <p class="text-xs text-gray-500">${i18n.t('teams.requests')}</p>
                                </div>
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
        </div>
    `;
}

function renderTeamDetail(id) {
    const teams = db.get('teams') || [];
    const teamMembers = db.get('teamMembers') || [];
    const equipment = db.get('equipment') || [];
    const requests = db.get('requests') || [];

    const team = teams.find(t => t.id === id);
    if (!team) {
        showToast('Team not found', 'error');
        navigateTo('teams');
        return;
    }

    const members = teamMembers.filter(m => m.team_id === id);
    const assignedEquipment = equipment.filter(e => e.maintenance_team_id === id);
    const activeRequests = requests.filter(r => r.maintenance_team_id === id && !['Repaired', 'Scrap'].includes(r.state));

    updatePageTitle(team.name, `Teams / ${team.name}`);

    const mainContent = document.getElementById('mainContent');
    mainContent.innerHTML = `
        <div class="fade-in space-y-6">
            <div class="bg-white rounded-xl shadow-sm p-5 flex flex-wrap items-center justify-between gap-4">
                <div class="flex items-center gap-4">
                    <div class="w-14 h-14 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center">
                        <i class="fas fa-users text-white text-2xl"></i>
                    </div>
                    <div>
                        <h2 class="text-xl font-bold text-gray-800">${team.name}</h2>
                        <p class="text-sm text-gray-500">${team.specialization}</p>
                    </div>
                </div>
                <div class="flex gap-2">
                    <button onclick="openAddTeamMemberModal(${id})" class="px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center gap-2">
                        <i class="fas fa-user-plus"></i> Add Member
                    </button>
                    <button onclick="navigateTo('team-form', {id: ${id}})" class="px-3 py-2 border rounded-lg text-gray-600 hover:bg-gray-50">
                        <i class="fas fa-edit"></i> Edit
                    </button>
                </div>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div class="bg-white rounded-xl shadow-sm p-5">
                    <p class="text-sm text-gray-500">${i18n.t('teams.teamMembers')}</p>
                    <p class="text-3xl font-bold text-gray-800">${members.length}</p>
                </div>
                <div class="bg-white rounded-xl shadow-sm p-5">
                    <p class="text-sm text-gray-500">${i18n.t('teams.assignedEquipment')}</p>
                    <p class="text-3xl font-bold text-gray-800">${assignedEquipment.length}</p>
                </div>
                <div class="bg-white rounded-xl shadow-sm p-5">
                    <p class="text-sm text-gray-500">${i18n.t('teams.activeRequests')}</p>
                    <p class="text-3xl font-bold text-gray-800">${activeRequests.length}</p>
                </div>
            </div>

            <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div class="bg-white rounded-xl shadow-sm p-5">
                    <h3 class="text-lg font-semibold text-gray-800 mb-4">${i18n.t('teams.teamMembers')}</h3>
                    <div class="space-y-3" id="teamMembersList">
                        ${members.length > 0 ? members.map(m => `
                            <div class="flex items-center gap-3 p-3 bg-gray-50 rounded-lg group">
                                <div class="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center text-white font-bold">
                                    ${m.name.charAt(0)}
                                </div>
                                <div class="flex-1">
                                    <p class="font-medium text-gray-800">${m.name}</p>
                                    <p class="text-sm text-gray-500">${m.role} - Joined: ${formatDate(m.joined_date)}</p>
                                </div>
                                <button onclick="removeTeamMember(${m.id}, ${id})" class="opacity-0 group-hover:opacity-100 p-2 text-red-500 hover:bg-red-50 rounded-lg transition" title="Remove Member">
                                    <i class="fas fa-trash"></i>
                                </button>
                            </div>
                        `).join('') : `<p class="text-gray-500 text-center py-4">${i18n.t('messages.noData')}. Click "Add Member" to add team members.</p>`}
                    </div>
                </div>

                <div class="bg-white rounded-xl shadow-sm p-5">
                    <h3 class="text-lg font-semibold text-gray-800 mb-4">${i18n.t('teams.assignedEquipment')}</h3>
                    <div class="space-y-3">
                        ${assignedEquipment.length > 0 ? assignedEquipment.map(eq => `
                            <div class="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                                <div class="flex items-center gap-3">
                                    <i class="fas fa-server text-gray-400"></i>
                                    <div>
                                        <p class="font-medium text-gray-800">${eq.name}</p>
                                        <p class="text-sm text-gray-500">${eq.location}</p>
                                    </div>
                                </div>
                                <span class="text-xs px-2 py-1 rounded ${eq.status === 'Active' ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}">${i18n.t(`equipment.status.${eq.status.replace(' ', '').toLowerCase()}`) || eq.status}</span>
                            </div>
                        `).join('') : `<p class="text-gray-500 text-center py-4">${i18n.t('messages.noData')}</p>`}
                    </div>
                </div>
            </div>
        </div>
    `;
}

// ==================== TEAM MEMBERS MANAGEMENT ====================
function openAddTeamMemberModal(teamId) {
    const teamMembers = db.get('teamMembers') || [];
    const users = db.get('users') || [];
    
    // Get existing member IDs for this team
    const existingMemberIds = teamMembers.filter(m => m.team_id === teamId).map(m => m.user_id);
    
    // Get users not already in this team
    const availableUsers = users.filter(u => !existingMemberIds.includes(u.id) && u.role !== 'user');

    const modalContent = document.getElementById('modalContent');
    modalContent.innerHTML = `
        <div class="bg-white rounded-xl shadow-xl w-full max-w-lg mt-4 md:mt-10 fade-in">
            <div class="flex items-center justify-between p-4 border-b">
                <h3 class="text-lg font-semibold text-gray-800">Add Team Member</h3>
                <button onclick="closeModal()" class="p-2 hover:bg-gray-100 rounded-lg">
                    <i class="fas fa-times text-gray-500"></i>
                </button>
            </div>
            <form onsubmit="saveTeamMember(event, ${teamId})" class="p-4 space-y-4">
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">Select User *</label>
                    <select name="user_id" required class="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
                        <option value="">Choose a user...</option>
                        ${availableUsers.map(u => `
                            <option value="${u.id}">${u.firstName || ''} ${u.lastName || ''} (${u.email}) - ${u.role}</option>
                        `).join('')}
                    </select>
                    ${availableUsers.length === 0 ? '<p class="text-sm text-orange-500 mt-1">All users are already members of this team.</p>' : ''}
                </div>
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">Role in Team *</label>
                    <select name="role" required class="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
                        <option value="Lead">Lead</option>
                        <option value="Senior Technician">Senior Technician</option>
                        <option value="Technician" selected>Technician</option>
                        <option value="Assistant">Assistant</option>
                        <option value="Intern">Intern</option>
                    </select>
                </div>
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">Joined Date *</label>
                    <input type="date" name="joined_date" required value="${new Date().toISOString().split('T')[0]}" class="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
                </div>
                <div class="flex justify-end gap-3 pt-4 border-t">
                    <button type="button" onclick="closeModal()" class="px-4 py-2 border rounded-lg text-gray-700 hover:bg-gray-50">Cancel</button>
                    <button type="submit" class="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">Add Member</button>
                </div>
            </form>
        </div>
    `;
    document.getElementById('modalContainer').classList.remove('hidden');
}

function saveTeamMember(event, teamId) {
    event.preventDefault();
    const form = event.target;
    const formData = new FormData(form);
    
    const users = db.get('users') || [];
    const userId = formData.get('user_id');
    const user = users.find(u => u.id === userId);
    
    if (!user) {
        showToast('User not found', 'error');
        return;
    }
    
    const teamMembers = db.get('teamMembers') || [];
    
    // Check if user is already a member
    const existingMember = teamMembers.find(m => m.team_id === teamId && m.user_id === userId);
    if (existingMember) {
        showToast('User is already a member of this team', 'warning');
        return;
    }
    
    const newMember = {
        id: generateId('teamMembers'),
        team_id: teamId,
        user_id: userId,
        name: `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email,
        role: formData.get('role'),
        joined_date: formData.get('joined_date'),
        created_at: new Date().toISOString()
    };
    
    teamMembers.push(newMember);
    db.set('teamMembers', teamMembers);
    
    showToast('Team member added successfully!', 'success');
    closeModal();
    renderTeamDetail(teamId);
}

function removeTeamMember(memberId, teamId) {
    if (!confirm('Are you sure you want to remove this member from the team?')) {
        return;
    }
    
    let teamMembers = db.get('teamMembers') || [];
    teamMembers = teamMembers.filter(m => m.id !== memberId);
    db.set('teamMembers', teamMembers);
    
    showToast('Team member removed successfully!', 'success');
    renderTeamDetail(teamId);
}

function renderTeamForm(id = null) {
    const teams = db.get('teams') || [];
    const teamMembers = db.get('teamMembers') || [];
    const team = id ? teams.find(t => t.id === id) : null;

    const members = id ? teamMembers.filter(m => m.team_id === id) : [];

    updatePageTitle(team ? i18n.t('modal.editTeam') : i18n.t('modal.addTeam'), `Teams / ${team ? 'Edit' : 'New'}`);

    const mainContent = document.getElementById('mainContent');
    mainContent.innerHTML = `
        <div class="fade-in max-w-4xl mx-auto">
            <div class="bg-white rounded-xl shadow-sm p-6 space-y-6">
                <h3 class="text-lg font-semibold text-gray-800 border-b pb-2">Team Information</h3>
                <form onsubmit="saveTeam(event, ${id || 'null'})" class="space-y-4">
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label class="block text-sm font-medium text-gray-700 mb-1">${i18n.t('teams.fields.name')} *</label>
                            <input type="text" name="name" required value="${team?.name || ''}" class="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
                        </div>
                        <div>
                            <label class="block text-sm font-medium text-gray-700 mb-1">${i18n.t('teams.fields.specialization')} *</label>
                            <input type="text" name="specialization" required value="${team?.specialization || ''}" class="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
                        </div>
                        <div class="md:col-span-2">
                            <label class="block text-sm font-medium text-gray-700 mb-1">${i18n.t('teams.fields.description')}</label>
                            <textarea name="description" rows="3" class="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500">${team?.description || ''}</textarea>
                        </div>
                    </div>
                    <div class="flex justify-end gap-3 pt-4 border-t">
                        <button type="button" onclick="navigateTo('teams')" class="px-4 py-2 border rounded-lg text-gray-700 hover:bg-gray-50">${i18n.t('modal.cancel')}</button>
                        <button type="submit" class="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">${team ? i18n.t('modal.update') : i18n.t('modal.create')}</button>
                    </div>
                </form>

                ${team ? `
                <div class="border-t pt-6 mt-6">
                    <div class="flex items-center justify-between mb-4">
                        <h3 class="text-lg font-semibold text-gray-800">Team Members (${members.length})</h3>
                        <button onclick="openAddTeamMemberModal(${team.id})" class="px-3 py-1.5 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700 flex items-center gap-1">
                            <i class="fas fa-plus"></i> Add Member
                        </button>
                    </div>
                    <div class="space-y-2">
                        ${members.length > 0 ? members.map(m => `
                            <div class="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                                <div class="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-white text-sm font-bold">
                                    ${m.name.charAt(0)}
                                </div>
                                <div class="flex-1">
                                    <p class="font-medium text-gray-800">${m.name}</p>
                                    <p class="text-xs text-gray-500">${m.role} - Joined: ${formatDate(m.joined_date)}</p>
                                </div>
                                <button onclick="removeTeamMember(${m.id}, ${team.id})" class="p-2 text-red-500 hover:bg-red-50 rounded-lg" title="Remove">
                                    <i class="fas fa-trash"></i>
                                </button>
                            </div>
                        `).join('') : '<p class="text-gray-500 text-center py-4 bg-gray-50 rounded-lg">No members yet. Click "Add Member" to add team members.</p>'}
                    </div>
                </div>
                ` : ''}
            </div>
        </div>
    `;
}

function saveTeam(event, id) {
    event.preventDefault();
    const form = event.target;
    const formData = new FormData(form);

    let teams = db.get('teams') || [];

    if (id) {
        const index = teams.findIndex(t => t.id === id);
        if (index !== -1) {
            teams[index] = {
                ...teams[index],
                name: formData.get('name'),
                description: formData.get('description'),
                specialization: formData.get('specialization'),
                updated_at: new Date().toISOString()
            };
        }
        showToast('messages.updated', 'success');
    } else {
        teams.push({
            id: generateId('teams'),
            name: formData.get('name'),
            description: formData.get('description'),
            specialization: formData.get('specialization'),
            created_at: new Date().toISOString()
        });
        showToast('messages.created', 'success');
    }

    db.set('teams', teams);
    navigateTo('teams');
}

// ==================== REPORTS ====================
function renderReports() {
    updatePageTitle(i18n.t('reports.title'), 'Analytics / Reports');

    const requests = db.get('requests') || [];
    const equipment = db.get('equipment') || [];
    const teams = db.get('teams') || [];

    const requestsPerTeam = teams.map(team => ({
        name: team.name,
        count: requests.filter(r => r.maintenance_team_id === team.id).length
    }));

    const requestsPerCategory = equipment.reduce((acc, eq) => {
        const category = eq.category;
        const count = requests.filter(r => r.equipment_category === category).length;
        acc[category] = (acc[category] || 0) + count;
        return acc;
    }, {});

    const totalRequests = requests.length;
    const completedRequests = requests.filter(r => r.state === 'Repaired').length;
    const scrapRequests = requests.filter(r => r.state === 'Scrap').length;
    const overdueCount = requests.filter(r => r.is_overdue).length;

    const mainContent = document.getElementById('mainContent');
    mainContent.innerHTML = `
        <div class="fade-in space-y-6">
            <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div class="bg-white rounded-xl shadow-sm p-5 border-l-4 border-blue-500">
                    <p class="text-sm text-gray-500">${i18n.t('reports.totalRequests')}</p>
                    <p class="text-2xl font-bold text-gray-800">${totalRequests}</p>
                </div>
                <div class="bg-white rounded-xl shadow-sm p-5 border-l-4 border-green-500">
                    <p class="text-sm text-gray-500">${i18n.t('reports.completed')}</p>
                    <p class="text-2xl font-bold text-gray-800">${completedRequests}</p>
                </div>
                <div class="bg-white rounded-xl shadow-sm p-5 border-l-4 border-red-500">
                    <p class="text-sm text-gray-500">${i18n.t('reports.scrapped')}</p>
                    <p class="text-2xl font-bold text-gray-800">${scrapRequests}</p>
                </div>
                <div class="bg-white rounded-xl shadow-sm p-5 border-l-4 border-orange-500">
                    <p class="text-sm text-gray-500">${i18n.t('reports.overdue')}</p>
                    <p class="text-2xl font-bold text-gray-800">${overdueCount}</p>
                </div>
            </div>

            <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div class="bg-white rounded-xl shadow-sm p-5">
                    <h3 class="text-lg font-semibold text-gray-800 mb-4">${i18n.t('reports.requestsByTeam')}</h3>
                    <div class="space-y-3">
                        ${requestsPerTeam.map(team => {
                            const percentage = totalRequests > 0 ? (team.count / totalRequests * 100).toFixed(1) : 0;
                            return `
                                <div>
                                    <div class="flex justify-between text-sm mb-1">
                                        <span class="text-gray-600">${team.name}</span>
                                        <span class="font-medium text-gray-800">${team.count}</span>
                                    </div>
                                    <div class="h-2 bg-gray-100 rounded-full overflow-hidden">
                                        <div class="h-full bg-blue-500 rounded-full" style="width: ${percentage}%"></div>
                                    </div>
                                </div>
                            `;
                        }).join('')}
                    </div>
                </div>

                <div class="bg-white rounded-xl shadow-sm p-5">
                    <h3 class="text-lg font-semibold text-gray-800 mb-4">${i18n.t('reports.requestsByCategory')}</h3>
                    <div class="grid grid-cols-2 gap-3">
                        ${Object.entries(requestsPerCategory).map(([category, count]) => {
                            const colors = ['bg-blue-500', 'bg-green-500', 'bg-orange-500', 'bg-purple-500', 'bg-pink-500', 'bg-teal-500'];
                            const color = colors[Object.keys(requestsPerCategory).indexOf(category) % colors.length];
                            return `
                                <div class="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                                    <div class="w-3 h-3 rounded-full ${color}"></div>
                                    <div class="flex-1">
                                        <p class="text-sm font-medium text-gray-800">${category}</p>
                                        <p class="text-xs text-gray-500">${count} requests</p>
                                    </div>
                                </div>
                            `;
                        }).join('')}
                    </div>
                </div>
            </div>

            <div class="bg-white rounded-xl shadow-sm p-5">
                <h3 class="text-lg font-semibold text-gray-800 mb-4">${i18n.t('reports.stateDistribution')}</h3>
                <div class="grid grid-cols-4 gap-4">
                    ${['New', 'In Progress', 'Repaired', 'Scrap'].map(state => {
                        const count = requests.filter(r => r.state === state).length;
                        const colors = {
                            'New': 'bg-gray-500',
                            'In Progress': 'bg-orange-500',
                            'Repaired': 'bg-green-500',
                            'Scrap': 'bg-red-500'
                        };
                        return `
                            <div class="text-center p-4 bg-gray-50 rounded-lg">
                                <div class="w-12 h-12 ${colors[state]} rounded-full mx-auto mb-2 flex items-center justify-center text-white font-bold text-lg">
                                    ${count}
                                </div>
                                <p class="text-sm text-gray-600">${i18n.t(`requests.state.${state.replace(' ', '').toLowerCase()}`) || state}</p>
                            </div>
                        `;
                    }).join('')}
                </div>
            </div>

            <div class="bg-white rounded-xl shadow-sm p-5">
                <h3 class="text-lg font-semibold text-gray-800 mb-4">${i18n.t('reports.equipmentStatus')}</h3>
                <div class="grid grid-cols-3 gap-4">
                    <div class="text-center p-4 bg-green-50 rounded-lg">
                        <p class="text-3xl font-bold text-green-600">${equipment.filter(e => e.status === 'Active').length}</p>
                        <p class="text-sm text-gray-600">${i18n.t('equipment.status.active')}</p>
                    </div>
                    <div class="text-center p-4 bg-orange-50 rounded-lg">
                        <p class="text-3xl font-bold text-orange-600">${equipment.filter(e => e.status === 'Under Maintenance').length}</p>
                        <p class="text-sm text-gray-600">${i18n.t('equipment.status.underMaintenance')}</p>
                    </div>
                    <div class="text-center p-4 bg-red-50 rounded-lg">
                        <p class="text-3xl font-bold text-red-600">${equipment.filter(e => e.status === 'Scrapped').length}</p>
                        <p class="text-sm text-gray-600">${i18n.t('equipment.status.scrapped')}</p>
                    </div>
                </div>
            </div>
        </div>
    `;
}

// ==================== MODAL UTILITIES ====================
function closeModal() {
    document.getElementById('modalContainer').classList.add('hidden');
    document.getElementById('modalContent').innerHTML = '';
}

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
});

// ==================== INITIALIZATION ====================
document.addEventListener('DOMContentLoaded', () => {
    db.init();
    
    // Check if user is logged in
    if (!auth.isLoggedIn()) {
        window.location.href = 'login.html';
        return;
    }
    
    // Update user info in sidebar
    updateUserMenu();
    
    // Initialize language
    i18n.init().then(() => {
        navigateTo('dashboard');
    });
});

// Update user menu and dynamic sidebar
function updateUserMenu() {
    // Attempt to get user from auth service, fallback to direct localStorage check
    let user = auth.getCurrentUser();
    if (!user) {
        const stored = localStorage.getItem('mms_user_data');
        if (stored) user = JSON.parse(stored);
    }

    if (user) {
        // Update user name
        const userNameEl = document.getElementById('userName');
        if (userNameEl) {
            const fullName = `${user.firstName || ''} ${user.lastName || ''}`.trim();
            const displayName = user.displayName || fullName || user.username || (user.email ? user.email.split('@')[0] : 'User');
            userNameEl.textContent = displayName;
        }
        
        // Update user role
        const userRoleEl = document.getElementById('userRole');
        if (userRoleEl) {
            userRoleEl.textContent = user.role || 'user';
        }
        
        // Update user avatar
        const userAvatarEl = document.getElementById('userAvatar');
        if (userAvatarEl) {
            const name = user.firstName || user.displayName || user.username || 'U';
            userAvatarEl.textContent = name.charAt(0).toUpperCase();
            
            // Set dynamic background color based on role
            userAvatarEl.className = `w-10 h-10 rounded-full flex items-center justify-center text-white font-bold user-avatar-${user.role || 'default'}`;
        }
    }
}

// Update user info in sidebar (called after login)
function updateSidebarUserInfo() {
    updateUserMenu();
}