import { Server as HTTPServer } from 'http';
import { Server as SocketIOServer, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { UserService } from './userService.js';
import { StreamService } from './streamService.js';
import { ingestService } from './ingestService.js';

export interface SocketUser {
  id: string;
  email: string;
  role: 'admin' | 'moderator' | 'viewer';
  socketId: string;
}

export interface StreamUpdate {
  streamId: string;
  status: 'live' | 'offline' | 'error' | 'processing';
  metrics?: {
    viewer_count: number;
    bitrate: string;
    uptime_percentage: number;
    error_count: number;
  };
  timestamp: Date;
}

export interface SystemAlert {
  id: string;
  type: 'error' | 'warning' | 'info';
  title: string;
  message: string;
  streamId?: string;
  timestamp: Date;
}

export class WebSocketService {
  private io: SocketIOServer;
  private authenticatedUsers: Map<string, SocketUser> = new Map();
  private userSockets: Map<string, Set<string>> = new Map(); // userId -> socketIds
  private JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

  constructor(httpServer: HTTPServer) {
    this.io = new SocketIOServer(httpServer, {
      cors: {
        origin: "*",
        methods: ["GET", "POST"],
        credentials: true
      },
      pingTimeout: 60000,
      pingInterval: 25000
    });

    this.setupEventHandlers();
    this.setupIngestServiceListeners();
    this.startPeriodicUpdates();
    
    console.log('🔌 WebSocket service initialized');
  }

  private setupEventHandlers(): void {
    this.io.on('connection', (socket: Socket) => {
      console.log(`🔗 Client connected: ${socket.id}`);

      // Handle authentication
      socket.on('authenticate', async (data: { token: string }) => {
        try {
          const user = await this.authenticateSocket(socket, data.token);
          if (user) {
            console.log(`✅ User authenticated: ${user.email} (${socket.id})`);
            
            // Send initial data
            await this.sendInitialData(socket, user);
            
            // Join role-based rooms
            socket.join(`role:${user.role}`);
            socket.join(`user:${user.id}`);
          }
        } catch (error) {
          console.error('Authentication error:', error);
          socket.emit('auth_error', { message: 'Authentication failed' });
        }
      });

      // Handle stream subscription
      socket.on('subscribe_stream', (data: { streamId: string }) => {
        const user = this.authenticatedUsers.get(socket.id);
        if (user) {
          socket.join(`stream:${data.streamId}`);
          console.log(`📺 User ${user.email} subscribed to stream ${data.streamId}`);
        }
      });

      // Handle stream unsubscription
      socket.on('unsubscribe_stream', (data: { streamId: string }) => {
        socket.leave(`stream:${data.streamId}`);
      });

      // Handle stream control (admin/moderator only)
      socket.on('control_stream', async (data: { 
        streamId: string; 
        action: 'start' | 'stop' | 'restart' 
      }) => {
        const user = this.authenticatedUsers.get(socket.id);
        if (user && (user.role === 'admin' || user.role === 'moderator')) {
          try {
            await this.handleStreamControl(data.streamId, data.action, user);
          } catch (error) {
            socket.emit('control_error', { 
              message: 'Failed to control stream',
              error: error instanceof Error ? error.message : 'Unknown error'
            });
          }
        } else {
          socket.emit('control_error', { message: 'Insufficient permissions' });
        }
      });

      // Handle real-time analytics request
      socket.on('request_analytics', async (data: { streamId?: string; timeRange?: string }) => {
        const user = this.authenticatedUsers.get(socket.id);
        if (user) {
          try {
            const analytics = await this.getAnalyticsData(data.streamId, data.timeRange);
            socket.emit('analytics_data', analytics);
          } catch (error) {
            socket.emit('analytics_error', { message: 'Failed to fetch analytics' });
          }
        }
      });

      // Handle ping for connection health
      socket.on('ping', () => {
        socket.emit('pong', { timestamp: Date.now() });
      });

      // Handle disconnection
      socket.on('disconnect', (reason) => {
        console.log(`🔌 Client disconnected: ${socket.id} (${reason})`);
        this.handleDisconnection(socket);
      });
    });
  }

  private async authenticateSocket(socket: Socket, token: string): Promise<SocketUser | null> {
    try {
      const payload = jwt.verify(token, this.JWT_SECRET) as any;
      const user = await UserService.getUserById(payload.userId);
      
      if (!user || user.status !== 'active') {
        socket.emit('auth_error', { message: 'User not found or inactive' });
        return null;
      }

      const socketUser: SocketUser = {
        id: user.id,
        email: user.email,
        role: user.role,
        socketId: socket.id
      };

      // Store authenticated user
      this.authenticatedUsers.set(socket.id, socketUser);
      
      // Track user sockets
      if (!this.userSockets.has(user.id)) {
        this.userSockets.set(user.id, new Set());
      }
      this.userSockets.get(user.id)!.add(socket.id);

      socket.emit('authenticated', { 
        user: { 
          id: user.id, 
          email: user.email, 
          role: user.role 
        } 
      });

      return socketUser;

    } catch (error) {
      socket.emit('auth_error', { message: 'Invalid token' });
      return null;
    }
  }

  private async sendInitialData(socket: Socket, user: SocketUser): Promise<void> {
    try {
      // Send stream statistics
      const streamStats = await StreamService.getStreamStats();
      socket.emit('stream_stats', streamStats);

      // Send user statistics (admin only)
      if (user.role === 'admin') {
        const userStats = await UserService.getUserStats();
        socket.emit('user_stats', userStats);
      }

      // Send active streams
      const activeStreams = ingestService.getActiveStreams();
      const streamData = await Promise.all(
        activeStreams.map(async (streamId) => {
          const stream = await StreamService.getStreamById(streamId);
          const metrics = ingestService.getStreamMetrics(streamId);
          return { stream, metrics };
        })
      );
      
      socket.emit('active_streams', streamData);

      // Send system health
      const healthResults = await ingestService.healthCheck();
      socket.emit('system_health', {
        activeStreams: activeStreams.length,
        healthyStreams: healthResults.filter(r => r.healthy).length,
        unhealthyStreams: healthResults.filter(r => !r.healthy).length
      });

    } catch (error) {
      console.error('Failed to send initial data:', error);
    }
  }

  private setupIngestServiceListeners(): void {
    // Listen to ingest service events
    ingestService.on('streamStarted', (streamId: string) => {
      this.broadcastStreamUpdate({
        streamId,
        status: 'live',
        timestamp: new Date()
      });
      
      this.broadcastAlert({
        id: `start_${streamId}_${Date.now()}`,
        type: 'info',
        title: 'Stream Started',
        message: `Stream ${streamId} has started successfully`,
        streamId,
        timestamp: new Date()
      });
    });

    ingestService.on('streamStopped', (streamId: string) => {
      this.broadcastStreamUpdate({
        streamId,
        status: 'offline',
        timestamp: new Date()
      });
      
      this.broadcastAlert({
        id: `stop_${streamId}_${Date.now()}`,
        type: 'info',
        title: 'Stream Stopped',
        message: `Stream ${streamId} has been stopped`,
        streamId,
        timestamp: new Date()
      });
    });

    ingestService.on('streamError', (streamId: string, error: Error) => {
      this.broadcastStreamUpdate({
        streamId,
        status: 'error',
        timestamp: new Date()
      });
      
      this.broadcastAlert({
        id: `error_${streamId}_${Date.now()}`,
        type: 'error',
        title: 'Stream Error',
        message: `Stream ${streamId} encountered an error: ${error.message}`,
        streamId,
        timestamp: new Date()
      });
    });

    ingestService.on('metricsUpdate', (streamId: string, metrics: any) => {
      this.broadcastToRoom(`stream:${streamId}`, 'stream_metrics', {
        streamId,
        metrics,
        timestamp: new Date()
      });
    });
  }

  private async handleStreamControl(
    streamId: string, 
    action: 'start' | 'stop' | 'restart', 
    user: SocketUser
  ): Promise<void> {
    const stream = await StreamService.getStreamById(streamId);
    if (!stream) {
      throw new Error('Stream not found');
    }

    switch (action) {
      case 'start':
        // Implementation would depend on your stream configuration
        // For now, we'll just update the database status
        await StreamService.updateStream(streamId, { status: 'processing' }, user.id);
        break;
      
      case 'stop':
        await ingestService.stopIngest(streamId);
        break;
      
      case 'restart':
        // Implementation would depend on your stream configuration
        await ingestService.stopIngest(streamId);
        // Would start again with stream configuration
        break;
    }

    // Log the action
    console.log(`🎮 User ${user.email} performed ${action} on stream ${streamId}`);
  }

  private async getAnalyticsData(streamId?: string, timeRange?: string): Promise<any> {
    if (streamId) {
      return await StreamService.getStreamAnalytics(streamId);
    } else {
      return await StreamService.getStreamStats();
    }
  }

  private startPeriodicUpdates(): void {
    // Send periodic updates every 30 seconds
    setInterval(async () => {
      try {
        // Update stream statistics
        const streamStats = await StreamService.getStreamStats();
        this.io.emit('stream_stats_update', streamStats);

        // Update system health
        const healthResults = await ingestService.healthCheck();
        const activeStreams = ingestService.getActiveStreams();
        
        this.io.emit('system_health_update', {
          activeStreams: activeStreams.length,
          healthyStreams: healthResults.filter(r => r.healthy).length,
          unhealthyStreams: healthResults.filter(r => !r.healthy).length,
          timestamp: new Date()
        });

        // Send viewer count updates for active streams
        for (const streamId of activeStreams) {
          const metrics = ingestService.getStreamMetrics(streamId);
          if (metrics) {
            this.broadcastToRoom(`stream:${streamId}`, 'viewer_count_update', {
              streamId,
              viewerCount: 0, // This would come from actual viewer tracking
              timestamp: new Date()
            });
          }
        }

      } catch (error) {
        console.error('Periodic update error:', error);
      }
    }, 30000);
  }

  private handleDisconnection(socket: Socket): void {
    const user = this.authenticatedUsers.get(socket.id);
    if (user) {
      // Remove from authenticated users
      this.authenticatedUsers.delete(socket.id);
      
      // Remove from user sockets tracking
      const userSocketSet = this.userSockets.get(user.id);
      if (userSocketSet) {
        userSocketSet.delete(socket.id);
        if (userSocketSet.size === 0) {
          this.userSockets.delete(user.id);
        }
      }
    }
  }

  // Public methods for broadcasting
  public broadcastStreamUpdate(update: StreamUpdate): void {
    this.io.emit('stream_update', update);
    this.broadcastToRoom(`stream:${update.streamId}`, 'stream_status_change', update);
  }

  public broadcastAlert(alert: SystemAlert): void {
    // Send to all authenticated users
    this.io.emit('system_alert', alert);
    
    // Send specific alerts to stream subscribers
    if (alert.streamId) {
      this.broadcastToRoom(`stream:${alert.streamId}`, 'stream_alert', alert);
    }
  }

  public broadcastToRole(role: 'admin' | 'moderator' | 'viewer', event: string, data: any): void {
    this.io.to(`role:${role}`).emit(event, data);
  }

  public broadcastToUser(userId: string, event: string, data: any): void {
    this.io.to(`user:${userId}`).emit(event, data);
  }

  public broadcastToRoom(room: string, event: string, data: any): void {
    this.io.to(room).emit(event, data);
  }

  public getConnectedUsers(): SocketUser[] {
    return Array.from(this.authenticatedUsers.values());
  }

  public getUserConnectionCount(userId: string): number {
    return this.userSockets.get(userId)?.size || 0;
  }

  public isUserConnected(userId: string): boolean {
    return this.userSockets.has(userId) && this.userSockets.get(userId)!.size > 0;
  }
}

// Export singleton instance (will be initialized in main server file)
export let websocketService: WebSocketService;

export function initializeWebSocketService(httpServer: HTTPServer): WebSocketService {
  websocketService = new WebSocketService(httpServer);
  return websocketService;
}
