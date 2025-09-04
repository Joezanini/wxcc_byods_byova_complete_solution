/**
 * Shared Data Manager for BYODS and BYoVA Services
 * Provides centralized access to shared data and services
 */

const CustomInMemoryTokenStorageAdapter = require('../adapters/CustomInMemoryTokenStorageAdapter');
const DataSourceService = require('../services/DataSourceService');
const { config } = require('../config/config');

class SharedDataManager {
  constructor() {
    this.storageAdapter = null;
    this.dataSourceService = null;
    this.isInitialized = false;
  }

  /**
   * Initialize shared data manager
   */
  async initialize() {
    try {
      console.log('[SharedDataManager] Initializing shared data manager...');

      // Initialize storage adapter
      this.storageAdapter = new CustomInMemoryTokenStorageAdapter();

      // Initialize data source service
      this.dataSourceService = new DataSourceService(this.storageAdapter, config);

      this.isInitialized = true;
      console.log('[SharedDataManager] ✅ Shared data manager initialized successfully');
    } catch (error) {
      console.error('[SharedDataManager] ❌ Failed to initialize shared data manager:', error);
      throw error;
    }
  }

  /**
   * Get storage adapter
   * @returns {CustomInMemoryTokenStorageAdapter} - Storage adapter instance
   */
  getStorageAdapter() {
    if (!this.isInitialized) {
      throw new Error('SharedDataManager not initialized');
    }
    return this.storageAdapter;
  }

  /**
   * Get data source service
   * @returns {DataSourceService} - Data source service instance
   */
  getDataSourceService() {
    if (!this.isInitialized) {
      throw new Error('SharedDataManager not initialized');
    }
    return this.dataSourceService;
  }

  /**
   * Get configuration
   * @returns {Object} - Configuration object
   */
  getConfig() {
    return config;
  }

  /**
   * Check if manager is initialized
   * @returns {boolean} - Whether manager is initialized
   */
  isReady() {
    return this.isInitialized;
  }

  /**
   * Get shared data statistics
   * @returns {Object} - Shared data statistics
   */
  getStats() {
    if (!this.isInitialized) {
      return { error: 'SharedDataManager not initialized' };
    }

    return {
      isInitialized: this.isInitialized,
      storageAdapter: {
        hasAdapter: !!this.storageAdapter
      },
      dataSourceService: {
        hasService: !!this.dataSourceService
      }
    };
  }

  /**
   * Destroy shared data manager
   */
  destroy() {
    try {
      this.storageAdapter = null;
      this.dataSourceService = null;
      this.isInitialized = false;
      console.log('[SharedDataManager] Shared data manager destroyed');
    } catch (error) {
      console.error('[SharedDataManager] Error destroying shared data manager:', error);
    }
  }
}

// Create singleton instance
const sharedDataManager = new SharedDataManager();

module.exports = sharedDataManager;
