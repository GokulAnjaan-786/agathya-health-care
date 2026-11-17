const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export class ApiClient {
  private static getToken(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('siddha_auth_token');
  }

  public static setToken(token: string) {
    if (typeof window !== 'undefined') {
      localStorage.setItem('siddha_auth_token', token);
    }
  }

  public static removeToken() {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('siddha_auth_token');
      localStorage.removeItem('siddha_user_data');
    }
  }

  public static async request<T = any>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const token = this.getToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(options.headers as Record<string, string>),
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const url = `${API_BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

    const res = await fetch(url, {
      ...options,
      headers,
    });

    if (res.status === 401 && typeof window !== 'undefined') {
      this.removeToken();
    }

    if (!res.ok) {
      let errorMessage = `HTTP Error ${res.status}`;
      try {
        const errorData = await res.json();
        errorMessage = errorData.message || errorMessage;
        if (Array.isArray(errorMessage)) errorMessage = errorMessage.join(', ');
      } catch (e) {
        // ignore
      }
      throw new Error(errorMessage);
    }

    return res.json();
  }

  // Auth endpoints
  static auth = {
    login: (credentials: { email: string; password: string }) =>
      ApiClient.request('/auth/login', {
        method: 'POST',
        body: JSON.stringify(credentials),
      }),
    profile: () => ApiClient.request('/auth/profile'),
    logout: () => {
      ApiClient.removeToken();
      return ApiClient.request('/auth/logout', { method: 'POST' }).catch(() => ({}));
    },
  };

  // Dashboard endpoints
  static dashboard = {
    metrics: () => ApiClient.request('/dashboard/metrics'),
    consultationTrend: (days = 30) => ApiClient.request(`/dashboard/consultation-trend?days=${days}`),
    patientOverview: () => ApiClient.request('/dashboard/patient-overview'),
    todaySchedule: () => ApiClient.request('/dashboard/today-schedule'),
    recentConsultations: (limit = 5) => ApiClient.request(`/dashboard/recent-consultations?limit=${limit}`),
    pendingFollowups: (limit = 5) => ApiClient.request(`/dashboard/pending-followups?limit=${limit}`),
  };

  // Patient endpoints
  static patients = {
    list: (params: { query?: string; status?: string; page?: number; limit?: number } = {}) => {
      const qs = new URLSearchParams();
      if (params.query) qs.append('query', params.query);
      if (params.status) qs.append('status', params.status);
      if (params.page) qs.append('page', params.page.toString());
      if (params.limit) qs.append('limit', params.limit.toString());
      return ApiClient.request(`/patients?${qs.toString()}`);
    },
    get: (id: string) => ApiClient.request(`/patients/${id}`),
    create: (data: any) =>
      ApiClient.request('/patients', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    update: (id: string, data: any) =>
      ApiClient.request(`/patients/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
  };

  // Medical Knowledge
  static medical = {
    diseases: (query?: string) => ApiClient.request(`/medical-knowledge/diseases${query ? `?query=${encodeURIComponent(query)}` : ''}`),
    disease: (id: string) => ApiClient.request(`/medical-knowledge/diseases/${id}`),
    createDisease: (data: any) => ApiClient.request('/medical-knowledge/diseases', { method: 'POST', body: JSON.stringify(data) }),
    symptoms: (query?: string) => ApiClient.request(`/medical-knowledge/symptoms${query ? `?query=${encodeURIComponent(query)}` : ''}`),
    createSymptom: (data: any) => ApiClient.request('/medical-knowledge/symptoms', { method: 'POST', body: JSON.stringify(data) }),
    medicines: (params: { query?: string; formulationType?: string } = {}) => {
      const qs = new URLSearchParams();
      if (params.query) qs.append('query', params.query);
      if (params.formulationType) qs.append('formulationType', params.formulationType);
      return ApiClient.request(`/medical-knowledge/medicines?${qs.toString()}`);
    },
    medicine: (id: string) => ApiClient.request(`/medical-knowledge/medicines/${id}`),
    createMedicine: (data: any) => ApiClient.request('/medical-knowledge/medicines', { method: 'POST', body: JSON.stringify(data) }),
    importBatch: (type: string, items: any[]) => ApiClient.request('/medical-knowledge/import', { method: 'POST', body: JSON.stringify({ type, items }) }),
  };

  // Consultations
  static consultations = {
    list: (params: { patientId?: string; page?: number; limit?: number } = {}) => {
      const qs = new URLSearchParams();
      if (params.patientId) qs.append('patientId', params.patientId);
      if (params.page) qs.append('page', params.page.toString());
      if (params.limit) qs.append('limit', params.limit.toString());
      return ApiClient.request(`/consultations?${qs.toString()}`);
    },
    get: (id: string) => ApiClient.request(`/consultations/${id}`),
    intelligence: (id: string) => ApiClient.request(`/consultations/${id}/intelligence`),
    create: (data: any) =>
      ApiClient.request('/consultations', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
  };

  // Prescriptions
  static prescriptions = {
    list: (params: { patientId?: string; page?: number; limit?: number } = {}) => {
      const qs = new URLSearchParams();
      if (params.patientId) qs.append('patientId', params.patientId);
      if (params.page) qs.append('page', params.page.toString());
      if (params.limit) qs.append('limit', params.limit.toString());
      return ApiClient.request(`/prescriptions?${qs.toString()}`);
    },
    get: (id: string) => ApiClient.request(`/prescriptions/${id}`),
    approve: (id: string) => ApiClient.request(`/prescriptions/${id}/approve`, { method: 'PATCH' }),
  };

  // Follow-ups
  static followUps = {
    list: (params: { status?: string; page?: number; limit?: number } = {}) => {
      const qs = new URLSearchParams();
      if (params.status) qs.append('status', params.status);
      if (params.page) qs.append('page', params.page.toString());
      if (params.limit) qs.append('limit', params.limit.toString());
      return ApiClient.request(`/follow-ups?${qs.toString()}`);
    },
    create: (data: any) =>
      ApiClient.request('/follow-ups', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    updateStatus: (id: string, data: any) =>
      ApiClient.request(`/follow-ups/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
  };

  // Global Search
  static search = {
    query: (q: string) => ApiClient.request(`/search?q=${encodeURIComponent(q)}`),
  };

  // Notifications
  static notifications = {
    summary: () => ApiClient.request('/notifications/summary'),
  };

  // Dedicated Medicine Management
  static medicines = {
    list: (params: {
      query?: string;
      formulationType?: string;
      status?: string;
      verifiedOnly?: string;
      page?: number;
      limit?: number;
      sortBy?: string;
      sortOrder?: 'asc' | 'desc';
    } = {}) => {
      const qs = new URLSearchParams();
      if (params.query) qs.append('query', params.query);
      if (params.formulationType) qs.append('formulationType', params.formulationType);
      if (params.status) qs.append('status', params.status);
      if (params.verifiedOnly) qs.append('verifiedOnly', params.verifiedOnly);
      if (params.page) qs.append('page', params.page.toString());
      if (params.limit) qs.append('limit', params.limit.toString());
      if (params.sortBy) qs.append('sortBy', params.sortBy);
      if (params.sortOrder) qs.append('sortOrder', params.sortOrder);
      return ApiClient.request(`/medicines?${qs.toString()}`);
    },
    stats: () => ApiClient.request('/medicines/stats'),
    get: (id: string) => ApiClient.request(`/medicines/${id}`),
    create: (data: any) =>
      ApiClient.request('/medicines', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    update: (id: string, data: any) =>
      ApiClient.request(`/medicines/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
    verify: (id: string, data: { status: string; reviewNotes?: string }) =>
      ApiClient.request(`/medicines/${id}/verify`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    archive: (id: string) =>
      ApiClient.request(`/medicines/${id}/archive`, {
        method: 'PATCH',
      }),
    history: (id: string) => ApiClient.request(`/medicines/${id}/history`),
    prescribedPatients: (id: string, params: { page?: number; limit?: number } = {}) => {
      const qs = new URLSearchParams();
      if (params.page) qs.append('page', params.page.toString());
      if (params.limit) qs.append('limit', params.limit.toString());
      return ApiClient.request(`/medicines/${id}/prescribed-patients?${qs.toString()}`);
    },
  };

  // Clinical Decision Support System (CDSS)
  static cdss = {
    match: (data: {
      symptomIds?: string[];
      presentSymptomIds?: string[];
      absentSymptomIds?: string[];
      customSymptoms?: { name: string; isAbsent?: boolean }[];
      patientId?: string;
      consultationId?: string;
    }) =>
      ApiClient.request('/cdss/match', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    diseaseMedicines: (diseaseId: string) => ApiClient.request(`/cdss/diseases/${diseaseId}/medicines`),
  };
}

