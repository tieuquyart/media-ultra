import { RequestHandler } from "express";
import { ingestService, IngestConfig } from "../services/ingestService.js";
import { StreamService } from "../services/streamService.js";
import { DatabaseError } from "../db.js";
import { z } from "zod";

// Validation schemas
const StartIngestSchema = z.object({
  streamId: z.string().uuid("Valid stream ID is required"),
  sourceUrl: z.string().url("Valid source URL is required"),
  protocol: z.enum(['rtsp', 'rtmp', 'hls', 'webrtc']),
  outputFormats: z.array(z.object({
    format: z.enum(['hls', 'dash', 'rtmp']),
    resolution: z.string(),
    bitrate: z.number().min(100).max(50000),
    outputPath: z.string()
  })).min(1, "At least one output format is required")
});

const StopIngestSchema = z.object({
  streamId: z.string().uuid("Valid stream ID is required")
});

// Start stream ingestion
export const startStreamIngest: RequestHandler = async (req, res) => {
  try {
    const validationResult = StartIngestSchema.safeParse(req.body);
    
    if (!validationResult.success) {
      return res.status(400).json({ 
        success: false, 
        error: 'Validation failed', 
        details: validationResult.error.errors 
      });
    }
    
    const config: IngestConfig = validationResult.data;
    
    // Verify stream exists in database
    const stream = await StreamService.getStreamById(config.streamId);
    if (!stream) {
      return res.status(404).json({ success: false, error: 'Stream not found' });
    }
    
    // Check if stream is already active
    if (ingestService.isStreamActive(config.streamId)) {
      return res.status(409).json({ 
        success: false, 
        error: 'Stream is already active' 
      });
    }
    
    const success = await ingestService.startIngest(config);
    
    if (success) {
      res.json({ 
        success: true, 
        message: 'Stream ingestion started successfully',
        data: { streamId: config.streamId }
      });
    } else {
      res.status(500).json({ 
        success: false, 
        error: 'Failed to start stream ingestion' 
      });
    }
    
  } catch (error) {
    console.error('Start ingest error:', error);
    res.status(500).json({ 
      success: false, 
      error: error instanceof DatabaseError ? error.message : 'Internal server error' 
    });
  }
};

// Stop stream ingestion
export const stopStreamIngest: RequestHandler = async (req, res) => {
  try {
    const validationResult = StopIngestSchema.safeParse(req.body);
    
    if (!validationResult.success) {
      return res.status(400).json({ 
        success: false, 
        error: 'Validation failed', 
        details: validationResult.error.errors 
      });
    }
    
    const { streamId } = validationResult.data;
    
    // Check if stream is active
    if (!ingestService.isStreamActive(streamId)) {
      return res.status(404).json({ 
        success: false, 
        error: 'Stream is not currently active' 
      });
    }
    
    const success = await ingestService.stopIngest(streamId);
    
    if (success) {
      res.json({ 
        success: true, 
        message: 'Stream ingestion stopped successfully',
        data: { streamId }
      });
    } else {
      res.status(500).json({ 
        success: false, 
        error: 'Failed to stop stream ingestion' 
      });
    }
    
  } catch (error) {
    console.error('Stop ingest error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Internal server error' 
    });
  }
};

// Restart stream ingestion
export const restartStreamIngest: RequestHandler = async (req, res) => {
  try {
    const validationResult = StartIngestSchema.safeParse(req.body);
    
    if (!validationResult.success) {
      return res.status(400).json({ 
        success: false, 
        error: 'Validation failed', 
        details: validationResult.error.errors 
      });
    }
    
    const config: IngestConfig = validationResult.data;
    
    const success = await ingestService.restartIngest(config);
    
    if (success) {
      res.json({ 
        success: true, 
        message: 'Stream ingestion restarted successfully',
        data: { streamId: config.streamId }
      });
    } else {
      res.status(500).json({ 
        success: false, 
        error: 'Failed to restart stream ingestion' 
      });
    }
    
  } catch (error) {
    console.error('Restart ingest error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Internal server error' 
    });
  }
};

// Get stream metrics
export const getStreamMetrics: RequestHandler = async (req, res) => {
  try {
    const { streamId } = req.params;
    
    if (!streamId) {
      return res.status(400).json({ success: false, error: 'Stream ID is required' });
    }
    
    const metrics = ingestService.getStreamMetrics(streamId);
    
    if (!metrics) {
      return res.status(404).json({ 
        success: false, 
        error: 'No metrics available for this stream' 
      });
    }
    
    res.json({ success: true, data: metrics });
    
  } catch (error) {
    console.error('Get stream metrics error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Internal server error' 
    });
  }
};

// Get all active streams
export const getActiveStreams: RequestHandler = async (req, res) => {
  try {
    const activeStreams = ingestService.getActiveStreams();
    
    // Get detailed information for each active stream
    const streamDetails = await Promise.all(
      activeStreams.map(async (streamId) => {
        const stream = await StreamService.getStreamById(streamId);
        const metrics = ingestService.getStreamMetrics(streamId);
        
        return {
          streamId,
          stream,
          metrics,
          isActive: true
        };
      })
    );
    
    res.json({ 
      success: true, 
      data: {
        count: activeStreams.length,
        streams: streamDetails
      }
    });
    
  } catch (error) {
    console.error('Get active streams error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Internal server error' 
    });
  }
};

// Health check for all streams
export const healthCheckStreams: RequestHandler = async (req, res) => {
  try {
    const healthResults = await ingestService.healthCheck();
    
    const summary = {
      total: healthResults.length,
      healthy: healthResults.filter(r => r.healthy).length,
      unhealthy: healthResults.filter(r => !r.healthy).length
    };
    
    res.json({ 
      success: true, 
      data: {
        summary,
        streams: healthResults
      }
    });
    
  } catch (error) {
    console.error('Health check error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Internal server error' 
    });
  }
};

// Auto-start streams that should be live
export const autoStartStreams: RequestHandler = async (req, res) => {
  try {
    // Get all streams that should be live but aren't active
    const streams = await StreamService.getAllStreams({ status: 'live' });
    const activeStreamIds = ingestService.getActiveStreams();
    
    const streamsToStart = streams.filter(stream => 
      !activeStreamIds.includes(stream.id)
    );
    
    const results = [];
    
    for (const stream of streamsToStart) {
      try {
        const config: IngestConfig = {
          streamId: stream.id,
          sourceUrl: stream.source_url,
          protocol: stream.protocol as any,
          outputFormats: [
            {
              format: 'hls',
              resolution: stream.resolution,
              bitrate: stream.bitrate_kbps,
              outputPath: `/streams/${stream.id}/playlist.m3u8`
            }
          ]
        };
        
        const success = await ingestService.startIngest(config);
        
        results.push({
          streamId: stream.id,
          name: stream.name,
          success,
          error: success ? null : 'Failed to start'
        });
        
      } catch (error) {
        results.push({
          streamId: stream.id,
          name: stream.name,
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    }
    
    res.json({ 
      success: true, 
      message: `Attempted to start ${streamsToStart.length} streams`,
      data: results
    });
    
  } catch (error) {
    console.error('Auto-start streams error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Internal server error' 
    });
  }
};

// Get ingest service status
export const getIngestStatus: RequestHandler = async (req, res) => {
  try {
    const activeStreams = ingestService.getActiveStreams();
    const healthResults = await ingestService.healthCheck();
    
    const status = {
      service: 'running',
      activeStreams: activeStreams.length,
      healthyStreams: healthResults.filter(r => r.healthy).length,
      unhealthyStreams: healthResults.filter(r => !r.healthy).length,
      uptime: process.uptime(),
      memoryUsage: process.memoryUsage(),
      timestamp: new Date()
    };
    
    res.json({ success: true, data: status });
    
  } catch (error) {
    console.error('Get ingest status error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Internal server error' 
    });
  }
};
