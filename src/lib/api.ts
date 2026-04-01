// OX Platform API Configuration
const API_BASE_URL = '';

export interface User {
  id: string;
  email: string;
  username: string;
  full_name: string;
  role: string;
  permissions: string[];
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  user: User;
}

export interface Demand {
  id: string;
  demand_number: string;
  title: string;
  description?: string;
  category: string;
  urgency: string;
  priority_score: number;
  ai_advisory_priority?: number;
  purpose_of_use?: string;
  estimated_hours: number;
  requested_start_date?: string;
  requested_end_date?: string;
  status: string;
  requester_id: string;
  department_id?: string;
  current_approval_step: number;
  created_at: string;
  updated_at: string;
  submitted_at?: string;
}

export interface Employee {
  id: string;
  employee_code: string;
  full_name: string;
  email: string;
  phone?: string;
  department_id?: string;
  job_title?: string;
  manager_id?: string;
  employment_type: string;
  start_date?: string;
  is_active: boolean;
  data_classification: string;
}

export interface Skill {
  id: string;
  name: string;
  category: string;
  description?: string;
  is_active: boolean;
}

export interface DashboardKPI {
  label: string;
  value: string;
  change?: string;
  trend?: string;
}

export interface DashboardSummary {
  total_demands: number;
  fulfillment_rate: number;
  avg_utilization: number;
  pending_approvals: number;
}

// API Functions
async function fetchAPI(endpoint: string, options: RequestInit = {}) {
  const token = typeof window !== 'undefined' ? localStorage.getItem('ox_token') : null;
  
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...options.headers,
  };
  
  if (token) {
    (headers as Record<string, string>)['Authorization'] = `Bearer ${token}`;
  }
  
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });
  
  // Handle 401 - redirect to login
  if (response.status === 401) {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('ox_token');
      localStorage.removeItem('ox_user');
      window.location.href = '/login';
    }
    throw new Error('Session expired');
  }
  
  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Request failed' }));
    throw new Error(error.detail || 'Request failed');
  }
  
  return response.json();
}

// Auth API
export const authAPI = {
  login: async (username: string, password: string): Promise<LoginResponse> => {
    const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    
    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: 'Login failed' }));
      throw new Error(error.detail || 'Login failed');
    }
    
    const data = await response.json();
    if (typeof window !== 'undefined') {
      localStorage.setItem('ox_token', data.access_token);
      localStorage.setItem('ox_user', JSON.stringify(data.user));
    }
    return data;
  },
  
  logout: async (): Promise<void> => {
    await fetchAPI('/api/auth/logout', { method: 'POST' });
    if (typeof window !== 'undefined') {
      localStorage.removeItem('ox_token');
      localStorage.removeItem('ox_user');
    }
  },
  
  getCurrentUser: async (): Promise<User> => {
    return fetchAPI('/api/auth/me');
  },
  
  getToken: (): string | null => {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('ox_token');
  },
  
  getStoredUser: (): User | null => {
    if (typeof window === 'undefined') return null;
    const userStr = localStorage.getItem('ox_user');
    return userStr ? JSON.parse(userStr) : null;
  },
  
  isAuthenticated: (): boolean => {
    return !!authAPI.getToken();
  },
};

// Demands API
export const demandsAPI = {
  list: async (params?: { status?: string; page?: number; page_size?: number }): Promise<{ items: Demand[]; total: number; page: number; page_size: number }> => {
    const searchParams = new URLSearchParams();
    if (params?.status) searchParams.set('status', params.status);
    if (params?.page) searchParams.set('page', params.page.toString());
    if (params?.page_size) searchParams.set('page_size', params.page_size.toString());
    const query = searchParams.toString();
    return fetchAPI(`/api/demands/${query ? `?${query}` : ''}`);
  },
  
  get: async (id: string): Promise<Demand> => {
    return fetchAPI(`/api/demands/${id}`);
  },
  
  create: async (data: Partial<Demand>): Promise<Demand> => {
    return fetchAPI('/api/demands/', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
  
  submit: async (id: string): Promise<Demand> => {
    return fetchAPI(`/api/demands/${id}/submit`, { method: 'POST' });
  },
  
  checkPII: async (text: string): Promise<{ has_pii: boolean; findings: Array<{ type: string; position: number }>; action: string; masked_description?: string }> => {
    return fetchAPI(`/api/demands/check-pii?text=${encodeURIComponent(text)}`);
  },
};

// Employees API
export const employeesAPI = {
  list: async (params?: { department_id?: string; is_active?: boolean; search?: string }): Promise<{ items: Employee[]; total: number }> => {
    const searchParams = new URLSearchParams();
    if (params?.department_id) searchParams.set('department_id', params.department_id);
    if (params?.is_active !== undefined) searchParams.set('is_active', params.is_active.toString());
    if (params?.search) searchParams.set('search', params.search);
    const query = searchParams.toString();
    return fetchAPI(`/api/employees/${query ? `?${query}` : ''}`);
  },
  
  get: async (id: string): Promise<Employee> => {
    return fetchAPI(`/api/employees/${id}`);
  },
};

// Skills API
export const skillsAPI = {
  list: async (params?: { category?: string; is_active?: boolean }): Promise<{ items: Skill[]; total: number }> => {
    const searchParams = new URLSearchParams();
    if (params?.category) searchParams.set('category', params.category);
    if (params?.is_active !== undefined) searchParams.set('is_active', params.is_active.toString());
    const query = searchParams.toString();
    return fetchAPI(`/api/skills/${query ? `?${query}` : ''}`);
  },
};

// Dashboard API
export const dashboardAPI = {
  executive: async (): Promise<{ kpis: DashboardKPI[]; summary: DashboardSummary }> => {
    return fetchAPI('/api/dashboard/executive');
  },
  
  aging: async (): Promise<{ metrics: Array<{ label: string; value: string }>; distribution: Array<{ status: string; label: string; count: number; percentage: number }>; total_active: number }> => {
    return fetchAPI('/api/dashboard/aging');
  },
  
  approvalSLA: async (): Promise<{ compliance_rate: number; pending_count: number; breach_risk_count: number; by_step: Record<string, number> }> => {
    return fetchAPI('/api/dashboard/approval-sla');
  },
};

export { API_BASE_URL };
