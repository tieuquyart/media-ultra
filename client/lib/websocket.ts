import { io, Socket } from 'socket.io-client';
import { User, Stream } from './api.js';

export interface StreamUpdate {
  streamId: string;
  status: 'live' | 'offline' | 'error' | 'processing';
  metrics?: {
    viewer_count: number;
    bitrate: string;
    uptime_percentage: number;
    error_count: number;
  };
  timestamp: string;
}

export interface SystemAlert {
  id: string;
  type: 'error' | 'warning' | 'info';
  title: string;
  message: string;
  streamId?: string;
  timestamp: string;
}

export interface StreamMetrics {
  streamId: string;
  metrics: {
    fps: number;
    bitrate: number;
    resolution: string;
    errors: string[];
  };
  timestamp: string;
}

export interface SystemHealth {
  activeStreams: number;
  healthyStreams: number;
  unhealthyStreams: number;
  timestamp: string;
}

export type WebSocketEventCallback<T = any> = (data: T) => void;

class WebSocketClient {
  private socket: Socket | null = null;
  private isConnected = false;
  private authToken: string | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private eventListeners: Map<string, Set<WebSocketEventCallback>> = new Map();

  constructor() {
    this.authToken = localStorage.getItem('auth_token');
  }

  connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (this.isConnected) {
        resolve();
        return;
      }

      const wsUrl = window.location.protocol === 'https:' 
        ? `wss://${window.location.host}` 
        : `ws://${window.location.host}`;

      this.socket = io(wsUrl, {
        transports: ['websocket', 'polling'],
        timeout: 20000,
        reconnection: true,
        reconnectionAttempts: this.maxReconnectAttempts,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
      });

      this.socket.on('connect', () => {
        console.log('🔌 WebSocket connected');
        this.isConnected = true;
        this.reconnectAttempts = 0;
        
        // Authenticate if we have a token
        if (this.authToken) {
          this.authenticate(this.authToken);
        }
        
        resolve();
      });

      this.socket.on('disconnect', (reason) => {
        console.log('🔌 WebSocket disconnected:', reason);
        this.isConnected = false;
        this.notifyListeners('disconnected', { reason });
      });

      this.socket.on('connect_error', (error) => {
        console.error('🔌 WebSocket connection error:', error);
        this.reconnectAttempts++;
        
        if (this.reconnectAttempts >= this.maxReconnectAttempts) {
          reject(new Error('Failed to connect to WebSocket after maximum attempts'));
        }
      });

      this.socket.on('authenticated', (data: { user: User }) => {
        console.log('✅ WebSocket authenticated:', data.user.email);
        this.notifyListeners('authenticated', data);
      });

      this.socket.on('auth_error', (data: { message: string }) => {
        console.error('❌ WebSocket auth error:', data.message);
        this.notifyListeners('auth_error', data);
      });

      // Stream events
      this.socket.on('stream_update', (data: StreamUpdate) => {
        this.notifyListeners('stream_update', data);
      });

      this.socket.on('stream_status_change', (data: StreamUpdate) => {
        this.notifyListeners('stream_status_change', data);
      });

      this.socket.on('stream_metrics', (data: StreamMetrics) => {
        this.notifyListeners('stream_metrics', data);
      });

      this.socket.on('stream_alert', (data: SystemAlert) => {
        this.notifyListeners('stream_alert', data);
      });

      // System events
      this.socket.on('system_alert', (data: SystemAlert) => {
        this.notifyListeners('system_alert', data);
      });

      this.socket.on('system_health_update', (data: SystemHealth) => {
        this.notifyListeners('system_health_update', data);
      });

      // Stats updates
      this.socket.on('stream_stats_update', (data: any) => {
        this.notifyListeners('stream_stats_update', data);
      });

      this.socket.on('user_stats', (data: any) => {
        this.notifyListeners('user_stats', data);
      });

      this.socket.on('viewer_count_update', (data: { streamId: string; viewerCount: number; timestamp: string }) => {
        this.notifyListeners('viewer_count_update', data);
      });

      // Initial data
      this.socket.on('active_streams', (data: any[]) => {
        this.notifyListeners('active_streams', data);
      });

      this.socket.on('stream_stats', (data: any) => {
        this.notifyListeners('stream_stats', data);
      });

      this.socket.on('system_health', (data: SystemHealth) => {
        this.notifyListeners('system_health', data);
      });

      // Analytics
      this.socket.on('analytics_data', (data: any) => {
        this.notifyListeners('analytics_data', data);
      });

      this.socket.on('analytics_error', (data: { message: string }) => {
        this.notifyListeners('analytics_error', data);
      });

      // Control responses
      this.socket.on('control_error', (data: { message: string; error?: string }) => {
        this.notifyListeners('control_error', data);
      });

      // Ping/Pong for connection health
      this.socket.on('pong', (data: { timestamp: number }) => {
        this.notifyListeners('pong', data);
      });

      // Set connection timeout
      setTimeout(() => {
        if (!this.isConnected) {
          reject(new Error('WebSocket connection timeout'));
        }
      }, 10000);
    });
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
      console.log('🔌 WebSocket manually disconnected');
    }
  }

  authenticate(token: string): void {
    this.authToken = token;
    if (this.socket && this.isConnected) {
      this.socket.emit('authenticate', { token });
    }
  }

  // Subscription methods
  subscribeToStream(streamId: string): void {
    if (this.socket && this.isConnected) {
      this.socket.emit('subscribe_stream', { streamId });
      console.log(`📺 Subscribed to stream: ${streamId}`);
    }
  }

  unsubscribeFromStream(streamId: string): void {
    if (this.socket && this.isConnected) {
      this.socket.emit('unsubscribe_stream', { streamId });
      console.log(`📺 Unsubscribed from stream: ${streamId}`);
    }
  }

  // Control methods
  controlStream(streamId: string, action: 'start' | 'stop' | 'restart'): void {
    if (this.socket && this.isConnected) {
      this.socket.emit('control_stream', { streamId, action });
      console.log(`🎮 Stream control: ${action} on ${streamId}`);
    }
  }

  // Analytics methods
  requestAnalytics(streamId?: string, timeRange?: string): void {
    if (this.socket && this.isConnected) {
      this.socket.emit('request_analytics', { streamId, timeRange });
    }
  }

  // Health check
  ping(): void {
    if (this.socket && this.isConnected) {
      this.socket.emit('ping');
    }
  }

  // Event listener management
  on<T = any>(event: string, callback: WebSocketEventCallback<T>): void {
    if (!this.eventListeners.has(event)) {
      this.eventListeners.set(event, new Set());
    }
    this.eventListeners.get(event)!.add(callback);
  }

  off<T = any>(event: string, callback: WebSocketEventCallback<T>): void {
    const listeners = this.eventListeners.get(event);
    if (listeners) {
      listeners.delete(callback);
      if (listeners.size === 0) {
        this.eventListeners.delete(event);
      }
    }
  }

  private notifyListeners(event: string, data: any): void {
    const listeners = this.eventListeners.get(event);
    if (listeners) {
      listeners.forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          console.error(`Error in WebSocket event listener for '${event}':`, error);
        }
      });
    }
  }

  // Getters
  get connected(): boolean {
    return this.isConnected;
  }

  get socketId(): string | undefined {
    return this.socket?.id;
  }
}

// Create singleton instance
export const websocketClient = new WebSocketClient();

// Auto-connect when auth token is available
if (typeof window !== 'undefined') {
  const token = localStorage.getItem('auth_token');
  if (token) {
    websocketClient.connect().catch(error => {
      console.error('Failed to auto-connect WebSocket:', error);
    });
  }
}

// React hook for using WebSocket
export function useWebSocket() {
  const connect = () => websocketClient.connect();
  const disconnect = () => websocketClient.disconnect();
  const authenticate = (token: string) => websocketClient.authenticate(token);
  
  const subscribeToStream = (streamId: string) => websocketClient.subscribeToStream(streamId);
  const unsubscribeFromStream = (streamId: string) => websocketClient.unsubscribeFromStream(streamId);
  
  const controlStream = (streamId: string, action: 'start' | 'stop' | 'restart') => 
    websocketClient.controlStream(streamId, action);
  
  const requestAnalytics = (streamId?: string, timeRange?: string) => 
    websocketClient.requestAnalytics(streamId, timeRange);
  
  const on = <T = any>(event: string, callback: WebSocketEventCallback<T>) => 
    websocketClient.on(event, callback);
  
  const off = <T = any>(event: string, callback: WebSocketEventCallback<T>) => 
    websocketClient.off(event, callback);

  return {
    connect,
    disconnect,
    authenticate,
    subscribeToStream,
    unsubscribeFromStream,
    controlStream,
    requestAnalytics,
    on,
    off,
    connected: websocketClient.connected,
    socketId: websocketClient.socketId,
  };
}

export default websocketClient;
