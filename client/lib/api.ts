const API_BASE_URL = '/api';

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  details?: any;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'moderator' | 'viewer';
  status: 'active' | 'inactive' | 'suspended';
  created_at: string;
  updated_at: string;
  last_login: string | null;
}

export interface Stream {
  id: string;
  name: string;
  description: string | null;
  source_url: string;
  protocol: 'rtsp' | 'rtmp' | 'hls' | 'webrtc';
  status: 'live' | 'offline' | 'error' | 'processing';
  resolution: string;
  bitrate_kbps: number;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  last_activity: string | null;
  viewer_count: number;
  current_bitrate: string;
  uptime_percentage: number;
  error_count: number;
}

export interface StreamAnalytics {
  id: string;
  stream_id: string;
  timestamp: string;
  viewer_count: number;
  bandwidth_mbps: number;
  error_count: number;
  uptime_seconds: number;
}

export interface CreateUserData {
  name: string;
  email: string;
  password: string;
  role: 'admin' | 'moderator' | 'viewer';
}

export interface CreateStreamData {
  name: string;
  description?: string;
  source_url: string;
  protocol: 'rtsp' | 'rtmp' | 'hls' | 'webrtc';
  resolution?: string;
  bitrate_kbps?: number;
  created_by: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface AuthResult {
  token: string;
  user: User;
}

class ApiClient {
  private baseUrl: string;
  private token: string | null = null;

  constructor(baseUrl: string = API_BASE_URL) {
    this.baseUrl = baseUrl;
    this.token = localStorage.getItem('auth_token');
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    const url = `${this.baseUrl}${endpoint}`;
    
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    try {
      const response = await fetch(url, {
        ...options,
        headers,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || `HTTP error! status: ${response.status}`);
      }

      return data;
    } catch (error) {
      console.error(`API request failed: ${endpoint}`, error);
      throw error;
    }
  }

  // Auth methods
  async login(credentials: LoginCredentials): Promise<AuthResult> {
    const response = await this.request<AuthResult>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });

    if (response.success && response.data) {
      this.token = response.data.token;
      localStorage.setItem('auth_token', this.token);
      return response.data;
    }

    throw new Error(response.error || 'Login failed');
  }

  async verifyToken(): Promise<User> {
    const response = await this.request<User>('/auth/verify', {
      method: 'POST',
    });

    if (response.success && response.data) {
      return response.data;
    }

    this.logout();
    throw new Error(response.error || 'Token verification failed');
  }

  logout(): void {
    this.token = null;
    localStorage.removeItem('auth_token');
  }

  // User methods
  async getUsers(filters?: {
    role?: string;
    status?: string;
    search?: string;
  }): Promise<User[]> {
    const params = new URLSearchParams();
    if (filters?.role) params.append('role', filters.role);
    if (filters?.status) params.append('status', filters.status);
    if (filters?.search) params.append('search', filters.search);

    const query = params.toString() ? `?${params.toString()}` : '';
    const response = await this.request<User[]>(`/users${query}`);

    if (response.success && response.data) {
      return response.data;
    }

    throw new Error(response.error || 'Failed to fetch users');
  }

  async getUserById(id: string): Promise<User> {
    const response = await this.request<User>(`/users/${id}`);

    if (response.success && response.data) {
      return response.data;
    }

    throw new Error(response.error || 'Failed to fetch user');
  }

  async createUser(userData: CreateUserData): Promise<User> {
    const response = await this.request<User>('/users', {
      method: 'POST',
      body: JSON.stringify(userData),
    });

    if (response.success && response.data) {
      return response.data;
    }

    throw new Error(response.error || 'Failed to create user');
  }

  async updateUser(id: string, userData: Partial<CreateUserData>): Promise<User> {
    const response = await this.request<User>(`/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(userData),
    });

    if (response.success && response.data) {
      return response.data;
    }

    throw new Error(response.error || 'Failed to update user');
  }

  async deleteUser(id: string): Promise<void> {
    const response = await this.request(`/users/${id}`, {
      method: 'DELETE',
    });

    if (!response.success) {
      throw new Error(response.error || 'Failed to delete user');
    }
  }

  async getUserStats(): Promise<{
    total: number;
    active: number;
    admins: number;
    recentLogins: number;
  }> {
    const response = await this.request<{
      total: number;
      active: number;
      admins: number;
      recentLogins: number;
    }>('/users/stats');

    if (response.success && response.data) {
      return response.data;
    }

    throw new Error(response.error || 'Failed to fetch user stats');
  }

  // Stream methods
  async getStreams(filters?: {
    status?: string;
    protocol?: string;
    search?: string;
    created_by?: string;
  }): Promise<Stream[]> {
    const params = new URLSearchParams();
    if (filters?.status) params.append('status', filters.status);
    if (filters?.protocol) params.append('protocol', filters.protocol);
    if (filters?.search) params.append('search', filters.search);
    if (filters?.created_by) params.append('created_by', filters.created_by);

    const query = params.toString() ? `?${params.toString()}` : '';
    const response = await this.request<Stream[]>(`/streams${query}`);

    if (response.success && response.data) {
      return response.data;
    }

    throw new Error(response.error || 'Failed to fetch streams');
  }

  async getStreamById(id: string): Promise<Stream> {
    const response = await this.request<Stream>(`/streams/${id}`);

    if (response.success && response.data) {
      return response.data;
    }

    throw new Error(response.error || 'Failed to fetch stream');
  }

  async createStream(streamData: CreateStreamData): Promise<Stream> {
    const response = await this.request<Stream>('/streams', {
      method: 'POST',
      body: JSON.stringify(streamData),
    });

    if (response.success && response.data) {
      return response.data;
    }

    throw new Error(response.error || 'Failed to create stream');
  }

  async updateStream(id: string, streamData: Partial<CreateStreamData>, updatedBy?: string): Promise<Stream> {
    const response = await this.request<Stream>(`/streams/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ ...streamData, updated_by: updatedBy }),
    });

    if (response.success && response.data) {
      return response.data;
    }

    throw new Error(response.error || 'Failed to update stream');
  }

  async deleteStream(id: string, deletedBy?: string): Promise<void> {
    const response = await this.request(`/streams/${id}`, {
      method: 'DELETE',
      body: JSON.stringify({ deleted_by: deletedBy }),
    });

    if (!response.success) {
      throw new Error(response.error || 'Failed to delete stream');
    }
  }

  async toggleStreamStatus(id: string, userId?: string): Promise<Stream> {
    const response = await this.request<Stream>(`/streams/${id}/toggle`, {
      method: 'POST',
      body: JSON.stringify({ user_id: userId }),
    });

    if (response.success && response.data) {
      return response.data;
    }

    throw new Error(response.error || 'Failed to toggle stream status');
  }

  async getStreamStats(): Promise<{
    total: number;
    live: number;
    totalViewers: number;
    averageUptime: number;
  }> {
    const response = await this.request<{
      total: number;
      live: number;
      totalViewers: number;
      averageUptime: number;
    }>('/streams/stats');

    if (response.success && response.data) {
      return response.data;
    }

    throw new Error(response.error || 'Failed to fetch stream stats');
  }

  async getStreamAnalytics(streamId: string, timeRange?: {
    from: string;
    to: string;
  }): Promise<StreamAnalytics[]> {
    const params = new URLSearchParams();
    if (timeRange?.from) params.append('from', timeRange.from);
    if (timeRange?.to) params.append('to', timeRange.to);

    const query = params.toString() ? `?${params.toString()}` : '';
    const response = await this.request<StreamAnalytics[]>(`/streams/${streamId}/analytics${query}`);

    if (response.success && response.data) {
      return response.data;
    }

    throw new Error(response.error || 'Failed to fetch stream analytics');
  }

  // Ingest methods
  async startIngest(config: {
    streamId: string;
    sourceUrl: string;
    protocol: 'rtsp' | 'rtmp' | 'hls' | 'webrtc';
    outputFormats: Array<{
      format: 'hls' | 'dash' | 'rtmp';
      resolution: string;
      bitrate: number;
      outputPath: string;
    }>;
  }): Promise<void> {
    const response = await this.request('/ingest/start', {
      method: 'POST',
      body: JSON.stringify(config),
    });

    if (!response.success) {
      throw new Error(response.error || 'Failed to start ingest');
    }
  }

  async stopIngest(streamId: string): Promise<void> {
    const response = await this.request('/ingest/stop', {
      method: 'POST',
      body: JSON.stringify({ streamId }),
    });

    if (!response.success) {
      throw new Error(response.error || 'Failed to stop ingest');
    }
  }

  async getIngestStatus(): Promise<{
    service: string;
    activeStreams: number;
    healthyStreams: number;
    unhealthyStreams: number;
    uptime: number;
    memoryUsage: any;
    timestamp: string;
  }> {
    const response = await this.request<{
      service: string;
      activeStreams: number;
      healthyStreams: number;
      unhealthyStreams: number;
      uptime: number;
      memoryUsage: any;
      timestamp: string;
    }>('/ingest/status');

    if (response.success && response.data) {
      return response.data;
    }

    throw new Error(response.error || 'Failed to fetch ingest status');
  }
}

export const apiClient = new ApiClient();
