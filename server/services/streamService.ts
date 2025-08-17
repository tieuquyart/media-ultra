import { executeQuery, executeTransaction, Stream, StreamSchema, StreamAnalytics, DatabaseError } from '../db.js';

export interface CreateStreamData {
  name: string;
  description?: string;
  source_url: string;
  protocol: 'rtsp' | 'rtmp' | 'hls' | 'webrtc';
  resolution?: string;
  bitrate_kbps?: number;
  created_by: string;
}

export interface UpdateStreamData {
  name?: string;
  description?: string;
  source_url?: string;
  protocol?: 'rtsp' | 'rtmp' | 'hls' | 'webrtc';
  status?: 'live' | 'offline' | 'error' | 'processing';
  resolution?: string;
  bitrate_kbps?: number;
}

export interface StreamWithAnalytics extends Stream {
  viewer_count: number;
  current_bitrate: string;
  uptime_percentage: number;
  error_count: number;
}

export class StreamService {
  // Get all streams with optional filtering
  static async getAllStreams(filters?: {
    status?: string;
    protocol?: string;
    search?: string;
    created_by?: string;
  }): Promise<StreamWithAnalytics[]> {
    let query = `
      SELECT 
        s.*,
        COALESCE(latest_analytics.viewer_count, 0) as viewer_count,
        COALESCE(latest_analytics.bandwidth_mbps::text || ' Mbps', '0 Mbps') as current_bitrate,
        COALESCE(
          CASE 
            WHEN s.status = 'live' AND latest_analytics.uptime_seconds > 0 
            THEN (latest_analytics.uptime_seconds::float / (EXTRACT(EPOCH FROM (CURRENT_TIMESTAMP - s.created_at))))::float * 100
            ELSE 0 
          END, 0
        ) as uptime_percentage,
        COALESCE(latest_analytics.error_count, 0) as error_count
      FROM streams s
      LEFT JOIN (
        SELECT DISTINCT ON (stream_id) 
          stream_id, viewer_count, bandwidth_mbps, uptime_seconds, error_count
        FROM stream_analytics 
        ORDER BY stream_id, timestamp DESC
      ) latest_analytics ON s.id = latest_analytics.stream_id
      WHERE 1=1
    `;
    
    const params: any[] = [];
    let paramIndex = 1;

    if (filters?.status && filters.status !== 'all') {
      query += ` AND s.status = $${paramIndex++}`;
      params.push(filters.status);
    }

    if (filters?.protocol && filters.protocol !== 'all') {
      query += ` AND s.protocol = $${paramIndex++}`;
      params.push(filters.protocol);
    }

    if (filters?.created_by) {
      query += ` AND s.created_by = $${paramIndex++}`;
      params.push(filters.created_by);
    }

    if (filters?.search) {
      query += ` AND (s.name ILIKE $${paramIndex++} OR s.source_url ILIKE $${paramIndex++})`;
      params.push(`%${filters.search}%`, `%${filters.search}%`);
    }

    query += ` ORDER BY s.created_at DESC`;

    const streams = await executeQuery<StreamWithAnalytics>(query, params);
    return streams;
  }

  // Get stream by ID
  static async getStreamById(id: string): Promise<StreamWithAnalytics | null> {
    const query = `
      SELECT 
        s.*,
        COALESCE(latest_analytics.viewer_count, 0) as viewer_count,
        COALESCE(latest_analytics.bandwidth_mbps::text || ' Mbps', '0 Mbps') as current_bitrate,
        COALESCE(
          CASE 
            WHEN s.status = 'live' AND latest_analytics.uptime_seconds > 0 
            THEN (latest_analytics.uptime_seconds::float / (EXTRACT(EPOCH FROM (CURRENT_TIMESTAMP - s.created_at))))::float * 100
            ELSE 0 
          END, 0
        ) as uptime_percentage,
        COALESCE(latest_analytics.error_count, 0) as error_count
      FROM streams s
      LEFT JOIN (
        SELECT DISTINCT ON (stream_id) 
          stream_id, viewer_count, bandwidth_mbps, uptime_seconds, error_count
        FROM stream_analytics 
        WHERE stream_id = $1
        ORDER BY stream_id, timestamp DESC
      ) latest_analytics ON s.id = latest_analytics.stream_id
      WHERE s.id = $1
    `;
    
    const streams = await executeQuery<StreamWithAnalytics>(query, [id]);
    return streams.length > 0 ? streams[0] : null;
  }

  // Create new stream
  static async createStream(streamData: CreateStreamData): Promise<Stream> {
    const query = `
      INSERT INTO streams (name, description, source_url, protocol, resolution, bitrate_kbps, created_by)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
    `;
    
    const streams = await executeQuery<Stream>(query, [
      streamData.name,
      streamData.description || null,
      streamData.source_url,
      streamData.protocol,
      streamData.resolution || '1920x1080',
      streamData.bitrate_kbps || 4000,
      streamData.created_by
    ]);
    
    if (streams.length === 0) {
      throw new DatabaseError('Failed to create stream');
    }
    
    const stream = StreamSchema.parse(streams[0]);
    
    // Log the creation activity
    await this.logActivity(streamData.created_by, 'create', 'stream', stream.id, {
      name: streamData.name,
      protocol: streamData.protocol
    });
    
    return stream;
  }

  // Update stream
  static async updateStream(id: string, streamData: UpdateStreamData, updatedBy?: string): Promise<Stream> {
    const fields: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (streamData.name !== undefined) {
      fields.push(`name = $${paramIndex++}`);
      values.push(streamData.name);
    }

    if (streamData.description !== undefined) {
      fields.push(`description = $${paramIndex++}`);
      values.push(streamData.description);
    }

    if (streamData.source_url !== undefined) {
      fields.push(`source_url = $${paramIndex++}`);
      values.push(streamData.source_url);
    }

    if (streamData.protocol !== undefined) {
      fields.push(`protocol = $${paramIndex++}`);
      values.push(streamData.protocol);
    }

    if (streamData.status !== undefined) {
      fields.push(`status = $${paramIndex++}`);
      values.push(streamData.status);
    }

    if (streamData.resolution !== undefined) {
      fields.push(`resolution = $${paramIndex++}`);
      values.push(streamData.resolution);
    }

    if (streamData.bitrate_kbps !== undefined) {
      fields.push(`bitrate_kbps = $${paramIndex++}`);
      values.push(streamData.bitrate_kbps);
    }

    if (fields.length === 0) {
      throw new DatabaseError('No fields to update');
    }

    // Update last_activity if status changes
    if (streamData.status !== undefined) {
      fields.push(`last_activity = CURRENT_TIMESTAMP`);
    }

    values.push(id);
    const query = `
      UPDATE streams 
      SET ${fields.join(', ')}, updated_at = CURRENT_TIMESTAMP
      WHERE id = $${paramIndex}
      RETURNING *
    `;

    const streams = await executeQuery<Stream>(query, values);
    if (streams.length === 0) {
      throw new DatabaseError('Stream not found');
    }

    const stream = StreamSchema.parse(streams[0]);

    // Log the update activity
    if (updatedBy) {
      await this.logActivity(updatedBy, 'update', 'stream', id, streamData);
    }

    return stream;
  }

  // Delete stream
  static async deleteStream(id: string, deletedBy?: string): Promise<boolean> {
    // Get stream info for logging
    const stream = await this.getStreamById(id);
    
    const query = `DELETE FROM streams WHERE id = $1`;
    await executeQuery(query, [id]);
    
    // Log the deletion activity
    if (deletedBy && stream) {
      await this.logActivity(deletedBy, 'delete', 'stream', id, {
        name: stream.name
      });
    }
    
    return true;
  }

  // Start/Stop stream
  static async toggleStreamStatus(id: string, userId?: string): Promise<Stream> {
    const stream = await this.getStreamById(id);
    if (!stream) {
      throw new DatabaseError('Stream not found');
    }

    const newStatus = stream.status === 'live' ? 'offline' : 'live';
    return await this.updateStream(id, { status: newStatus }, userId);
  }

  // Record stream analytics
  static async recordAnalytics(streamId: string, analytics: {
    viewer_count: number;
    bandwidth_mbps?: number;
    error_count?: number;
    uptime_seconds?: number;
  }): Promise<void> {
    const query = `
      INSERT INTO stream_analytics (stream_id, viewer_count, bandwidth_mbps, error_count, uptime_seconds)
      VALUES ($1, $2, $3, $4, $5)
    `;
    
    await executeQuery(query, [
      streamId,
      analytics.viewer_count,
      analytics.bandwidth_mbps || null,
      analytics.error_count || 0,
      analytics.uptime_seconds || 0
    ]);
  }

  // Get stream statistics
  static async getStreamStats(): Promise<{
    total: number;
    live: number;
    totalViewers: number;
    averageUptime: number;
  }> {
    const statsQuery = `
      SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN status = 'live' THEN 1 END) as live,
        COALESCE(SUM(latest_analytics.viewer_count), 0) as total_viewers,
        COALESCE(AVG(
          CASE 
            WHEN status = 'live' AND latest_analytics.uptime_seconds > 0 
            THEN (latest_analytics.uptime_seconds::float / (EXTRACT(EPOCH FROM (CURRENT_TIMESTAMP - created_at))))::float * 100
            ELSE 0 
          END
        ), 0) as average_uptime
      FROM streams s
      LEFT JOIN (
        SELECT DISTINCT ON (stream_id) 
          stream_id, viewer_count, uptime_seconds
        FROM stream_analytics 
        ORDER BY stream_id, timestamp DESC
      ) latest_analytics ON s.id = latest_analytics.stream_id
    `;
    
    const result = await executeQuery<{
      total: string;
      live: string;
      total_viewers: string;
      average_uptime: string;
    }>(statsQuery);
    
    const stats = result[0];
    return {
      total: parseInt(stats.total),
      live: parseInt(stats.live),
      totalViewers: parseInt(stats.total_viewers),
      averageUptime: parseFloat(stats.average_uptime)
    };
  }

  // Get analytics for a specific stream
  static async getStreamAnalytics(streamId: string, timeRange?: {
    from: Date;
    to: Date;
  }): Promise<StreamAnalytics[]> {
    let query = `
      SELECT * FROM stream_analytics 
      WHERE stream_id = $1
    `;
    const params: any[] = [streamId];

    if (timeRange) {
      query += ` AND timestamp BETWEEN $2 AND $3`;
      params.push(timeRange.from, timeRange.to);
    }

    query += ` ORDER BY timestamp DESC LIMIT 100`;

    return await executeQuery<StreamAnalytics>(query, params);
  }

  // Log activity
  private static async logActivity(
    userId: string,
    action: string,
    resourceType: string,
    resourceId: string,
    details: any
  ): Promise<void> {
    const query = `
      INSERT INTO activity_logs (user_id, action, resource_type, resource_id, details)
      VALUES ($1, $2, $3, $4, $5)
    `;
    
    await executeQuery(query, [userId, action, resourceType, resourceId, JSON.stringify(details)]);
  }
}
