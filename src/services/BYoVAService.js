/**
 * BYoVA Service
 * Handles gRPC Voice Virtual Agent functionality
 */

const GrpcServerManager = require('../grpc/GrpcServerManager');
const sharedDataManager = require('../shared/SharedDataManager');

class BYoVAService {
  constructor() {
    this.grpcServerManager = null;
    this.port = process.env.GRPC_PORT || 8086;
    this.host = process.env.GRPC_HOST || '0.0.0.0';
    this.isInitialized = false;
    this.isRunning = false;
  }

  /**
   * Initialize BYoVA service
   */
  async initialize() {
    try {
      console.log('[BYoVAService] Initializing BYoVA service...');

      // Create gRPC server manager
      this.grpcServerManager = new GrpcServerManager();

      // Initialize gRPC server
      await this.grpcServerManager.initialize();

      this.isInitialized = true;
      console.log('[BYoVAService] ✅ BYoVA service initialized successfully');
    } catch (error) {
      console.error('[BYoVAService] ❌ Failed to initialize BYoVA service:', error);
      throw error;
    }
  }

  /**
   * Start BYoVA service
   */
  async start() {
    try {
      if (!this.isInitialized) {
        throw new Error('BYoVA service not initialized');
      }

      console.log(`[BYoVAService] Starting BYoVA service on ${this.host}:${this.port}...`);

      // Start gRPC server
      await this.grpcServerManager.start();

      this.isRunning = true;
      console.log(`[BYoVAService] ✅ BYoVA service started successfully on ${this.host}:${this.port}`);

      // Setup graceful shutdown
      this.setupGracefulShutdown();

    } catch (error) {
      console.error('[BYoVAService] ❌ Failed to start BYoVA service:', error);
      throw error;
    }
  }

  /**
   * Stop BYoVA service
   */
  async stop() {
    try {
      if (this.grpcServerManager) {
        await this.grpcServerManager.stop();
      }
      this.isRunning = false;
      console.log('[BYoVAService] ✅ BYoVA service stopped');
    } catch (error) {
      console.error('[BYoVAService] ❌ Failed to stop BYoVA service:', error);
      throw error;
    }
  }

  /**
   * Restart BYoVA service
   */
  async restart() {
    try {
      console.log('[BYoVAService] Restarting BYoVA service...');

      if (this.isRunning) {
        await this.stop();
      }

      await this.start();

      console.log('[BYoVAService] ✅ BYoVA service restarted successfully');
    } catch (error) {
      console.error('[BYoVAService] ❌ Failed to restart BYoVA service:', error);
      throw error;
    }
  }

  /**
   * Setup graceful shutdown
   */
  setupGracefulShutdown() {
    const shutdown = async () => {
      console.log('Shutting down BYoVA service gracefully...');
      await this.stop();
    };

    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);
  }

  /**
   * Get service status
   */
  getStatus() {
    if (!this.grpcServerManager) {
      return {
        isInitialized: false,
        isRunning: false,
        error: 'gRPC server manager not initialized'
      };
    }

    return {
      isInitialized: this.isInitialized,
      isRunning: this.isRunning,
      port: this.port,
      host: this.host,
      ...this.grpcServerManager.getStatus()
    };
  }

  /**
   * Get gRPC server health statistics
   */
  getHealthStats() {
    if (!this.grpcServerManager) {
      return { error: 'gRPC server manager not initialized' };
    }

    return this.grpcServerManager.getHealthStats();
  }

  /**
   * Get Voice VA service statistics
   */
  getVoiceVAStats() {
    if (!this.grpcServerManager) {
      return { error: 'gRPC server manager not initialized' };
    }

    return this.grpcServerManager.getVoiceVAStats();
  }

  /**
   * Get advanced features statistics
   */
  getAdvancedStats() {
    if (!this.grpcServerManager) {
      return { error: 'gRPC server manager not initialized' };
    }

    return this.grpcServerManager.getAdvancedStats();
  }

  /**
   * Clear JWT cache
   */
  clearJWTCache() {
    if (!this.grpcServerManager) {
      throw new Error('gRPC server manager not initialized');
    }

    this.grpcServerManager.clearJWTCache();
  }

  /**
   * Get gRPC server manager (for advanced operations)
   */
  getGrpcServerManager() {
    return this.grpcServerManager;
  }

  /**
   * Get gRPC server instance (for direct access)
   */
  getGrpcServer() {
    if (!this.grpcServerManager) {
      return null;
    }

    return this.grpcServerManager.getGrpcServer();
  }

  /**
   * Check if service is running
   */
  isServiceRunning() {
    return this.isRunning;
  }

  /**
   * Check if service is initialized
   */
  isServiceInitialized() {
    return this.isInitialized;
  }

  /**
   * Get service configuration
   */
  getConfiguration() {
    return {
      port: this.port,
      host: this.host,
      grpc: sharedDataManager.getConfig().grpc,
      voiceVA: sharedDataManager.getConfig().voiceVA
    };
  }

  /**
   * Destroy BYoVA service
   */
  destroy() {
    try {
      if (this.grpcServerManager) {
        this.grpcServerManager.destroy();
        this.grpcServerManager = null;
      }

      this.isInitialized = false;
      this.isRunning = false;

      console.log('[BYoVAService] BYoVA service destroyed');
    } catch (error) {
      console.error('[BYoVAService] Error destroying BYoVA service:', error);
    }
  }
}

module.exports = BYoVAService;
