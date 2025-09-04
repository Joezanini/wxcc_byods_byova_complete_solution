/**
 * gRPC Server for BYoVA Services
 * Handles Voice Virtual Agent and Health Check services
 */

const grpc = require('@grpc/grpc-js');
const ProtoLoader = require('../utils/protoLoader');
const JWTAuthenticationHandler = require('../services/JWTAuthenticationHandler');
const HealthCheckService = require('../services/HealthCheckService');
const VoiceVirtualAgentService = require('../services/VoiceVirtualAgentService');
const { config } = require('../config/config');

class GrpcServer {
  constructor() {
    this.server = null;
    this.protoLoader = new ProtoLoader();
    this.jwtHandler = new JWTAuthenticationHandler();
    this.healthService = new HealthCheckService();
    this.voiceVAService = new VoiceVirtualAgentService();
    this.services = {};
    this.isRunning = false;
  }

  /**
   * Initialize the gRPC server
   */
  async initialize() {
    try {
      console.log('🚀 Initializing gRPC server...');

      // Load proto definitions
      this.services = this.protoLoader.getAllServices();
      console.log('✅ Proto definitions loaded');

      // Create gRPC server
      this.server = new grpc.Server();
      console.log('✅ gRPC server created');

      // Register services
      this.registerServices();

      // Set up authentication interceptor
      this.setupAuthentication();

      console.log('✅ gRPC server initialized successfully');
    } catch (error) {
      console.error('❌ Failed to initialize gRPC server:', error);
      throw error;
    }
  }

  /**
   * Register gRPC services
   */
  registerServices() {
    try {
      // Register Health Check service
      this.server.addService(this.services.health.service.service, {
        check: this.healthService.check.bind(this.healthService),
        watch: this.healthService.watch.bind(this.healthService)
      });
      console.log('✅ Health Check service registered');

      // Register Voice Virtual Agent service
      this.server.addService(this.services.voiceVA.service.service, {
        processCallerInput: this.voiceVAService.processCallerInput.bind(this.voiceVAService),
        listVirtualAgents: this.voiceVAService.listVirtualAgents.bind(this.voiceVAService)
      });
      console.log('✅ Voice Virtual Agent service registered');

    } catch (error) {
      console.error('❌ Failed to register services:', error);
      throw error;
    }
  }

  /**
   * Set up authentication interceptor
   */
  setupAuthentication() {
    // For now, we'll implement basic authentication
    // Full JWT validation will be implemented in Phase 2
    console.log('✅ Authentication interceptor setup (placeholder)');
  }

  /**
   * Start the gRPC server
   */
  async start() {
    try {
      if (this.isRunning) {
        console.log('⚠️  gRPC server is already running');
        return;
      }

      const port = config.grpc?.port || 8086;
      const host = config.grpc?.host || '0.0.0.0';
      const address = `${host}:${port}`;

      await new Promise((resolve, reject) => {
        this.server.bindAsync(address, grpc.ServerCredentials.createInsecure(), (error, port) => {
          if (error) {
            reject(error);
          } else {
            this.server.start();
            this.isRunning = true;
            console.log(`🚀 gRPC server started on ${address}`);
            resolve(port);
          }
        });
      });

      // Mark services as healthy
      this.healthService.markHealthy('VoiceVirtualAgent');
      this.healthService.markHealthy('Health');

    } catch (error) {
      console.error('❌ Failed to start gRPC server:', error);
      this.healthService.markUnhealthy('VoiceVirtualAgent');
      this.healthService.markUnhealthy('Health');
      throw error;
    }
  }

  /**
   * Stop the gRPC server
   */
  async stop() {
    try {
      if (!this.isRunning) {
        console.log('⚠️  gRPC server is not running');
        return;
      }

      // Mark services as unhealthy
      this.healthService.markUnhealthy('VoiceVirtualAgent');
      this.healthService.markUnhealthy('Health');

      await new Promise((resolve) => {
        this.server.forceShutdown();
        this.isRunning = false;
        console.log('🛑 gRPC server stopped');
        resolve();
      });

    } catch (error) {
      console.error('❌ Error stopping gRPC server:', error);
      throw error;
    }
  }

  /**
   * Get Voice Virtual Agent service statistics
   * @returns {Object} - Voice VA service statistics
   */
  getVoiceVAStats() {
    return this.voiceVAService.getStats();
  }

  /**
   * Get server status
   * @returns {Object} - Server status information
   */
  getStatus() {
    return {
      isRunning: this.isRunning,
      healthStats: this.healthService.getHealthStats(),
      jwtCacheStats: this.jwtHandler.getCacheStats(),
      voiceVAStats: this.voiceVAService.getStats(),
      services: Object.keys(this.services)
    };
  }

  /**
   * Get Voice Virtual Agent service instance
   * @returns {VoiceVirtualAgentService} VoiceVA service instance
   */
  getVoiceVAService() {
    return this.voiceVAService;
  }

  /**
   * Get Health Check service instance
   * @returns {HealthCheckService} Health service instance
   */
  getHealthService() {
    return this.healthService;
  }

  /**
   * Get health statistics
   * @returns {Object} - Health statistics
   */
  getHealthStats() {
    return this.healthService.getHealthStats();
  }

  /**
   * Clear JWT cache
   */
  clearJWTCache() {
    this.jwtHandler.clearCache();
  }

  /**
   * Destroy server and cleanup resources
   */
  destroy() {
    if (this.voiceVAService) {
      this.voiceVAService.destroy();
    }
    console.log('[GrpcServer] Server destroyed and resources cleaned up');
  }
}

module.exports = GrpcServer;
