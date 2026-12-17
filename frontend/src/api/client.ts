import type {
  DashboardStats,
  Incident,
  PaginatedIncidents,
  ServiceNode,
} from '../types/incident';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${url}`, {
    headers: { 'Content-Type': 'application/json', ...(options?.headers || {}) },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || 'API request failed');
  }
  return res.json();
}

export const api = {
  getDashboardStats: () => request<DashboardStats>('/api/dashboard/stats'),
  getServices: () => request<ServiceNode[]>('/api/services'),
  listIncidents: (params: Record<string, string | number | boolean | undefined>) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '') qs.set(k, String(v));
    });
    return request<PaginatedIncidents>(`/api/incidents?${qs.toString()}`);
  },
  getIncident: (id: string) => request<Incident>(`/api/incidents/${id}`),
  createIncident: (payload: Record<string, unknown>) =>
    request<Incident>('/api/incidents', { method: 'POST', body: JSON.stringify(payload) }),
  resolveIncident: (id: string, payload: Record<string, unknown>) =>
    request<Incident>(`/api/incidents/${id}/resolve`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  reopenIncident: (id: string) =>
    request<Incident>(`/api/incidents/${id}/reopen`, { method: 'POST' }),
  archiveIncident: (id: string) =>
    request<Incident>(`/api/incidents/${id}/archive`, { method: 'POST' }),
  addTimelineEvent: (id: string, payload: Record<string, unknown>) =>
    request(`/api/incidents/${id}/timeline`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  uploadLogFile: async (file: File): Promise<{ filename: string; size_bytes: number; content: string }> => {
    const form = new FormData();
    form.append('file', file);
    const res = await fetch(`${API_BASE}/api/incidents/upload-log`, { method: 'POST', body: form });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: res.statusText }));
      throw new Error(err.detail || 'Upload failed');
    }
    return res.json();
  },
};
