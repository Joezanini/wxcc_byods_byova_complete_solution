const { InMemoryTokenStorageAdapter } = require('@webex/byods/dist');

/**
 * Custom In-Memory Token Storage Adapter
 *
 * Extends the BYODS SDK's InMemoryTokenStorageAdapter with additional functionality
 * for storing integration tokens, refresh tokens, and client credentials.
 *
 * This adapter provides a complete in-memory storage solution for both service app
 * tokens (via the parent class) and integration app tokens/credentials.
 */
class CustomInMemoryTokenStorageAdapter extends InMemoryTokenStorageAdapter {
  constructor() {
    super();

    // Initialize additional storage for integration app data
    this.integrationTokens = new Map();
    this.integrationCredentials = new Map();
    this.webhookIds = new Map();

    console.log('CustomInMemoryTokenStorageAdapter initialized');
  }

  // ============================================================================
  // INTEGRATION TOKEN MANAGEMENT
  // ============================================================================

  /**
   * Save integration tokens (access token, refresh token, expiration)
   * @param {string} key - Storage key (typically 'integration_tokens')
   * @param {Object} tokenData - Token data object
   * @param {string} tokenData.accessToken - OAuth access token
   * @param {string} tokenData.refreshToken - OAuth refresh token
   * @param {Date} tokenData.expiresAt - Token expiration date
   * @param {Date} tokenData.timestamp - Token creation timestamp
   * @returns {Promise<boolean>} Success status
   */
  async setIntegrationTokens(key, tokenData) {
    try {
      this.integrationTokens.set(key, tokenData);
      console.log(`Integration tokens saved for key: ${key}`);
      return true;
    } catch (error) {
      console.error('Error saving integration tokens:', error);
      throw error;
    }
  }

  /**
   * Retrieve integration tokens
   * @param {string} key - Storage key (typically 'integration_tokens')
   * @returns {Promise<Object|null>} Token data or null if not found
   */
  async getIntegrationTokens(key) {
    try {
      const tokenData = this.integrationTokens.get(key);
      return tokenData || null;
    } catch (error) {
      console.error('Error retrieving integration tokens:', error);
      return null;
    }
  }

  /**
   * Delete integration tokens
   * @param {string} key - Storage key (typically 'integration_tokens')
   * @returns {Promise<boolean>} Success status
   */
  async deleteIntegrationTokens(key) {
    try {
      const deleted = this.integrationTokens.delete(key);
      if (deleted) {
        console.log(`Integration tokens deleted for key: ${key}`);
      }
      return deleted;
    } catch (error) {
      console.error('Error deleting integration tokens:', error);
      throw error;
    }
  }

  /**
   * Clear all integration tokens
   * @returns {Promise<boolean>} Success status
   */
  async clearIntegrationTokens() {
    try {
      this.integrationTokens.clear();
      console.log('All integration tokens cleared');
      return true;
    } catch (error) {
      console.error('Error clearing integration tokens:', error);
      throw error;
    }
  }

  // ============================================================================
  // INTEGRATION CREDENTIALS MANAGEMENT
  // ============================================================================

  /**
   * Save integration client credentials
   * @param {string} key - Storage key (typically 'integration_credentials')
   * @param {Object} credentials - Credentials object
   * @param {string} credentials.clientId - Integration app client ID
   * @param {string} credentials.clientSecret - Integration app client secret
   * @param {Date} credentials.timestamp - Credentials creation timestamp
   * @returns {Promise<boolean>} Success status
   */
  async setIntegrationCredentials(key, credentials) {
    try {
      this.integrationCredentials.set(key, credentials);
      console.log(`Integration credentials saved for key: ${key}`);
      return true;
    } catch (error) {
      console.error('Error saving integration credentials:', error);
      throw error;
    }
  }

  /**
   * Retrieve integration client credentials
   * @param {string} key - Storage key (typically 'integration_credentials')
   * @returns {Promise<Object|null>} Credentials object or null if not found
   */
  async getIntegrationCredentials(key) {
    try {
      const credentials = this.integrationCredentials.get(key);
      return credentials || null;
    } catch (error) {
      console.error('Error retrieving integration credentials:', error);
      return null;
    }
  }

  /**
   * Delete integration credentials
   * @param {string} key - Storage key (typically 'integration_credentials')
   * @returns {Promise<boolean>} Success status
   */
  async deleteIntegrationCredentials(key) {
    try {
      const deleted = this.integrationCredentials.delete(key);
      if (deleted) {
        console.log(`Integration credentials deleted for key: ${key}`);
      }
      return deleted;
    } catch (error) {
      console.error('Error deleting integration credentials:', error);
      throw error;
    }
  }

  /**
   * Clear all integration credentials
   * @returns {Promise<boolean>} Success status
   */
  async clearIntegrationCredentials() {
    try {
      this.integrationCredentials.clear();
      console.log('All integration credentials cleared');
      return true;
    } catch (error) {
      console.error('Error clearing integration credentials:', error);
      throw error;
    }
  }

  // ============================================================================
  // WEBHOOK ID MANAGEMENT
  // ============================================================================

  /**
   * Save webhook IDs
   * @param {string} key - Storage key (typically 'webhook_ids')
   * @param {Array} webhookIds - Array of webhook objects
   * @returns {Promise<boolean>} Success status
   */
  async setWebhookIds(key, webhookIds) {
    try {
      this.webhookIds.set(key, webhookIds);
      console.log(`Webhook IDs saved for key: ${key}, count: ${webhookIds.length}`);
      return true;
    } catch (error) {
      console.error('Error saving webhook IDs:', error);
      throw error;
    }
  };

  /**
   * Retrieve webhook IDs
   * @param {string} key - Storage key (typically 'webhook_ids')
   * @returns {Promise<Array>} Array of webhook objects or empty array if not found
   */
  async getWebhookIds(key) {
    try {
      const webhookIds = this.webhookIds.get(key);
      return webhookIds || [];
    } catch (error) {
      console.error('Error getting webhook IDs:', error);
      return [];
    }
  };

  /**
   * Delete webhook IDs
   * @param {string} key - Storage key (typically 'webhook_ids')
   * @returns {Promise<boolean>} Success status
   */
  async deleteWebhookIds(key) {
    try {
      const deleted = this.webhookIds.delete(key);
      if (deleted) {
        console.log(`Webhook IDs deleted for key: ${key}`);
      }
      return deleted;
    } catch (error) {
      console.error('Error deleting webhook IDs:', error);
      throw error;
    }
  };

  /**
   * Clear all webhook IDs
   * @returns {Promise<boolean>} Success status
   */
  async clearWebhookIds() {
    try {
      this.webhookIds.clear();
      console.log('All webhook IDs cleared');
      return true;
    } catch (error) {
      console.error('Error clearing webhook IDs:', error);
      throw error;
    }
  };

  // ============================================================================
  // SERVICE APP TOKEN MANAGEMENT (Extended)
  // ============================================================================

  /**
   * Store service app access token for an organization
   * @param {string} orgId - Organization ID
   * @param {string} accessToken - Service app access token
   * @returns {Promise<boolean>} Success status
   */
  async setServiceAppToken(orgId, accessToken) {
    try {
      const key = `service_app_token_${orgId}`;
      // Store directly in tokenCache since that's where we retrieve from
      this.tokenCache[key] = accessToken;
      console.log(`Service app access token stored for org: ${orgId}`);
      return true;
    } catch (error) {
      console.error(`Error storing service app access token for org ${orgId}:`, error);
      throw error;
    }
  };

  /**
   * Store service app refresh token for an organization
   * @param {string} orgId - Organization ID
   * @param {string} refreshToken - Service app refresh token
   * @returns {Promise<boolean>} Success status
   */
  async setServiceAppRefreshToken(orgId, refreshToken) {
    try {
      const key = `service_app_refresh_token_${orgId}`;
      // Store directly in tokenCache since that's where we retrieve from
      this.tokenCache[key] = refreshToken;
      console.log(`Service app refresh token stored for org: ${orgId}`);
      return true;
    } catch (error) {
      console.error(`Error storing service app refresh token for org ${orgId}:`, error);
      throw error;
    }
  };

  /**
   * Store service app token expiration for an organization
   * @param {string} orgId - Organization ID
   * @param {string|number} expiresAt - Token expiration timestamp
   * @returns {Promise<boolean>} Success status
   */
  async setServiceAppTokenExpiresAt(orgId, expiresAt) {
    try {
      const key = `service_app_token_expires_${orgId}`;
      // Store directly in tokenCache since that's where we retrieve from
      this.tokenCache[key] = expiresAt;
      console.log(`Service app token expiration stored for org: ${orgId}`);
      return true;
    } catch (error) {
      console.error(`Error storing service app token expiration for org ${orgId}:`, error);
      throw error;
    }
  };

  /**
   * Store service app refresh token expiration for an organization
   * @param {string} orgId - Organization ID
   * @param {string|number} refreshExpiresAt - Refresh token expiration timestamp
   * @returns {Promise<boolean>} Success status
   */
  async setServiceAppTokenRefreshExpiresAt(orgId, refreshExpiresAt) {
    try {
      const key = `service_app_refresh_expires_${orgId}`;
      // Store directly in tokenCache since that's where we retrieve from
      this.tokenCache[key] = refreshExpiresAt;
      console.log(`Service app refresh token expiration stored for org: ${orgId}`);
      return true;
    } catch (error) {
      console.error(`Error storing service app refresh token expiration for org ${orgId}:`, error);
      throw error;
    }
  };

  /**
   * Get service app access token for an organization
   * @param {string} orgId - Organization ID
   * @returns {Promise<string|null>} Access token or null if not found
   */
  async getServiceAppToken(orgId) {
    try {
      const key = `service_app_token_${orgId}`;
      // Use the tokenCache directly since that's where we store the data
      return this.tokenCache[key] || null;
    } catch (error) {
      console.error(`Error getting service app access token for org ${orgId}:`, error);
      return null;
    }
  };

  /**
   * Get service app refresh token for an organization
   * @param {string} orgId - Organization ID
   * @returns {Promise<string|null>} Refresh token or null if not found
   */
  async getServiceAppRefreshToken(orgId) {
    try {
      const key = `service_app_refresh_token_${orgId}`;
      // Use the tokenCache directly since that's where we store the data
      return this.tokenCache[key] || null;
    } catch (error) {
      console.error(`Error getting service app refresh token for org ${orgId}:`, error);
      return null;
    }
  };

  /**
   * Get service app token expiration for an organization
   * @param {string} orgId - Organization ID
   * @returns {Promise<string|number|null>} Expiration timestamp or null if not found
   */
  async getServiceAppTokenExpiresAt(orgId) {
    try {
      const key = `service_app_token_expires_${orgId}`;
      // Use the tokenCache directly since that's where we store the data
      return this.tokenCache[key] || null;
    } catch (error) {
      console.error(`Error getting service app token expiration for org ${orgId}:`, error);
      return null;
    }
  };

  /**
   * Get service app refresh token expiration for an organization
   * @param {string} orgId - Organization ID
   * @returns {Promise<string|number|null>} Refresh expiration timestamp or null if not found
   */
  async getServiceAppTokenRefreshExpiresAt(orgId) {
    try {
      const key = `service_app_refresh_expires_${orgId}`;
      // Use the tokenCache directly since that's where we store the data
      return this.tokenCache[key] || null;
    } catch (error) {
      console.error(`Error getting service app refresh token expiration for org ${orgId}:`, error);
      return null;
    }
  };

  /**
   * Delete service app access token for an organization
   * @param {string} orgId - Organization ID
   * @returns {Promise<boolean>} Success status
   */
  async deleteServiceAppToken(orgId) {
    try {
      const key = `service_app_token_${orgId}`;
      // Delete directly from tokenCache since that's where we store the data
      const deleted = delete this.tokenCache[key];
      if (deleted) {
        console.log(`Service app access token deleted for org: ${orgId}`);
      }
      return deleted;
    } catch (error) {
      console.error(`Error deleting service app access token for org ${orgId}:`, error);
      throw error;
    }
  };

  /**
   * Delete service app refresh token for an organization
   * @param {string} orgId - Organization ID
   * @returns {Promise<boolean>} Success status
   */
  async deleteServiceAppRefreshToken(orgId) {
    try {
      const key = `service_app_refresh_token_${orgId}`;
      // Delete directly from tokenCache since that's where we store the data
      const deleted = delete this.tokenCache[key];
      if (deleted) {
        console.log(`Service app refresh token deleted for org: ${orgId}`);
      }
      return deleted;
    } catch (error) {
      console.error(`Error deleting service app refresh token for org ${orgId}:`, error);
      throw error;
    }
  };

  /**
   * Delete service app token expiration for an organization
   * @param {string} orgId - Organization ID
   * @returns {Promise<boolean>} Success status
   */
  async deleteServiceAppTokenExpiresAt(orgId) {
    try {
      const key = `service_app_token_expires_${orgId}`;
      // Delete directly from tokenCache since that's where we store the data
      const deleted = delete this.tokenCache[key];
      if (deleted) {
        console.log(`Service app token expiration deleted for org: ${orgId}`);
      }
      return deleted;
    } catch (error) {
      console.error(`Error deleting service app token expiration for org ${orgId}:`, error);
      throw error;
    }
  };

  /**
   * Delete service app refresh token expiration for an organization
   * @param {string} orgId - Organization ID
   * @returns {Promise<boolean>} Success status
   */
  async deleteServiceAppTokenRefreshExpiresAt(orgId) {
    try {
      const key = `service_app_refresh_expires_${orgId}`;
      // Delete directly from tokenCache since that's where we store the data
      const deleted = delete this.tokenCache[key];
      if (deleted) {
        console.log(`Service app refresh token expiration deleted for org: ${orgId}`);
      }
      return deleted;
    } catch (error) {
      console.error(`Error deleting service app refresh token expiration for org ${orgId}:`, error);
      throw error;
    }
  };

  /**
   * Get all service app tokens for an organization
   * @param {string} orgId - Organization ID
   * @returns {Promise<Object|null>} Complete service app token data or null if not found
   */
  async getServiceAppTokenData(orgId) {
    try {
      const accessToken = await this.getServiceAppToken(orgId);
      const refreshToken = await this.getServiceAppRefreshToken(orgId);
      const expiresAt = await this.getServiceAppTokenExpiresAt(orgId);
      const refreshExpiresAt = await this.getServiceAppTokenRefreshExpiresAt(orgId);

      if (!accessToken && !refreshToken) {
        return null;
      }

      return {
        orgId,
        accessToken,
        refreshToken,
        expiresAt,
        refreshExpiresAt,
        hasAccessToken: !!accessToken,
        hasRefreshToken: !!refreshToken,
        hasExpiration: !!expiresAt,
        hasRefreshExpiration: !!refreshExpiresAt
      };
    } catch (error) {
      console.error(`Error getting service app token data for org ${orgId}:`, error);
      return null;
    }
  };

  /**
   * Delete all service app token data for an organization
   * @param {string} orgId - Organization ID
   * @returns {Promise<boolean>} Success status
   */
  async deleteServiceAppTokenData(orgId) {
    try {
      const results = await Promise.all([
        this.deleteServiceAppToken(orgId),
        this.deleteServiceAppRefreshToken(orgId),
        this.deleteServiceAppTokenExpiresAt(orgId),
        this.deleteServiceAppTokenRefreshExpiresAt(orgId)
      ]);

      const successCount = results.filter(Boolean).length;
      console.log(`Service app token data deleted for org ${orgId}: ${successCount}/4 items removed`);

      return successCount > 0;
    } catch (error) {
      console.error(`Error deleting service app token data for org ${orgId}:`, error);
      throw error;
    }
  };

  // ============================================================================
  // BYODS SDK COMPATIBILITY METHODS
  // ============================================================================

  /**
   * Get all service app tokens (compatibility with BYODS SDK)
   * @returns {Promise<Array>} Array of service app token objects
   */
  async getServiceAppTokens() {
    try {
      const tokens = [];

      // Check if this.tokenCache exists
      if (!this.tokenCache || typeof this.tokenCache !== 'object') {
        return tokens;
      }

      // Collect all organization IDs from service app token keys
      const orgIds = new Set();

      for (const [key, value] of Object.entries(this.tokenCache)) {
        if (key.startsWith('service_app_token_') ||
            key.startsWith('service_app_refresh_token_') ||
            key.startsWith('service_app_token_expires_') ||
            key.startsWith('service_app_refresh_expires_')) {

          // Extract orgId from the key - use the most specific prefix matching
          let orgId;
          if (key.startsWith('service_app_refresh_expires_')) {
            orgId = key.replace('service_app_refresh_expires_', '');
          } else if (key.startsWith('service_app_token_expires_')) {
            orgId = key.replace('service_app_token_expires_', '');
          } else if (key.startsWith('service_app_refresh_token_')) {
            orgId = key.replace('service_app_refresh_token_', '');
          } else if (key.startsWith('service_app_token_')) {
            orgId = key.replace('service_app_token_', '');
          }

          if (orgId) {
            orgIds.add(orgId);
          }
        }
      }

      // Get all related data for each org
      for (const orgId of orgIds) {
        const tokenData = await this.getServiceAppTokenData(orgId);
        if (tokenData && tokenData.accessToken) {
          tokens.push({
            orgId,
            serviceAppToken: {
              accessToken: tokenData.accessToken,
              refreshToken: tokenData.refreshToken,
              expiresAt: tokenData.expiresAt,
              refreshAccessTokenExpiresAt: tokenData.refreshExpiresAt
            }
          });
        }
      }

      console.log(`Retrieved ${tokens.length} service app tokens`);
      return tokens;
    } catch (error) {
      console.error('Error getting service app tokens:', error);
      return [];
    }
  };

  /**
   * Get service app authorization for a specific organization (compatibility with BYODS SDK)
   * @param {string} orgId - Organization ID
   * @returns {Promise<Object>} Service app authorization object
   */
  async getOrgServiceAppAuthorization(orgId) {
    try {
      const tokenData = await this.getServiceAppTokenData(orgId);

      if (!tokenData || !tokenData.accessToken) {
        throw new Error(`Service App token not found for organization: ${orgId}`);
      }

      const auth = {
        orgId,
        serviceAppToken: {
          accessToken: tokenData.accessToken,
          refreshToken: tokenData.refreshToken,
          expiresAt: tokenData.expiresAt,
          refreshAccessTokenExpiresAt: tokenData.refreshExpiresAt
        }
      };

      console.log(`Retrieved service app authorization for org: ${orgId}`);
      return auth;
    } catch (error) {
      console.error(`Error getting service app authorization for org ${orgId}:`, error);
      throw error;
    }
  };

  /**
   * Get service app ID (compatibility with BYODS SDK)
   * @returns {string} Service app ID
   */
  getServiceAppId() {
    try {
      // This would typically come from environment variables or configuration
      // For now, return a placeholder or get from environment
      const serviceAppId = process.env.SA_CLIENTID || 'service_app_id_not_configured';
      console.log('Service app ID retrieved:', serviceAppId);
      return serviceAppId;
    } catch (error) {
      console.error('Error getting service app ID:', error);
      return 'service_app_id_error';
    }
  };

  /**
   * Get client for organization (compatibility with BYODS SDK)
   * @param {string} orgId - Organization ID
   * @returns {Object} Client object with dataSource methods
   */
  getClientForOrg(orgId) {
    try {
      // This is a simplified client that provides the dataSource interface
      // In a real implementation, this would create a proper BYODS client
      const client = {
        dataSource: {
          async list() {
            // This would make actual API calls using the stored tokens
            // For now, return mock data
            return { data: [] };
          },
          async create(dataSourceConfig) {
            // This would create actual data sources
            // For now, return mock data
            return { data: { id: 'mock_datasource_id', ...dataSourceConfig } };
          }
        }
      };

      console.log(`Client created for org: ${orgId}`);
      return client;
    } catch (error) {
      console.error(`Error creating client for org ${orgId}:`, error);
      throw error;
    }
  };

  /**
   * List all tokens (compatibility with BYODS SDK)
   * @returns {Promise<Array>} Array of token objects
   */
  async listTokens() {
    try {
      return await this.getServiceAppTokens();
    } catch (error) {
      console.error('Error listing tokens:', error);
      return [];
    }
  };

  // ============================================================================
  // UTILITY METHODS
  // ============================================================================

  /**
   * Get storage statistics
   * @returns {Promise<Object>} Storage statistics
   */
  async getStorageStats() {
    try {
      return {
        serviceAppTokens: this.tokens.size,
        integrationTokens: this.integrationTokens.size,
        integrationCredentials: this.integrationCredentials.size,
        webhookIds: this.webhookIds.size,
        totalStorageSize: this.tokens.size + this.integrationTokens.size +
                         this.integrationCredentials.size + this.webhookIds.size
      };
    } catch (error) {
      console.error('Error getting storage stats:', error);
      return null;
    }
  }

  /**
   * Clear all data (service app tokens, integration tokens, credentials, webhook IDs)
   * @returns {Promise<boolean>} Success status
   */
  async clearAll() {
    try {
      // Clear parent class data (service app tokens)
      await super.clearAll();

      // Clear custom data
      await this.clearIntegrationTokens();
      await this.clearIntegrationCredentials();
      await this.clearWebhookIds();

      console.log('All storage cleared successfully');
      return true;
    } catch (error) {
      console.error('Error clearing all storage:', error);
      throw error;
    }
  }

  /**
   * Export all data for backup/restore purposes
   * @returns {Promise<Object>} All stored data
   */
  async exportAll() {
    try {
      const serviceAppTokens = {};
      for (const [key, value] of this.tokens) {
        serviceAppTokens[key] = value;
      }

      const integrationTokens = {};
      for (const [key, value] of this.integrationTokens) {
        integrationTokens[key] = value;
      }

      const integrationCredentials = {};
      for (const [key, value] of this.integrationCredentials) {
        integrationCredentials[key] = value;
      }

      const webhookIds = {};
      for (const [key, value] of this.webhookIds) {
        webhookIds[key] = value;
      }

      return {
        serviceAppTokens,
        integrationTokens,
        integrationCredentials,
        webhookIds,
        exportTimestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error('Error exporting data:', error);
      throw error;
    }
  }

  /**
   * Import data from backup
   * @param {Object} data - Data to import
   * @returns {Promise<boolean>} Success status
   */
  async importAll(data) {
    try {
      // Clear existing data
      await this.clearAll();

      // Import service app tokens
      if (data.serviceAppTokens) {
        for (const [key, value] of Object.entries(data.serviceAppTokens)) {
          await super.setToken(key, value);
        }
      }

      // Import integration tokens
      if (data.integrationTokens) {
        for (const [key, value] of Object.entries(data.integrationTokens)) {
          await this.setIntegrationTokens(key, value);
        }
      }

      // Import integration credentials
      if (data.integrationCredentials) {
        for (const [key, value] of Object.entries(data.integrationCredentials)) {
          await this.setIntegrationCredentials(key, value);
        }
      }

      // Import webhook IDs
      if (data.webhookIds) {
        for (const [key, value] of Object.entries(data.webhookIds)) {
          await this.setWebhookIds(key, value);
        }
      }

      console.log('Data imported successfully');
      return true;
    } catch (error) {
      console.error('Error importing data:', error);
      throw error;
    }
  }
}

module.exports = CustomInMemoryTokenStorageAdapter;
