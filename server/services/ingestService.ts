import ffmpeg from 'fluent-ffmpeg';
import { spawn, ChildProcess } from 'child_process';
import { EventEmitter } from 'events';
import { StreamService } from './streamService.js';
import path from 'path';
import fs from 'fs';

export interface IngestConfig {
  streamId: string;
  sourceUrl: string;
  protocol: 'rtsp' | 'rtmp' | 'hls' | 'webrtc';
  outputFormats: Array<{
    format: 'hls' | 'dash' | 'rtmp';
    resolution: string;
    bitrate: number;
    outputPath: string;
  }>;
}

export interface StreamMetrics {
  fps: number;
  bitrate: number;
  resolution: string;
  timestamp: Date;
  errors: string[];
}

export class IngestService extends EventEmitter {
  private activeStreams: Map<string, ChildProcess> = new Map();
  private streamMetrics: Map<string, StreamMetrics> = new Map();
  private outputDirectory: string;

  constructor() {
    super();
    this.outputDirectory = path.join(process.cwd(), 'public', 'streams');
    this.ensureOutputDirectory();
  }

  private ensureOutputDirectory(): void {
    if (!fs.existsSync(this.outputDirectory)) {
      fs.mkdirSync(this.outputDirectory, { recursive: true });
      console.log(`📁 Created output directory: ${this.outputDirectory}`);
    }
  }

  // Start ingesting a stream
  async startIngest(config: IngestConfig): Promise<boolean> {
    try {
      if (this.activeStreams.has(config.streamId)) {
        console.log(`⚠️ Stream ${config.streamId} is already active`);
        return false;
      }

      console.log(`🚀 Starting ingest for stream ${config.streamId}`);
      
      // Update stream status to processing
      await StreamService.updateStream(config.streamId, { status: 'processing' });

      // Validate source
      const isSourceValid = await this.validateSource(config.sourceUrl);
      if (!isSourceValid) {
        await StreamService.updateStream(config.streamId, { status: 'error' });
        throw new Error('Invalid or unreachable source URL');
      }

      // Start FFmpeg process for each output format
      for (const outputConfig of config.outputFormats) {
        const success = await this.startFFmpegProcess(config, outputConfig);
        if (!success) {
          throw new Error(`Failed to start FFmpeg process for ${outputConfig.format}`);
        }
      }

      // Update stream status to live
      await StreamService.updateStream(config.streamId, { status: 'live' });
      
      // Start metrics collection
      this.startMetricsCollection(config.streamId);

      this.emit('streamStarted', config.streamId);
      return true;

    } catch (error) {
      console.error(`❌ Failed to start ingest for stream ${config.streamId}:`, error);
      await StreamService.updateStream(config.streamId, { status: 'error' });
      this.emit('streamError', config.streamId, error);
      return false;
    }
  }

  // Stop ingesting a stream
  async stopIngest(streamId: string): Promise<boolean> {
    try {
      console.log(`🛑 Stopping ingest for stream ${streamId}`);

      const process = this.activeStreams.get(streamId);
      if (process) {
        process.kill('SIGTERM');
        this.activeStreams.delete(streamId);
      }

      // Clean up output files
      await this.cleanupStreamFiles(streamId);

      // Update stream status
      await StreamService.updateStream(streamId, { status: 'offline' });

      // Stop metrics collection
      this.streamMetrics.delete(streamId);

      this.emit('streamStopped', streamId);
      return true;

    } catch (error) {
      console.error(`❌ Failed to stop ingest for stream ${streamId}:`, error);
      return false;
    }
  }

  // Validate if source URL is reachable
  private async validateSource(sourceUrl: string): Promise<boolean> {
    return new Promise((resolve) => {
      const timeout = setTimeout(() => {
        resolve(false);
      }, 10000); // 10 second timeout

      const ffprobe = spawn('ffprobe', [
        '-v', 'quiet',
        '-print_format', 'json',
        '-show_streams',
        sourceUrl
      ]);

      ffprobe.on('close', (code) => {
        clearTimeout(timeout);
        resolve(code === 0);
      });

      ffprobe.on('error', () => {
        clearTimeout(timeout);
        resolve(false);
      });
    });
  }

  // Start FFmpeg process for transcoding
  private async startFFmpegProcess(
    config: IngestConfig,
    outputConfig: IngestConfig['outputFormats'][0]
  ): Promise<boolean> {
    return new Promise((resolve) => {
      const outputDir = path.join(this.outputDirectory, config.streamId);
      if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
      }

      const args = this.buildFFmpegArgs(config, outputConfig, outputDir);
      
      console.log(`🔧 Starting FFmpeg with args:`, args.join(' '));

      const ffmpegProcess = spawn('ffmpeg', args);
      
      // Store the process
      this.activeStreams.set(`${config.streamId}_${outputConfig.format}`, ffmpegProcess);

      let hasStarted = false;

      ffmpegProcess.stdout?.on('data', (data) => {
        const output = data.toString();
        this.parseFFmpegOutput(config.streamId, output);
      });

      ffmpegProcess.stderr?.on('data', (data) => {
        const output = data.toString();
        console.log(`FFmpeg [${config.streamId}]:`, output);
        
        // Check if stream has started successfully
        if (!hasStarted && (output.includes('muxer_ts_offset') || output.includes('frame='))) {
          hasStarted = true;
          resolve(true);
        }
        
        this.parseFFmpegOutput(config.streamId, output);
      });

      ffmpegProcess.on('close', (code) => {
        console.log(`FFmpeg process for ${config.streamId} exited with code ${code}`);
        this.activeStreams.delete(`${config.streamId}_${outputConfig.format}`);
        
        if (code !== 0 && code !== null) {
          this.emit('streamError', config.streamId, new Error(`FFmpeg exited with code ${code}`));
        }
      });

      ffmpegProcess.on('error', (error) => {
        console.error(`FFmpeg process error for ${config.streamId}:`, error);
        this.emit('streamError', config.streamId, error);
        if (!hasStarted) {
          resolve(false);
        }
      });

      // Timeout if process doesn't start within 30 seconds
      setTimeout(() => {
        if (!hasStarted) {
          ffmpegProcess.kill('SIGTERM');
          resolve(false);
        }
      }, 30000);
    });
  }

  // Build FFmpeg arguments based on configuration
  private buildFFmpegArgs(
    config: IngestConfig,
    outputConfig: IngestConfig['outputFormats'][0],
    outputDir: string
  ): string[] {
    const args = [
      '-i', config.sourceUrl,
      '-c:v', 'libx264',
      '-preset', 'veryfast',
      '-tune', 'zerolatency',
      '-c:a', 'aac',
      '-f', outputConfig.format
    ];

    // Add resolution scaling if needed
    if (outputConfig.resolution !== 'original') {
      const [width, height] = outputConfig.resolution.split('x');
      args.push('-vf', `scale=${width}:${height}`);
    }

    // Add bitrate settings
    args.push('-b:v', `${outputConfig.bitrate}k`);
    args.push('-maxrate', `${outputConfig.bitrate * 1.2}k`);
    args.push('-bufsize', `${outputConfig.bitrate * 2}k`);

    // Format-specific settings
    switch (outputConfig.format) {
      case 'hls':
        args.push(
          '-hls_time', '6',
          '-hls_list_size', '10',
          '-hls_flags', 'delete_segments',
          '-hls_segment_filename', path.join(outputDir, 'segment_%03d.ts'),
          path.join(outputDir, 'playlist.m3u8')
        );
        break;
      
      case 'dash':
        args.push(
          '-seg_duration', '6',
          '-f', 'dash',
          path.join(outputDir, 'manifest.mpd')
        );
        break;

      case 'rtmp':
        args.push(outputConfig.outputPath);
        break;
    }

    // Add logging and error handling
    args.push('-loglevel', 'info');
    args.push('-stats');

    return args;
  }

  // Parse FFmpeg output for metrics
  private parseFFmpegOutput(streamId: string, output: string): void {
    const current = this.streamMetrics.get(streamId) || {
      fps: 0,
      bitrate: 0,
      resolution: '',
      timestamp: new Date(),
      errors: []
    };

    // Parse FPS
    const fpsMatch = output.match(/fps=\s*(\d+(?:\.\d+)?)/);
    if (fpsMatch) {
      current.fps = parseFloat(fpsMatch[1]);
    }

    // Parse bitrate
    const bitrateMatch = output.match(/bitrate=\s*(\d+(?:\.\d+)?)kbits\/s/);
    if (bitrateMatch) {
      current.bitrate = parseFloat(bitrateMatch[1]);
    }

    // Parse resolution
    const resolutionMatch = output.match(/(\d+x\d+)/);
    if (resolutionMatch) {
      current.resolution = resolutionMatch[1];
    }

    // Check for errors
    if (output.includes('error') || output.includes('Error') || output.includes('ERROR')) {
      current.errors.push(output.trim());
    }

    current.timestamp = new Date();
    this.streamMetrics.set(streamId, current);

    // Emit metrics update
    this.emit('metricsUpdate', streamId, current);
  }

  // Start collecting metrics for a stream
  private startMetricsCollection(streamId: string): void {
    const interval = setInterval(async () => {
      const metrics = this.streamMetrics.get(streamId);
      if (metrics && this.activeStreams.has(streamId)) {
        // Record analytics to database
        await StreamService.recordAnalytics(streamId, {
          viewer_count: 0, // This would come from other sources
          bandwidth_mbps: metrics.bitrate / 1000,
          error_count: metrics.errors.length,
          uptime_seconds: Math.floor((Date.now() - metrics.timestamp.getTime()) / 1000)
        });
      } else {
        clearInterval(interval);
      }
    }, 30000); // Record every 30 seconds
  }

  // Clean up stream files
  private async cleanupStreamFiles(streamId: string): Promise<void> {
    const streamDir = path.join(this.outputDirectory, streamId);
    
    if (fs.existsSync(streamDir)) {
      try {
        fs.rmSync(streamDir, { recursive: true, force: true });
        console.log(`🧹 Cleaned up files for stream ${streamId}`);
      } catch (error) {
        console.error(`Failed to clean up files for stream ${streamId}:`, error);
      }
    }
  }

  // Get current metrics for a stream
  getStreamMetrics(streamId: string): StreamMetrics | null {
    return this.streamMetrics.get(streamId) || null;
  }

  // Get all active streams
  getActiveStreams(): string[] {
    return Array.from(this.activeStreams.keys());
  }

  // Check if stream is active
  isStreamActive(streamId: string): boolean {
    return this.activeStreams.has(streamId);
  }

  // Restart a stream
  async restartIngest(config: IngestConfig): Promise<boolean> {
    await this.stopIngest(config.streamId);
    await new Promise(resolve => setTimeout(resolve, 2000)); // Wait 2 seconds
    return await this.startIngest(config);
  }

  // Health check for all active streams
  async healthCheck(): Promise<{ streamId: string; healthy: boolean; metrics?: StreamMetrics }[]> {
    const results = [];
    
    for (const streamId of this.activeStreams.keys()) {
      const metrics = this.streamMetrics.get(streamId);
      const healthy = metrics ? 
        (Date.now() - metrics.timestamp.getTime() < 60000) && // Updated within last minute
        metrics.errors.length < 5 : // Less than 5 errors
        false;
      
      results.push({
        streamId,
        healthy,
        metrics: metrics || undefined
      });
    }
    
    return results;
  }
}

// Global ingest service instance
export const ingestService = new IngestService();

// Handle graceful shutdown
process.on('SIGTERM', async () => {
  console.log('🛑 Shutting down ingest service...');
  const activeStreams = ingestService.getActiveStreams();
  
  for (const streamId of activeStreams) {
    await ingestService.stopIngest(streamId);
  }
  
  process.exit(0);
});
