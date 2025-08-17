import { Pool } from 'pg';
import { z } from 'zod';

// Database connection configuration
const connectionString = process.env.DATABASE_URL || 
  'postgresql://neondb_owner:npg_YuZ4s5bQfepL@ep-long-sunset-adcs5h53-pooler.c-2.us-east-1.aws.neon.tech/neondb?channel_binding=require&sslmode=require';

export const db = new Pool({
  connectionString,
  ssl: { rejectUnauthorized: false }
});

// Database schemas
export const UserSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  email: z.string().email(),
  role: z.enum(['admin', 'moderator', 'viewer']),
  status: z.enum(['active', 'inactive', 'suspended']),
  created_at: z.date(),
  updated_at: z.date(),
  last_login: z.date().nullable()
});

export const StreamSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  description: z.string().nullable(),
  source_url: z.string(),
  protocol: z.enum(['rtsp', 'rtmp', 'hls', 'webrtc']),
  status: z.enum(['live', 'offline', 'error', 'processing']),
  resolution: z.string(),
  bitrate_kbps: z.number(),
  created_by: z.string().uuid().nullable(),
  created_at: z.date(),
  updated_at: z.date(),
  last_activity: z.date().nullable()
});

export const StreamAnalyticsSchema = z.object({
  id: z.string().uuid(),
  stream_id: z.string().uuid(),
  timestamp: z.date(),
  viewer_count: z.number(),
  bandwidth_mbps: z.number().nullable(),
  error_count: z.number(),
  uptime_seconds: z.number()
});

export type User = z.infer<typeof UserSchema>;
export type Stream = z.infer<typeof StreamSchema>;
export type StreamAnalytics = z.infer<typeof StreamAnalyticsSchema>;

// Database utilities
export class DatabaseError extends Error {
  constructor(message: string, public cause?: unknown) {
    super(message);
    this.name = 'DatabaseError';
  }
}

export async function executeQuery<T>(
  query: string, 
  params: any[] = []
): Promise<T[]> {
  try {
    const result = await db.query(query, params);
    return result.rows;
  } catch (error) {
    console.error('Database query error:', error);
    throw new DatabaseError('Database query failed', error);
  }
}

export async function executeTransaction<T>(
  queries: Array<{ query: string; params: any[] }>
): Promise<T[][]> {
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    const results: T[][] = [];
    
    for (const { query, params } of queries) {
      const result = await client.query(query, params);
      results.push(result.rows);
    }
    
    await client.query('COMMIT');
    return results;
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Database transaction error:', error);
    throw new DatabaseError('Database transaction failed', error);
  } finally {
    client.release();
  }
}

// Initialize database connection
export async function initializeDatabase() {
  try {
    await db.query('SELECT 1');
    console.log('✅ Database connected successfully');
  } catch (error) {
    console.error('❌ Database connection failed:', error);
    throw new DatabaseError('Failed to connect to database', error);
  }
}
