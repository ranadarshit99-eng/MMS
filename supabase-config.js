// =====================================================
// SUPABASE CONFIGURATION FOR MMS
// =====================================================
// 
// TO CONNECT TO SUPABASE:
// 1. Create a project at https://supabase.com
// 2. Go to Settings → API → Copy Project URL
// 3. Copy the anon public key
// 4. Replace the values below
// =====================================================

// ⚠️ IMPORTANT: Replace these with your actual Supabase credentials
const SUPABASE_URL = 'https://your-project.supabase.co';
const SUPABASE_ANON_KEY = 'your-anon-public-key-here';

// Demo mode is enabled by default if Supabase is not configured
const DEMO_MODE = SUPABASE_URL.includes('your-project');

// Initialize Supabase client
let supabase = null;

if (!DEMO_MODE) {
    // Real Supabase client initialization
    try {
        supabase = {
            // Auth methods
            signUp: async (email, password, metadata = {}) => {
                const response = await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
                    method: 'POST',
                    headers: {
                        'apikey': SUPABASE_ANON_KEY,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        email,
                        password,
                        options: { data: metadata }
                    })
                });
                const data = await response.json();
                if (!response.ok) throw new Error(data.msg || data.message);
                return { user: data.user, error: null };
            },
            
            signIn: async (email, password) => {
                const response = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
                    method: 'POST',
                    headers: {
                        'apikey': SUPABASE_ANON_KEY,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ email, password })
                });
                const data = await response.json();
                if (!response.ok) throw new Error(data.msg || data.message);
                return { session: data, error: null };
            },
            
            signOut: async () => {
                await fetch(`${SUPABASE_URL}/auth/v1/logout`, {
                    method: 'POST',
                    headers: { 'apikey': SUPABASE_ANON_KEY }
                });
            },
            
            // Database methods
            select: async (table, options = {}) => {
                const params = new URLSearchParams();
                if (options.select) params.append('select', options.select);
                if (options.eq) params.append(options.eqColumn || 'id', `eq.${options.eq}`);
                
                const response = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${params}`, {
                    headers: { 'apikey': SUPABASE_ANON_KEY }
                });
                const data = await response.json();
                if (!response.ok) throw new Error(data.message);
                return { data, error: null };
            },
            
            insert: async (table, data) => {
                const response = await fetch(`${SUPABASE_URL}/rest/v1/${table}`, {
                    method: 'POST',
                    headers: {
                        'apikey': SUPABASE_ANON_KEY,
                        'Content-Type': 'application/json',
                        'Prefer': 'return=representation'
                    },
                    body: JSON.stringify(data)
                });
                const result = await response.json();
                if (!response.ok) throw new Error(result.message);
                return { data: result, error: null };
            },
            
            update: async (table, data, filters = {}) => {
                let endpoint = `${SUPABASE_URL}/rest/v1/${table}`;
                const conditions = [];
                if (filters.id) conditions.push(`id=eq.${filters.id}`);
                if (conditions.length > 0) endpoint += `?${conditions.join('&')}`;
                
                const response = await fetch(endpoint, {
                    method: 'PATCH',
                    headers: {
                        'apikey': SUPABASE_ANON_KEY,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(data)
                });
                const result = await response.json();
                if (!response.ok) throw new Error(result.message);
                return { data: result, error: null };
            },
            
            delete: async (table, filters = {}) => {
                let endpoint = `${SUPABASE_URL}/rest/v1/${table}`;
                const conditions = [];
                if (filters.id) conditions.push(`id=eq.${filters.id}`);
                if (conditions.length > 0) endpoint += `?${conditions.join('&')}`;
                
                const response = await fetch(endpoint, {
                    method: 'DELETE',
                    headers: { 'apikey': SUPABASE_ANON_KEY }
                });
                const result = await response.json();
                if (!response.ok) throw new Error(result.message);
                return { data: result, error: null };
            }
        };
        console.log('✅ Connected to Supabase:', SUPABASE_URL);
    } catch (error) {
        console.error('❌ Supabase connection error:', error);
    }
} else {
    console.log('🔧 Running in DEMO MODE (using localStorage)');
    console.log('📝 To use Supabase:');
    console.log('   1. Create a project at https://supabase.com');
    console.log('   2. Update SUPABASE_URL and SUPABASE_ANON_KEY in this file');
    console.log('   3. Run the SQL from backend/database-setup.sql');
}

// Export for use in other modules
window.SUPABASE_CONFIG = {
    url: SUPABASE_URL,
    key: SUPABASE_ANON_KEY,
    isDemoMode: DEMO_MODE
};