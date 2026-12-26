import { DashboardStats, Owner, Plot, Transfer } from '../types/landRecords';

const DEFAULT_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined) || 'http://localhost:8080/api';

let currentBaseUrl = DEFAULT_BASE_URL.replace(/\/+$/, '');
let authToken: string | null = null;

export function setApiBaseUrl(url: string) {
  currentBaseUrl = url.trim().replace(/\/+$/, '') || DEFAULT_BASE_URL;
}

export function getApiBaseUrl(): string {
  return currentBaseUrl;
}

export function setApiToken(token: string | null) {
  authToken = token;
}

export function getApiToken(): string | null {
  return authToken;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };

  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  const response = await fetch(`${currentBaseUrl}${path}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let message = `HTTP ${response.status}`;
    try {
      const errBody = (await response.json()) as { error?: string };
      if (errBody?.error) message = errBody.error;
    } catch {
      // Ignore parse failure
    }
    throw new Error(message);
  }

  return (await response.json()) as T;
}

export const landRegistryApi = {
  login(username: string, password: string) {
    return request<{ token: string; user: { username: string; fullName: string; role: string } }>(
      '/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      }
    );
  },

  logout() {
    return request<{ message: string }>('/auth/logout', { method: 'POST' });
  },

  getDashboardStats() {
    return request<DashboardStats>('/dashboard/stats');
  },

  getOwners() {
    return request<Owner[]>('/owners');
  },

  createOwner(owner: Omit<Owner, 'ownerId'>) {
    return request<Owner>('/owners', {
      method: 'POST',
      body: JSON.stringify(owner),
    });
  },

  updateOwner(ownerId: number, owner: Omit<Owner, 'ownerId'>) {
    return request<Owner>(`/owners/${ownerId}`, {
      method: 'PUT',
      body: JSON.stringify(owner),
    });
  },

  deleteOwner(ownerId: number) {
    return request<{ message: string; ownerId: number }>(`/owners/${ownerId}`, {
      method: 'DELETE',
    });
  },

  getPlots() {
    return request<Plot[]>('/plots');
  },

  createPlot(plot: Omit<Plot, 'plotId'>) {
    return request<Plot>('/plots', {
      method: 'POST',
      body: JSON.stringify(plot),
    });
  },

  updatePlot(plotId: number, plot: Omit<Plot, 'plotId'>) {
    return request<Plot>(`/plots/${plotId}`, {
      method: 'PUT',
      body: JSON.stringify(plot),
    });
  },

  deletePlot(plotId: number) {
    return request<{ message: string; plotId: number }>(`/plots/${plotId}`, {
      method: 'DELETE',
    });
  },

  getTransfers() {
    return request<Transfer[]>('/transfers');
  },

  createTransfer(payload: {
    plotId: number;
    newOwnerId: number;
    transferDate: string;
    transferReason: string;
  }) {
    return request<Transfer>('/transfers', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  search(params: Record<string, string>) {
    const query = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v.trim().length > 0)
    ).toString();
    return request<Plot[]>(`/search${query ? `?${query}` : ''}`);
  },
};
