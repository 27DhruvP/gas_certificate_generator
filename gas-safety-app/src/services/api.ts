import { Customer, Property, Certificate, BusinessSettings, Invoice, InvoiceDraft } from '../types';

export type CustomerDetails = Customer & { properties: Property[]; certificates: Certificate[]; invoices: Invoice[] };

const TOKEN_KEY = 'gas_safety_token';
const USER_KEY = 'gas_safety_user';

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'engineer';
}

export const session = {
  getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  },
  getUser(): SessionUser | null {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  },
  set(token: string, user: SessionUser) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  },
  clear() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  },
};

async function fetchJSON<T>(url: string, options?: RequestInit): Promise<T> {
  const token = session.getToken();
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options?.headers,
    },
  });

  if (response.status === 401 && token) {
    session.clear();
    window.location.reload();
    throw new Error('Session expired, please log in again');
  }

  if (!response.ok) {
    let errorMsg = `HTTP ${response.status} ${response.statusText}`;
    try {
      const errData = await response.json();
      if (errData.error) errorMsg = errData.error;
    } catch {
      // fallback to status text
    }
    throw new Error(errorMsg);
  }

  return response.json();
}

export const api = {
  // Auth
  async getAuthStatus(signal?: AbortSignal): Promise<{ setupComplete: boolean }> {
    return fetchJSON('/api/auth/status', { signal });
  },

  async setupFirstAdmin(payload: { name: string; email: string; password: string }): Promise<{ token: string; user: SessionUser }> {
    return fetchJSON('/api/auth/setup', { method: 'POST', body: JSON.stringify(payload) });
  },

  async checkEmail(email: string): Promise<{ exists: boolean; hasPassword?: boolean }> {
    return fetchJSON('/api/auth/check-email', { method: 'POST', body: JSON.stringify({ email }) });
  },

  async login(email: string, password: string): Promise<{ token: string; user: SessionUser }> {
    return fetchJSON('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
  },

  async setPassword(email: string, password: string): Promise<{ token: string; user: SessionUser }> {
    return fetchJSON('/api/auth/set-password', { method: 'POST', body: JSON.stringify({ email, password }) });
  },

  async createTeamMember(payload: { name: string; email: string; role: 'admin' | 'engineer' }): Promise<SessionUser & { has_password: boolean }> {
    return fetchJSON('/api/auth/users', { method: 'POST', body: JSON.stringify(payload) });
  },

  async listTeamMembers(): Promise<(SessionUser & { has_password: boolean })[]> {
    return fetchJSON('/api/auth/users');
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<{ success: boolean }> {
    return fetchJSON('/api/auth/me/password', {
      method: 'PUT',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  },

  // Settings
  async getSettings(): Promise<BusinessSettings> {
    return fetchJSON<BusinessSettings>('/api/settings');
  },

  async updateSettings(settings: Partial<BusinessSettings>): Promise<BusinessSettings> {
    return fetchJSON<BusinessSettings>('/api/settings', {
      method: 'PUT',
      body: JSON.stringify(settings),
    });
  },

  // Customers
  async getCustomers(search?: string, includeArchived = false): Promise<Customer[]> {
    const params = new URLSearchParams();
    if (search) params.append('search', search);
    if (includeArchived) params.append('includeArchived', 'true');
    return fetchJSON<Customer[]>(`/api/customers?${params.toString()}`);
  },

  async getCustomer(id: string): Promise<CustomerDetails> {
    const details = await fetchJSON<CustomerDetails>(`/api/customers/${id}`);
    return { ...details, invoices: details.invoices || [] };
  },

  async createCustomer(customer: { name: string; phone?: string; email?: string; notes?: string }): Promise<Customer> {
    return fetchJSON<Customer>('/api/customers', {
      method: 'POST',
      body: JSON.stringify(customer),
    });
  },

  async updateCustomer(id: string, updates: Partial<Customer>): Promise<Customer> {
    return fetchJSON<Customer>(`/api/customers/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  },

  async archiveCustomer(id: string): Promise<{ success: boolean }> {
    return fetchJSON<{ success: boolean }>(`/api/customers/${id}?action=archive`, {
      method: 'DELETE',
    });
  },

  async unarchiveCustomer(id: string): Promise<{ success: boolean }> {
    return fetchJSON<{ success: boolean }>(`/api/customers/${id}/unarchive`, {
      method: 'POST',
    });
  },

  async deleteCustomer(id: string): Promise<{ success: boolean }> {
    return fetchJSON<{ success: boolean }>(`/api/customers/${id}?action=delete`, {
      method: 'DELETE',
    });
  },

  // Properties
  async getProperties(customerId?: string, search?: string): Promise<Property[]> {
    const params = new URLSearchParams();
    if (customerId) params.append('customerId', customerId);
    if (search) params.append('search', search);
    return fetchJSON<Property[]>(`/api/properties?${params.toString()}`);
  },

  async getProperty(id: string): Promise<Property & { certificates: Certificate[] }> {
    return fetchJSON<Property & { certificates: Certificate[] }>(`/api/properties/${id}`);
  },

  async getLatestCertificateForProperty(propertyId: string): Promise<Certificate | null> {
    try {
      return await fetchJSON<Certificate>(`/api/properties/${propertyId}/certificates/latest`);
    } catch {
      return null;
    }
  },

  async createProperty(property: Omit<Property, 'id' | 'created_at' | 'updated_at'>): Promise<Property> {
    return fetchJSON<Property>('/api/properties', {
      method: 'POST',
      body: JSON.stringify(property),
    });
  },

  async updateProperty(id: string, updates: Partial<Property>): Promise<Property> {
    return fetchJSON<Property>(`/api/properties/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  },

  // Certificates
  async getCertificates(customerId?: string, propertyId?: string, search?: string): Promise<Certificate[]> {
    const params = new URLSearchParams();
    if (customerId) params.append('customerId', customerId);
    if (propertyId) params.append('propertyId', propertyId);
    if (search) params.append('search', search);
    return fetchJSON<Certificate[]>(`/api/certificates?${params.toString()}`);
  },

  async getCertificate(id: string): Promise<Certificate> {
    return fetchJSON<Certificate>(`/api/certificates/${id}`);
  },

  async getNextSerialNo(): Promise<string> {
    const res = await fetchJSON<{ nextSerialNo: string }>('/api/certificates/next-serial');
    return res.nextSerialNo;
  },

  async saveCertificate(certData: any): Promise<{ certificate: Certificate; customer: Customer; property: Property }> {
    return fetchJSON<{ certificate: Certificate; customer: Customer; property: Property }>('/api/certificates', {
      method: 'POST',
      body: JSON.stringify(certData),
    });
  },

  async deleteCertificate(id: string): Promise<{ success: boolean }> {
    return fetchJSON<{ success: boolean }>(`/api/certificates/${id}`, {
      method: 'DELETE',
    });
  },

  // Invoices
  async getInvoices(customerId?: string, search?: string): Promise<Invoice[]> {
    const params = new URLSearchParams();
    if (customerId) params.append('customerId', customerId);
    if (search) params.append('search', search);
    return fetchJSON<Invoice[]>(`/api/invoices?${params.toString()}`);
  },

  async getNextInvoiceNo(): Promise<string> {
    const res = await fetchJSON<{ nextInvoiceNo: string }>('/api/invoices/next-number');
    return res.nextInvoiceNo;
  },

  async saveInvoice(invoice: InvoiceDraft): Promise<{ invoice: Invoice; customer: Customer; property: Property | null }> {
    return fetchJSON('/api/invoices', {
      method: 'POST',
      body: JSON.stringify(invoice),
    });
  },

  async deleteInvoice(id: string): Promise<{ success: boolean }> {
    return fetchJSON<{ success: boolean }>(`/api/invoices/${id}`, {
      method: 'DELETE',
    });
  },
};
