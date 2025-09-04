/**
 * Service Orchestrator
 * Manages and coordinates BYODS and BYoVA services
 */

const sharedDataManager = require('./shared/SharedDataManager');
const BYODSService = require('./services/BYODSService');
const BYoVAService = require('./services/BYoVAService');

class ServiceOrchestrator {
  constructor() {
    this.byodsService = null;
    this.byovaService = null;
    this.isInitialized = false;
    this.isRunning = false;
  }

  /**
   * Initialize all services
   */
  async initialize() {
    try {
      console.log('[ServiceOrchestrator] Initializing services...');

      // Initialize shared data manager first
      await sharedDataManager.initialize();

      // Initialize BYODS service
      this.byodsService = new BYODSService();
      await this.byodsService.initialize();

      // Initialize BYoVA service
      this.byovaService = new BYoVAService();
      await this.byovaService.initialize();

      this.isInitialized = true;
      console.log('[ServiceOrchestrator] ✅ All services initialized successfully');
    } catch (error) {
      console.error('[ServiceOrchestrator] ❌ Failed to initialize services:', error);
      throw error;
    }
  }

  /**
   * Start all services
   */
  async start() {
    try {
      if (!this.isInitialized) {
        throw new Error('Services not initialized');
      }

      console.log('[ServiceOrchestrator] Starting services...');

      // Start BYODS service
      console.log('[ServiceOrchestrator] Starting BYODS service...');
      await this.byodsService.start();

      // Start BYoVA service
      console.log('[ServiceOrchestrator] Starting BYoVA service...');
      await this.byovaService.start();

      this.isRunning = true;
      console.log('[ServiceOrchestrator] ✅ All services started successfully');

      // Setup graceful shutdown
      this.setupGracefulShutdown();

    } catch (error) {
      console.error('[ServiceOrchestrator] ❌ Failed to start services:', error);
      throw error;
    }
  }

  /**
   * Stop all services
   */
  async stop() {
    try {
      console.log('[ServiceOrchestrator] Stopping services...');

      // Stop BYoVA service
      if (this.byovaService && this.byovaService.isServiceRunning()) {
        console.log('[ServiceOrchestrator] Stopping BYoVA service...');
        await this.byovaService.stop();
      }

      // Stop BYODS service
      if (this.byodsService && this.byodsService.isRunning) {
        console.log('[ServiceOrchestrator] Stopping BYODS service...');
        await this.byodsService.stop();
      }

      this.isRunning = false;
      console.log('[ServiceOrchestrator] ✅ All services stopped successfully');
    } catch (error) {
      console.error('[ServiceOrchestrator] ❌ Failed to stop services:', error);
      throw error;
    }
  }

  /**
   * Restart all services
   */
  async restart() {
    try {
      console.log('[ServiceOrchestrator] Restarting services...');

      await this.stop();
      await this.start();

      console.log('[ServiceOrchestrator] ✅ All services restarted successfully');
    } catch (error) {
      console.error('[ServiceOrchestrator] ❌ Failed to restart services:', error);
      throw error;
    }
  }

  /**
   * Restart specific service
   */
  async restartService(serviceName) {
    try {
      console.log(`[ServiceOrchestrator] Restarting ${serviceName} service...`);

      switch (serviceName.toLowerCase()) {
        case 'byods':
          if (this.byodsService) {
            await this.byodsService.stop();
            await this.byodsService.start();
          }
          break;
        case 'byova':
          if (this.byovaService) {
            await this.byovaService.stop();
            await this.byovaService.start();
          }
          break;
        default:
          throw new Error(`Unknown service: ${serviceName}`);
      }

      console.log(`[ServiceOrchestrator] ✅ ${serviceName} service restarted successfully`);
    } catch (error) {
      console.error(`[ServiceOrchestrator] ❌ Failed to restart ${serviceName} service:`, error);
      throw error;
    }
  }

  /**
   * Setup graceful shutdown
   */
  setupGracefulShutdown() {
    const shutdown = async (signal) => {
      console.log(`${signal} received, shutting down services gracefully...`);
      await this.stop();
      process.exit(0);
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  }

  /**
   * Get overall service status
   */
  getStatus() {
    return {
      isInitialized: this.isInitialized,
      isRunning: this.isRunning,
      services: {
        byods: this.byodsService ? this.byodsService.getStatus() : { error: 'Not initialized' },
        byova: this.byovaService ? this.byovaService.getStatus() : { error: 'Not initialized' }
      },
      sharedData: sharedDataManager.getStats()
    };
  }

  /**
   * Get BYODS service
   */
  getBYODSService() {
    return this.byodsService;
  }

  /**
   * Get BYoVA service
   */
  getBYoVAService() {
    return this.byovaService;
  }

  /**
   * Get shared data manager
   */
  getSharedDataManager() {
    return sharedDataManager;
  }

  /**
   * Check if all services are running
   */
  areAllServicesRunning() {
    const byodsRunning = this.byodsService ? this.byodsService.isRunning : false;
    const byovaRunning = this.byovaService ? this.byovaService.isServiceRunning() : false;

    return byodsRunning && byovaRunning;
  }

  /**
   * Get service health summary
   */
  getHealthSummary() {
    const status = this.getStatus();

    return {
      overall: this.areAllServicesRunning() ? 'healthy' : 'unhealthy',
      services: {
        byods: status.services.byods.isRunning ? 'healthy' : 'unhealthy',
        byova: status.services.byova.isRunning ? 'healthy' : 'unhealthy'
      },
      sharedData: status.sharedData.isInitialized ? 'healthy' : 'unhealthy'
    };
  }

  /**
   * Get detailed service statistics
   */
  getDetailedStats() {
    const stats = {
      orchestrator: {
        isInitialized: this.isInitialized,
        isRunning: this.isRunning,
        allServicesRunning: this.areAllServicesRunning()
      },
      byods: this.byodsService ? this.byodsService.getStatus() : null,
      byova: this.byovaService ? {
        status: this.byovaService.getStatus(),
        health: this.byovaService.getHealthStats(),
        voiceVA: this.byovaService.getVoiceVAStats(),
        advanced: this.byovaService.getAdvancedStats()
      } : null,
      sharedData: sharedDataManager.getStats()
    };

    return stats;
  }

  /**
   * Destroy all services
   */
  destroy() {
    try {
      console.log('[ServiceOrchestrator] Destroying services...');

      if (this.byovaService) {
        this.byovaService.destroy();
        this.byovaService = null;
      }

      if (this.byodsService) {
        this.byodsService = null;
      }

      sharedDataManager.destroy();

      this.isInitialized = false;
      this.isRunning = false;

      console.log('[ServiceOrchestrator] ✅ All services destroyed');
    } catch (error) {
      console.error('[ServiceOrchestrator] Error destroying services:', error);
    }
  }
}

module.exports = ServiceOrchestrator;
