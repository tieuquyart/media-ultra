import { RequestHandler } from "express";
import { StreamService, CreateStreamData, UpdateStreamData } from "../services/streamService.js";
import { DatabaseError } from "../db.js";
import { z } from "zod";

// Validation schemas
const CreateStreamSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  source_url: z.string().url("Valid URL is required"),
  protocol: z.enum(['rtsp', 'rtmp', 'hls', 'webrtc']),
  resolution: z.string().optional(),
  bitrate_kbps: z.number().min(100).max(50000).optional(),
  created_by: z.string().uuid("Valid user ID is required")
});

const UpdateStreamSchema = z.object({
  name: z.string().min(1).optional(),
  description: z.string().optional(),
  source_url: z.string().url().optional(),
  protocol: z.enum(['rtsp', 'rtmp', 'hls', 'webrtc']).optional(),
  status: z.enum(['live', 'offline', 'error', 'processing']).optional(),
  resolution: z.string().optional(),
  bitrate_kbps: z.number().min(100).max(50000).optional()
});

const RecordAnalyticsSchema = z.object({
  viewer_count: z.number().min(0),
  bandwidth_mbps: z.number().min(0).optional(),
  error_count: z.number().min(0).optional(),
  uptime_seconds: z.number().min(0).optional()
});

// Get all streams
export const getStreams: RequestHandler = async (req, res) => {
  try {
    const { status, protocol, search, created_by } = req.query;
    
    const streams = await StreamService.getAllStreams({
      status: status as string,
      protocol: protocol as string,
      search: search as string,
      created_by: created_by as string
    });
    
    res.json({ success: true, data: streams });
  } catch (error) {
    console.error('Get streams error:', error);
    res.status(500).json({ 
      success: false, 
      error: error instanceof DatabaseError ? error.message : 'Internal server error' 
    });
  }
};

// Get stream by ID
export const getStreamById: RequestHandler = async (req, res) => {
  try {
    const { id } = req.params;
    
    if (!id) {
      return res.status(400).json({ success: false, error: 'Stream ID is required' });
    }
    
    const stream = await StreamService.getStreamById(id);
    
    if (!stream) {
      return res.status(404).json({ success: false, error: 'Stream not found' });
    }
    
    res.json({ success: true, data: stream });
  } catch (error) {
    console.error('Get stream by ID error:', error);
    res.status(500).json({ 
      success: false, 
      error: error instanceof DatabaseError ? error.message : 'Internal server error' 
    });
  }
};

// Create new stream
export const createStream: RequestHandler = async (req, res) => {
  try {
    const validationResult = CreateStreamSchema.safeParse(req.body);
    
    if (!validationResult.success) {
      return res.status(400).json({ 
        success: false, 
        error: 'Validation failed', 
        details: validationResult.error.errors 
      });
    }
    
    const streamData: CreateStreamData = validationResult.data;
    const stream = await StreamService.createStream(streamData);
    
    res.status(201).json({ success: true, data: stream });
  } catch (error) {
    console.error('Create stream error:', error);
    res.status(500).json({ 
      success: false, 
      error: error instanceof DatabaseError ? error.message : 'Internal server error' 
    });
  }
};

// Update stream
export const updateStream: RequestHandler = async (req, res) => {
  try {
    const { id } = req.params;
    const { updated_by } = req.body;
    
    if (!id) {
      return res.status(400).json({ success: false, error: 'Stream ID is required' });
    }
    
    const validationResult = UpdateStreamSchema.safeParse(req.body);
    
    if (!validationResult.success) {
      return res.status(400).json({ 
        success: false, 
        error: 'Validation failed', 
        details: validationResult.error.errors 
      });
    }
    
    const streamData: UpdateStreamData = validationResult.data;
    const stream = await StreamService.updateStream(id, streamData, updated_by);
    
    res.json({ success: true, data: stream });
  } catch (error) {
    console.error('Update stream error:', error);
    if (error instanceof DatabaseError && error.message === 'Stream not found') {
      return res.status(404).json({ success: false, error: 'Stream not found' });
    }
    
    res.status(500).json({ 
      success: false, 
      error: error instanceof DatabaseError ? error.message : 'Internal server error' 
    });
  }
};

// Delete stream
export const deleteStream: RequestHandler = async (req, res) => {
  try {
    const { id } = req.params;
    const { deleted_by } = req.body;
    
    if (!id) {
      return res.status(400).json({ success: false, error: 'Stream ID is required' });
    }
    
    await StreamService.deleteStream(id, deleted_by);
    
    res.json({ success: true, message: 'Stream deleted successfully' });
  } catch (error) {
    console.error('Delete stream error:', error);
    res.status(500).json({ 
      success: false, 
      error: error instanceof DatabaseError ? error.message : 'Internal server error' 
    });
  }
};

// Toggle stream status (start/stop)
export const toggleStreamStatus: RequestHandler = async (req, res) => {
  try {
    const { id } = req.params;
    const { user_id } = req.body;
    
    if (!id) {
      return res.status(400).json({ success: false, error: 'Stream ID is required' });
    }
    
    const stream = await StreamService.toggleStreamStatus(id, user_id);
    
    res.json({ success: true, data: stream });
  } catch (error) {
    console.error('Toggle stream status error:', error);
    if (error instanceof DatabaseError && error.message === 'Stream not found') {
      return res.status(404).json({ success: false, error: 'Stream not found' });
    }
    
    res.status(500).json({ 
      success: false, 
      error: error instanceof DatabaseError ? error.message : 'Internal server error' 
    });
  }
};

// Record stream analytics
export const recordStreamAnalytics: RequestHandler = async (req, res) => {
  try {
    const { id } = req.params;
    
    if (!id) {
      return res.status(400).json({ success: false, error: 'Stream ID is required' });
    }
    
    const validationResult = RecordAnalyticsSchema.safeParse(req.body);
    
    if (!validationResult.success) {
      return res.status(400).json({ 
        success: false, 
        error: 'Validation failed', 
        details: validationResult.error.errors 
      });
    }
    
    await StreamService.recordAnalytics(id, validationResult.data);
    
    res.json({ success: true, message: 'Analytics recorded successfully' });
  } catch (error) {
    console.error('Record analytics error:', error);
    res.status(500).json({ 
      success: false, 
      error: error instanceof DatabaseError ? error.message : 'Internal server error' 
    });
  }
};

// Get stream statistics
export const getStreamStats: RequestHandler = async (req, res) => {
  try {
    const stats = await StreamService.getStreamStats();
    res.json({ success: true, data: stats });
  } catch (error) {
    console.error('Get stream stats error:', error);
    res.status(500).json({ 
      success: false, 
      error: error instanceof DatabaseError ? error.message : 'Internal server error' 
    });
  }
};

// Get analytics for a specific stream
export const getStreamAnalytics: RequestHandler = async (req, res) => {
  try {
    const { id } = req.params;
    const { from, to } = req.query;
    
    if (!id) {
      return res.status(400).json({ success: false, error: 'Stream ID is required' });
    }
    
    let timeRange;
    if (from && to) {
      timeRange = {
        from: new Date(from as string),
        to: new Date(to as string)
      };
    }
    
    const analytics = await StreamService.getStreamAnalytics(id, timeRange);
    
    res.json({ success: true, data: analytics });
  } catch (error) {
    console.error('Get stream analytics error:', error);
    res.status(500).json({ 
      success: false, 
      error: error instanceof DatabaseError ? error.message : 'Internal server error' 
    });
  }
};

// Bulk operations
export const bulkUpdateStreams: RequestHandler = async (req, res) => {
  try {
    const { stream_ids, updates, updated_by } = req.body;
    
    if (!Array.isArray(stream_ids) || stream_ids.length === 0) {
      return res.status(400).json({ success: false, error: 'Stream IDs array is required' });
    }
    
    const validationResult = UpdateStreamSchema.safeParse(updates);
    
    if (!validationResult.success) {
      return res.status(400).json({ 
        success: false, 
        error: 'Validation failed', 
        details: validationResult.error.errors 
      });
    }
    
    const results = [];
    for (const streamId of stream_ids) {
      try {
        const stream = await StreamService.updateStream(streamId, validationResult.data, updated_by);
        results.push({ id: streamId, success: true, data: stream });
      } catch (error) {
        results.push({ 
          id: streamId, 
          success: false, 
          error: error instanceof DatabaseError ? error.message : 'Update failed' 
        });
      }
    }
    
    res.json({ success: true, data: results });
  } catch (error) {
    console.error('Bulk update streams error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Internal server error' 
    });
  }
};
