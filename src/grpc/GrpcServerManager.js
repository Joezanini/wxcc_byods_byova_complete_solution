/**
 * gRPC Server Manager for BYoVA
 * Manages gRPC server lifecycle and integration with Express server
 */

const GrpcServer = require('./GrpcServer');
const { config } = require('../config/config');

class GrpcServerManager {
  constructor() {
    this.grpcServer = null;
    this.isInitialized = false;
    this.isRunning = false;
    this.expressApp = null;
    this.port = config.grpc.port;
    this.host = config.grpc.host;
  }

  /**
   * Initialize gRPC server
   * @param {Object} expressApp - Express application instance (optional)
   * @returns {Promise<void>}
   */
  async initialize(expressApp = null) {
    try {
      console.log('[GrpcServerManager] Initializing gRPC server manager...');

      this.expressApp = expressApp;
      this.grpcServer = new GrpcServer();

      await this.grpcServer.initialize();
      this.isInitialized = true;

      console.log('[GrpcServerManager] ✅ gRPC server manager initialized successfully');
    } catch (error) {
      console.error('[GrpcServerManager] ❌ Failed to initialize gRPC server manager:', error);
      throw error;
    }
  }

  /**
   * Start gRPC server
   * @returns {Promise<void>}
   */
  async start() {
    try {
      if (!this.isInitialized) {
        throw new Error('gRPC server manager not initialized');
      }

      console.log(`[GrpcServerManager] Starting gRPC server on ${this.host}:${this.port}...`);

      await this.grpcServer.start(this.port, this.host);
      this.isRunning = true;

      console.log(`[GrpcServerManager] ✅ gRPC server started successfully on ${this.host}:${this.port}`);

      // Add Express routes for gRPC server management if Express app is available
      if (this.expressApp) {
        this.addExpressRoutes();
      }

    } catch (error) {
      console.error('[GrpcServerManager] ❌ Failed to start gRPC server:', error);
      throw error;
    }
  }

  /**
   * Stop gRPC server
   * @returns {Promise<void>}
   */
  async stop() {
    try {
      if (!this.isRunning) {
        console.log('[GrpcServerManager] gRPC server is not running');
        return;
      }

      console.log('[GrpcServerManager] Stopping gRPC server...');

      await this.grpcServer.stop();
      this.isRunning = false;

      console.log('[GrpcServerManager] ✅ gRPC server stopped successfully');
    } catch (error) {
      console.error('[GrpcServerManager] ❌ Failed to stop gRPC server:', error);
      throw error;
    }
  }

  /**
   * Restart gRPC server
   * @returns {Promise<void>}
   */
  async restart() {
    try {
      console.log('[GrpcServerManager] Restarting gRPC server...');

      if (this.isRunning) {
        await this.stop();
      }

      await this.start();

      console.log('[GrpcServerManager] ✅ gRPC server restarted successfully');
    } catch (error) {
      console.error('[GrpcServerManager] ❌ Failed to restart gRPC server:', error);
      throw error;
    }
  }

  /**
   * Add Express routes for gRPC server management
   */
  addExpressRoutes() {
    if (!this.expressApp) {
      return;
    }

    console.log('[GrpcServerManager] Adding Express routes for gRPC server management...');

    // gRPC server status endpoint
    this.expressApp.get('/api/grpc/status', (req, res) => {
      try {
        const status = this.getStatus();
        res.json({
          success: true,
          data: status
        });
      } catch (error) {
        console.error('[GrpcServerManager] Error getting gRPC status:', error);
        res.status(500).json({
          success: false,
          error: 'Failed to get gRPC server status'
        });
      }
    });

    // gRPC server health endpoint
    this.expressApp.get('/api/grpc/health', (req, res) => {
      try {
        const healthStats = this.getHealthStats();
        res.json({
          success: true,
          data: healthStats
        });
      } catch (error) {
        console.error('[GrpcServerManager] Error getting gRPC health:', error);
        res.status(500).json({
          success: false,
          error: 'Failed to get gRPC server health'
        });
      }
    });

    // Voice VA service statistics endpoint
    this.expressApp.get('/api/grpc/voice-va/stats', (req, res) => {
      try {
        const stats = this.getVoiceVAStats();
        res.json({
          success: true,
          data: stats
        });
      } catch (error) {
        console.error('[GrpcServerManager] Error getting Voice VA stats:', error);
        res.status(500).json({
          success: false,
          error: 'Failed to get Voice VA service statistics'
        });
      }
    });

    // Advanced features statistics endpoint
    this.expressApp.get('/api/grpc/advanced/stats', (req, res) => {
      try {
        const stats = this.getAdvancedStats();
        res.json({
          success: true,
          data: stats
        });
      } catch (error) {
        console.error('[GrpcServerManager] Error getting advanced stats:', error);
        res.status(500).json({
          success: false,
          error: 'Failed to get advanced features statistics'
        });
      }
    });

    // gRPC server restart endpoint
    this.expressApp.post('/api/grpc/restart', async (req, res) => {
      try {
        await this.restart();
        res.json({
          success: true,
          message: 'gRPC server restarted successfully'
        });
      } catch (error) {
        console.error('[GrpcServerManager] Error restarting gRPC server:', error);
        res.status(500).json({
          success: false,
          error: 'Failed to restart gRPC server'
        });
      }
    });

    // Clear JWT cache endpoint
    this.expressApp.post('/api/grpc/clear-jwt-cache', (req, res) => {
      try {
        this.clearJWTCache();
        res.json({
          success: true,
          message: 'JWT cache cleared successfully'
        });
      } catch (error) {
        console.error('[GrpcServerManager] Error clearing JWT cache:', error);
        res.status(500).json({
          success: false,
          error: 'Failed to clear JWT cache'
        });
      }
    });

    // WAV file management endpoints
    this.expressApp.get('/api/grpc/wav/files', (req, res) => {
      try {
        const voiceVAService = this.grpcServer.getVoiceVAService();
        const files = voiceVAService.getAvailableWAVFiles();
        res.json({
          success: true,
          data: {
            files,
            count: files.length
          }
        });
      } catch (error) {
        console.error('[GrpcServerManager] Error getting WAV files:', error);
        res.status(500).json({
          success: false,
          error: 'Failed to get available WAV files'
        });
      }
    });

    this.expressApp.get('/api/grpc/wav/files/:fileName', (req, res) => {
      try {
        const { fileName } = req.params;
        const voiceVAService = this.grpcServer.getVoiceVAService();
        const metadata = voiceVAService.getWAVFileMetadata(fileName);

        if (!metadata) {
          return res.status(404).json({
            success: false,
            error: 'WAV file not found'
          });
        }

        res.json({
          success: true,
          data: metadata
        });
      } catch (error) {
        console.error('[GrpcServerManager] Error getting WAV file metadata:', error);
        res.status(500).json({
          success: false,
          error: 'Failed to get WAV file metadata'
        });
      }
    });

    this.expressApp.post('/api/grpc/wav/play/:conversationId/:fileName', (req, res) => {
      try {
        const { conversationId, fileName } = req.params;
        const options = req.body || {};

        const voiceVAService = this.grpcServer.getVoiceVAService();
        const success = voiceVAService.playWAVFile(conversationId, fileName, options);

        res.json({
          success,
          message: success ? 'WAV file queued for playback' : 'Failed to queue WAV file',
          data: {
            conversationId,
            fileName,
            options
          }
        });
      } catch (error) {
        console.error('[GrpcServerManager] Error playing WAV file:', error);
        res.status(500).json({
          success: false,
          error: 'Failed to play WAV file'
        });
      }
    });

    this.expressApp.post('/api/grpc/wav/play-immediately/:conversationId/:fileName', (req, res) => {
      try {
        const { conversationId, fileName } = req.params;
        const options = req.body || {};

        const voiceVAService = this.grpcServer.getVoiceVAService();
        const success = voiceVAService.playWAVFileImmediately(conversationId, fileName, options);

        res.json({
          success,
          message: success ? 'WAV file playing immediately' : 'Failed to play WAV file immediately',
          data: {
            conversationId,
            fileName,
            options
          }
        });
      } catch (error) {
        console.error('[GrpcServerManager] Error playing WAV file immediately:', error);
        res.status(500).json({
          success: false,
          error: 'Failed to play WAV file immediately'
        });
      }
    });

    this.expressApp.post('/api/grpc/wav/stop/:conversationId', (req, res) => {
      try {
        const { conversationId } = req.params;

        const voiceVAService = this.grpcServer.getVoiceVAService();
        voiceVAService.stopWAVPlayback(conversationId);

        res.json({
          success: true,
          message: 'WAV playback stopped',
          data: {
            conversationId
          }
        });
      } catch (error) {
        console.error('[GrpcServerManager] Error stopping WAV playback:', error);
        res.status(500).json({
          success: false,
          error: 'Failed to stop WAV playback'
        });
      }
    });

    this.expressApp.get('/api/grpc/wav/status/:conversationId', (req, res) => {
      try {
        const { conversationId } = req.params;

        const voiceVAService = this.grpcServer.getVoiceVAService();
        const status = voiceVAService.getWAVPlaybackStatus(conversationId);

        res.json({
          success: true,
          data: status
        });
      } catch (error) {
        console.error('[GrpcServerManager] Error getting WAV playback status:', error);
        res.status(500).json({
          success: false,
          error: 'Failed to get WAV playback status'
        });
      }
    });

    this.expressApp.post('/api/grpc/wav/refresh', (req, res) => {
      try {
        const voiceVAService = this.grpcServer.getVoiceVAService();
        voiceVAService.refreshWAVFiles();

        res.json({
          success: true,
          message: 'WAV files refreshed successfully'
        });
      } catch (error) {
        console.error('[GrpcServerManager] Error refreshing WAV files:', error);
        res.status(500).json({
          success: false,
          error: 'Failed to refresh WAV files'
        });
      }
    });

    console.log('[GrpcServerManager] ✅ Express routes added for gRPC server management');
  }

  /**
   * Get gRPC server status
   * @returns {Object} - Server status
   */
  getStatus() {
    if (!this.grpcServer) {
      return {
        isInitialized: false,
        isRunning: false,
        error: 'gRPC server not initialized'
      };
    }

    return {
      isInitialized: this.isInitialized,
      isRunning: this.isRunning,
      port: this.port,
      host: this.host,
      ...this.grpcServer.getStatus()
    };
  }

  /**
   * Get gRPC server health statistics
   * @returns {Object} - Health statistics
   */
  getHealthStats() {
    if (!this.grpcServer) {
      return {
        error: 'gRPC server not initialized'
      };
    }

    return this.grpcServer.getHealthStats();
  }

  /**
   * Get Voice VA service statistics
   * @returns {Object} - Voice VA statistics
   */
  getVoiceVAStats() {
    if (!this.grpcServer) {
      return {
        error: 'gRPC server not initialized'
      };
    }

    return this.grpcServer.getVoiceVAStats();
  }

  /**
   * Get advanced features statistics
   * @returns {Object} - Advanced statistics
   */
  getAdvancedStats() {
    if (!this.grpcServer) {
      return {
        error: 'gRPC server not initialized'
      };
    }

    return this.grpcServer.voiceVAService.getAdvancedStats();
  }

  /**
   * Clear JWT cache
   */
  clearJWTCache() {
    if (!this.grpcServer) {
      throw new Error('gRPC server not initialized');
    }

    this.grpcServer.clearJWTCache();
  }

  /**
   * Get gRPC server instance
   * @returns {GrpcServer|null} - gRPC server instance
   */
  getGrpcServer() {
    return this.grpcServer;
  }

  /**
   * Check if gRPC server is running
   * @returns {boolean} - Whether server is running
   */
  isServerRunning() {
    return this.isRunning;
  }

  /**
   * Check if gRPC server is initialized
   * @returns {boolean} - Whether server is initialized
   */
  isServerInitialized() {
    return this.isInitialized;
  }

  /**
   * Get server configuration
   * @returns {Object} - Server configuration
   */
  getConfiguration() {
    return {
      port: this.port,
      host: this.host,
      grpc: config.grpc,
      voiceVA: config.voiceVA
    };
  }

  /**
   * Destroy gRPC server manager and cleanup resources
   */
  destroy() {
    try {
      if (this.grpcServer) {
        this.grpcServer.destroy();
        this.grpcServer = null;
      }

      this.isInitialized = false;
      this.isRunning = false;
      this.expressApp = null;

      console.log('[GrpcServerManager] gRPC server manager destroyed');
    } catch (error) {
      console.error('[GrpcServerManager] Error destroying gRPC server manager:', error);
    }
  }
}

module.exports = GrpcServerManager;
