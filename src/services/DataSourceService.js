/**
 * DataSourceService - Handles data source operations for Webex BYODS
 *
 * This service provides a modular interface for managing data sources,
 * including automatic creation when organizations are authorized.
 *
 * @author Webex Service App Token Getter
 * @version 1.0.0
 */

const crypto = require('crypto');

/**
 * NonceManager - Handles nonce generation and management for data sources
 */
class NonceManager {
  constructor() {
    this.nonceCache = new Map(); // Store nonces with their creation time
    this.nonceExpiry = 24 * 60 * 60 * 1000; // 24 hours in milliseconds
  }

  /**
   * Generate a new nonce
   * @param {string} orgId - Organization ID
   * @param {string} dataSourceId - Data source ID (optional)
   * @returns {string} - Generated nonce
   */
  generateNonce(orgId, dataSourceId = null) {
    const timestamp = Date.now();
    const randomPart = crypto.randomUUID();
    const nonce = `${orgId}_${dataSourceId || 'new'}_${timestamp}_${randomPart}`;

    // Store nonce with expiry
    const key = `${orgId}_${dataSourceId || 'new'}`;
    this.nonceCache.set(key, {
      nonce,
      createdAt: timestamp,
      expiresAt: timestamp + this.nonceExpiry
    });

    return nonce;
  }

  /**
   * Get existing nonce for a data source
   * @param {string} orgId - Organization ID
   * @param {string} dataSourceId - Data source ID
   * @returns {string|null} - Existing nonce or null
   */
  getNonce(orgId, dataSourceId) {
    const key = `${orgId}_${dataSourceId}`;
    const nonceData = this.nonceCache.get(key);

    if (!nonceData) {
      return null;
    }

    // Check if nonce has expired
    if (Date.now() > nonceData.expiresAt) {
      this.nonceCache.delete(key);
      return null;
    }

    return nonceData.nonce;
  }

  /**
   * Validate and consume a nonce
   * @param {string} orgId - Organization ID
   * @param {string} dataSourceId - Data source ID
   * @param {string} nonce - Nonce to validate
   * @returns {boolean} - True if valid and consumed
   */
  validateAndConsumeNonce(orgId, dataSourceId, nonce) {
    const key = `${orgId}_${dataSourceId}`;
    const nonceData = this.nonceCache.get(key);

    if (!nonceData || nonceData.nonce !== nonce) {
      return false;
    }

    // Check if nonce has expired
    if (Date.now() > nonceData.expiresAt) {
      this.nonceCache.delete(key);
      return false;
    }

    // Consume the nonce (remove it)
    this.nonceCache.delete(key);
    return true;
  }

  /**
   * Clean up expired nonces
   */
  cleanupExpiredNonces() {
    const now = Date.now();
    for (const [key, nonceData] of this.nonceCache.entries()) {
      if (now > nonceData.expiresAt) {
        this.nonceCache.delete(key);
      }
    }
  }

  /**
   * Get nonce statistics
   * @returns {Object} - Nonce cache statistics
   */
  getStats() {
    this.cleanupExpiredNonces();
    return {
      totalNonces: this.nonceCache.size,
      cache: Array.from(this.nonceCache.entries()).map(([key, data]) => ({
        key,
        createdAt: new Date(data.createdAt).toISOString(),
        expiresAt: new Date(data.expiresAt).toISOString()
      }))
    };
  }
}

/**
 * DataSourceService class for managing data source operations
 */
class DataSourceService {
  /**
   * Initialize the DataSourceService
   * @param {Object} storageAdapter - The token storage adapter instance
   * @param {Object} config - Configuration object containing data source settings
   */
  constructor(storageAdapter, config) {
    this.storageAdapter = storageAdapter;
    this.config = config;
    this.logger = console; // Can be replaced with a proper logger
    this.nonceManager = new NonceManager();
    this.jwsRefreshTasks = new Map(); // Store JWS refresh tasks
  }

  /**
   * Create a data source for an organization
   * @param {string} orgId - The organization ID
   * @param {Object} dataSourceConfig - Data source configuration (optional)
   * @returns {Promise<Object>} - Created data source response
   */
  async createDataSource(orgId, dataSourceConfig = {}) {
    try {
      this.logger.log(`Creating data source for organization: ${orgId}`);

      // Get the BYODS client for the organization
      const client = this.storageAdapter.getClientForOrg(orgId);
      if (!client) {
        throw new Error(`No client available for organization: ${orgId}`);
      }

      // Merge default configuration with provided configuration
      const config = this._mergeDataSourceConfig(dataSourceConfig, orgId);

      // Generate a unique nonce for the data source
      const nonce = config.nonce || this.nonceManager.generateNonce(orgId);

      // Prepare data source creation payload
      const dataSourcePayload = {
        schemaId: config.schemaId,
        url: config.url,
        audience: config.audience,
        subject: config.subject,
        nonce: nonce,
        tokenLifetimeMinutes: config.tokenLifetimeMinutes
      };

      this.logger.log(`Data source payload:`, JSON.stringify(dataSourcePayload, null, 2));

      // Create the data source using BYODS SDK
      const dataSource = await client.dataSource.create(dataSourcePayload);

      // Store the nonce for this data source
      if (dataSource.data?.id) {
        this.nonceManager.generateNonce(orgId, dataSource.data.id);
      }

      this.logger.log(`Data source created successfully for org ${orgId}:`, {
        id: dataSource.data?.id,
        schemaId: dataSource.data?.schemaId,
        status: dataSource.data?.status,
        nonce: nonce
      });

      return {
        success: true,
        dataSource: dataSource.data,
        nonce: nonce,
        orgId: orgId,
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      this.logger.error(`Error creating data source for org ${orgId}:`, error);

      return {
        success: false,
        error: error.message,
        orgId: orgId,
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Create a data source with retry logic
   * @param {string} orgId - The organization ID
   * @param {Object} dataSourceConfig - Data source configuration (optional)
   * @returns {Promise<Object>} - Creation result with retry information
   */
  async createDataSourceWithRetry(orgId, dataSourceConfig = {}) {
    const maxAttempts = this.config.dataSource.autoCreate.retryAttempts;
    const retryDelay = this.config.dataSource.autoCreate.retryDelayMs;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      this.logger.log(`Data source creation attempt ${attempt}/${maxAttempts} for org: ${orgId}`);

      const result = await this.createDataSource(orgId, dataSourceConfig);

      if (result.success) {
        this.logger.log(`Data source created successfully on attempt ${attempt} for org: ${orgId}`);
        return {
          ...result,
          attempts: attempt,
          maxAttempts: maxAttempts
        };
      }

      // If this is not the last attempt, wait before retrying
      if (attempt < maxAttempts) {
        this.logger.log(`Data source creation failed on attempt ${attempt}, retrying in ${retryDelay}ms...`);
        await this._delay(retryDelay);
      } else {
        this.logger.error(`Data source creation failed after ${maxAttempts} attempts for org: ${orgId}`);
      }
    }

    return {
      success: false,
      error: `Failed to create data source after ${maxAttempts} attempts`,
      orgId: orgId,
      attempts: maxAttempts,
      maxAttempts: maxAttempts,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * List all data sources for an organization
   * @param {string} orgId - The organization ID
   * @returns {Promise<Object>} - List of data sources
   */
  async listDataSources(orgId) {
    try {
      this.logger.log(`Listing data sources for organization: ${orgId}`);

      const client = this.storageAdapter.getClientForOrg(orgId);
      if (!client) {
        throw new Error(`No client available for organization: ${orgId}`);
      }

      const dataSources = await client.dataSource.list();

      return {
        success: true,
        dataSources: dataSources.data || [],
        orgId: orgId,
        count: dataSources.data?.length || 0,
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      this.logger.error(`Error listing data sources for org ${orgId}:`, error);

      return {
        success: false,
        error: error.message,
        orgId: orgId,
        dataSources: [],
        count: 0,
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get a specific data source by ID
   * @param {string} orgId - The organization ID
   * @param {string} dataSourceId - The data source ID
   * @returns {Promise<Object>} - Data source details
   */
  async getDataSource(orgId, dataSourceId) {
    try {
      this.logger.log(`Getting data source ${dataSourceId} for organization: ${orgId}`);

      const client = this.storageAdapter.getClientForOrg(orgId);
      if (!client) {
        throw new Error(`No client available for organization: ${orgId}`);
      }

      const dataSource = await client.dataSource.get(dataSourceId);

      return {
        success: true,
        dataSource: dataSource.data,
        orgId: orgId,
        dataSourceId: dataSourceId,
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      this.logger.error(`Error getting data source ${dataSourceId} for org ${orgId}:`, error);

      return {
        success: false,
        error: error.message,
        orgId: orgId,
        dataSourceId: dataSourceId,
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Update a data source
   * @param {string} orgId - The organization ID
   * @param {string} dataSourceId - The data source ID
   * @param {Object} updateData - Data to update
   * @returns {Promise<Object>} - Updated data source
   */
  async updateDataSource(orgId, dataSourceId, updateData) {
    try {
      this.logger.log(`Updating data source ${dataSourceId} for organization: ${orgId}`);

      const client = this.storageAdapter.getClientForOrg(orgId);
      if (!client) {
        throw new Error(`No client available for organization: ${orgId}`);
      }

      // Generate a new nonce if not provided
      if (!updateData.nonce) {
        updateData.nonce = this.nonceManager.generateNonce(orgId, dataSourceId);
      }

      const updatedDataSource = await client.dataSource.update(dataSourceId, updateData);

      return {
        success: true,
        dataSource: updatedDataSource.data,
        orgId: orgId,
        dataSourceId: dataSourceId,
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      this.logger.error(`Error updating data source ${dataSourceId} for org ${orgId}:`, error);

      return {
        success: false,
        error: error.message,
        orgId: orgId,
        dataSourceId: dataSourceId,
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Delete a data source
   * @param {string} orgId - The organization ID
   * @param {string} dataSourceId - The data source ID
   * @returns {Promise<Object>} - Deletion result
   */
  async deleteDataSource(orgId, dataSourceId) {
    try {
      this.logger.log(`Deleting data source ${dataSourceId} for organization: ${orgId}`);

      const client = this.storageAdapter.getClientForOrg(orgId);
      if (!client) {
        throw new Error(`No client available for organization: ${orgId}`);
      }

      await client.dataSource.delete(dataSourceId);

      // Clean up any JWS refresh tasks for this data source
      this.cleanupJWSTokenRefreshTasks(orgId);

      // Clean up nonce for this data source
      this.nonceManager.validateAndConsumeNonce(orgId, dataSourceId, 'cleanup');

      return {
        success: true,
        orgId: orgId,
        dataSourceId: dataSourceId,
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      this.logger.error(`Error deleting data source ${dataSourceId} for org ${orgId}:`, error);

      return {
        success: false,
        error: error.message,
        orgId: orgId,
        dataSourceId: dataSourceId,
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Check if auto-creation is enabled
   * @returns {boolean} - True if auto-creation is enabled
   */
  isAutoCreateEnabled() {
    return this.config.dataSource.autoCreate.enabled;
  }

  /**
   * Schedule JWS token refresh for a data source
   * @param {string} orgId - The organization ID
   * @param {string} dataSourceId - The data source ID
   * @param {number} tokenLifetimeMinutes - Token lifetime in minutes
   * @param {string} nonce - Optional nonce for the refresh operation
   * @returns {Promise<Object>} - Refresh task result
   */
  async scheduleJWSTokenRefresh(orgId, dataSourceId, tokenLifetimeMinutes = 60, nonce = null) {
    try {
      this.logger.log(`Scheduling JWS token refresh for data source ${dataSourceId} in org ${orgId}`);

      const client = this.storageAdapter.getClientForOrg(orgId);
      if (!client) {
        throw new Error(`No client available for organization: ${orgId}`);
      }

      // Generate nonce if not provided
      const refreshNonce = nonce || this.nonceManager.generateNonce(orgId, `${dataSourceId}_refresh`);

      // Create custom nonce generator function
      const nonceGenerator = () => {
        return this.nonceManager.generateNonce(orgId, `${dataSourceId}_refresh_${Date.now()}`);
      };

      // Schedule the JWS token refresh
      const refreshTask = await client.dataSource.scheduleJWSTokenRefresh(
        dataSourceId,
        tokenLifetimeMinutes,
        nonceGenerator
      );

      // Store the refresh task for potential cancellation
      const taskKey = `${orgId}_${dataSourceId}`;
      this.jwsRefreshTasks.set(taskKey, {
        task: refreshTask,
        dataSourceId,
        orgId,
        tokenLifetimeMinutes,
        nonce: refreshNonce,
        createdAt: new Date().toISOString()
      });

      this.logger.log(`JWS token refresh scheduled successfully for data source ${dataSourceId}`);

      return {
        success: true,
        dataSourceId,
        orgId,
        tokenLifetimeMinutes,
        nonce: refreshNonce,
        taskKey,
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      this.logger.error(`Error scheduling JWS token refresh for data source ${dataSourceId} in org ${orgId}:`, error);

      return {
        success: false,
        error: error.message,
        dataSourceId,
        orgId,
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Cancel JWS token refresh for a data source
   * @param {string} orgId - The organization ID
   * @param {string} dataSourceId - The data source ID
   * @returns {Promise<Object>} - Cancellation result
   */
  async cancelJWSTokenRefresh(orgId, dataSourceId) {
    try {
      this.logger.log(`Cancelling JWS token refresh for data source ${dataSourceId} in org ${orgId}`);

      const taskKey = `${orgId}_${dataSourceId}`;
      const refreshTaskData = this.jwsRefreshTasks.get(taskKey);

      if (!refreshTaskData) {
        return {
          success: false,
          error: 'No active refresh task found',
          dataSourceId,
          orgId,
          timestamp: new Date().toISOString()
        };
      }

      // Cancel the refresh task
      if (refreshTaskData.task && typeof refreshTaskData.task.cancel === 'function') {
        refreshTaskData.task.cancel();
      }

      // Remove from our tracking
      this.jwsRefreshTasks.delete(taskKey);

      this.logger.log(`JWS token refresh cancelled successfully for data source ${dataSourceId}`);

      return {
        success: true,
        dataSourceId,
        orgId,
        cancelledAt: new Date().toISOString(),
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      this.logger.error(`Error cancelling JWS token refresh for data source ${dataSourceId} in org ${orgId}:`, error);

      return {
        success: false,
        error: error.message,
        dataSourceId,
        orgId,
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get JWS token refresh status for a data source
   * @param {string} orgId - The organization ID
   * @param {string} dataSourceId - The data source ID
   * @returns {Object} - Refresh status
   */
  getJWSTokenRefreshStatus(orgId, dataSourceId) {
    const taskKey = `${orgId}_${dataSourceId}`;
    const refreshTaskData = this.jwsRefreshTasks.get(taskKey);

    if (!refreshTaskData) {
      return {
        isActive: false,
        dataSourceId,
        orgId,
        message: 'No active refresh task'
      };
    }

    return {
      isActive: true,
      dataSourceId,
      orgId,
      tokenLifetimeMinutes: refreshTaskData.tokenLifetimeMinutes,
      nonce: refreshTaskData.nonce,
      createdAt: refreshTaskData.createdAt,
      taskKey
    };
  }

  /**
   * Get all active JWS token refresh tasks
   * @returns {Object} - All active refresh tasks
   */
  getAllJWSTokenRefreshTasks() {
    const tasks = Array.from(this.jwsRefreshTasks.entries()).map(([taskKey, taskData]) => ({
      taskKey,
      orgId: taskData.orgId,
      dataSourceId: taskData.dataSourceId,
      tokenLifetimeMinutes: taskData.tokenLifetimeMinutes,
      nonce: taskData.nonce,
      createdAt: taskData.createdAt
    }));

    return {
      totalTasks: tasks.length,
      tasks
    };
  }

  /**
   * Clean up JWS token refresh tasks for an organization
   * @param {string} orgId - The organization ID
   * @returns {Object} - Cleanup result
   */
  cleanupJWSTokenRefreshTasks(orgId) {
    const tasksToRemove = [];

    for (const [taskKey, taskData] of this.jwsRefreshTasks.entries()) {
      if (taskData.orgId === orgId) {
        // Cancel the task if it has a cancel method
        if (taskData.task && typeof taskData.task.cancel === 'function') {
          try {
            taskData.task.cancel();
          } catch (error) {
            this.logger.error(`Error cancelling refresh task ${taskKey}:`, error);
          }
        }
        tasksToRemove.push(taskKey);
      }
    }

    // Remove the tasks
    tasksToRemove.forEach(taskKey => this.jwsRefreshTasks.delete(taskKey));

    this.logger.log(`Cleaned up ${tasksToRemove.length} JWS token refresh tasks for org ${orgId}`);

    return {
      success: true,
      orgId,
      cancelledTasks: tasksToRemove.length,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Get nonce for a data source
   * @param {string} orgId - The organization ID
   * @param {string} dataSourceId - The data source ID
   * @returns {string|null} - Nonce or null
   */
  getNonce(orgId, dataSourceId) {
    return this.nonceManager.getNonce(orgId, dataSourceId);
  }

  /**
   * Generate a new nonce for a data source
   * @param {string} orgId - The organization ID
   * @param {string} dataSourceId - The data source ID
   * @returns {string} - Generated nonce
   */
  generateNonce(orgId, dataSourceId) {
    return this.nonceManager.generateNonce(orgId, dataSourceId);
  }

  /**
   * Validate and consume a nonce
   * @param {string} orgId - The organization ID
   * @param {string} dataSourceId - The data source ID
   * @param {string} nonce - Nonce to validate
   * @returns {boolean} - True if valid and consumed
   */
  validateAndConsumeNonce(orgId, dataSourceId, nonce) {
    return this.nonceManager.validateAndConsumeNonce(orgId, dataSourceId, nonce);
  }

  /**
   * Get nonce statistics
   * @returns {Object} - Nonce statistics
   */
  getNonceStats() {
    return this.nonceManager.getStats();
  }

  /**
   * Get default data source configuration
   * @returns {Object} - Default configuration
   */
  getDefaultConfig() {
    return { ...this.config.dataSource.defaults };
  }

  /**
   * Get data source configuration for a specific organization
   * @param {string} orgId - Organization ID
   * @param {Object} customConfig - Custom configuration overrides (optional)
   * @returns {Object} - Configuration with dynamic URL
   */
  getConfigForOrg(orgId, customConfig = {}) {
    return this._mergeDataSourceConfig(customConfig, orgId);
  }

  /**
   * Generate dynamic URL for an organization
   * @param {string} orgId - Organization ID
   * @param {string} customUrl - Custom URL (optional)
   * @returns {string} - Generated URL with orgId appended
   */
  generateUrlForOrg(orgId, customUrl = null) {
    const baseUrl = customUrl || this.config.dataSource.defaults.url;
    if (!baseUrl) {
      return null;
    }

    // Ensure URL ends with '/' before appending orgId
    const normalizedUrl = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
    return `${normalizedUrl}${orgId}`;
  }

  /**
   * Merge default configuration with provided configuration
   * @private
   * @param {Object} providedConfig - Configuration provided by user
   * @param {string} orgId - Organization ID for dynamic URL generation
   * @returns {Object} - Merged configuration
   */
  _mergeDataSourceConfig(providedConfig, orgId = null) {
    const defaults = this.getDefaultConfig();

    // Generate dynamic URL with orgId if not provided and orgId is available
    let url = providedConfig.url || defaults.url;
    if (!providedConfig.url && orgId && defaults.url) {
      // Ensure URL ends with '/' before appending orgId
      const baseUrl = defaults.url.endsWith('/') ? defaults.url : `${defaults.url}/`;
      url = `${baseUrl}${orgId}`;
    }

    return {
      schemaId: providedConfig.schemaId || defaults.schemaId,
      url: url,
      audience: providedConfig.audience || defaults.audience,
      subject: providedConfig.subject || defaults.subject,
      tokenLifetimeMinutes: providedConfig.tokenLifetimeMinutes || defaults.tokenLifetimeMinutes,
      nonce: providedConfig.nonce || crypto.randomUUID()
    };
  }

  /**
   * Utility method to delay execution
   * @private
   * @param {number} ms - Milliseconds to delay
   * @returns {Promise} - Promise that resolves after delay
   */
  _delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

module.exports = DataSourceService;
