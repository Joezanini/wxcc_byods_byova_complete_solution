/**
 * BYODS Service
 * Handles OAuth 2.0 flow, webhook management, and data source operations
 */

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const axios = require('axios');
const base64url = require('base64url');
const { BYODS, LOGGER } = require('@webex/byods/dist');
const sharedDataManager = require('../shared/SharedDataManager');

class BYODSService {
  constructor() {
    this.app = null;
    this.server = null;
    this.port = process.env.PORT || 3000;
    this.sdk = null;
    this.isInitialized = false;
    this.isRunning = false;
  }

  /**
   * Initialize BYODS service
   */
  async initialize() {
    try {
      console.log('[BYODSService] Initializing BYODS service...');

      // Create Express app
      this.app = express();

      // Setup middleware
      this.setupMiddleware();

      // Setup routes
      this.setupRoutes();

      // Initialize BYODS SDK
      await this.initializeSDK();

      this.isInitialized = true;
      console.log('[BYODSService] ✅ BYODS service initialized successfully');
    } catch (error) {
      console.error('[BYODSService] ❌ Failed to initialize BYODS service:', error);
      throw error;
    }
  }

  /**
   * Setup Express middleware
   */
  setupMiddleware() {
    this.app.use(helmet());
    this.app.use(cors());
    this.app.use(morgan('combined'));
    this.app.use(express.json({ limit: '10mb' }));
    this.app.use(express.urlencoded({ extended: true }));
  }

  /**
   * Initialize BYODS SDK
   */
  async initializeSDK() {
    const storageAdapter = sharedDataManager.getStorageAdapter();

    this.sdk = new BYODS({
      clientId: process.env.SA_CLIENTID,
      clientSecret: process.env.SA_CLIENTSECRET,
      tokenStorageAdapter: storageAdapter,
      logger: { level: LOGGER.INFO }
    });
  }

  /**
   * Setup Express routes
   */
  setupRoutes() {
    // OAuth routes
    this.app.get('/oauth/authorize', this.handleOAuthAuthorize.bind(this));
    this.app.get('/oauth/callback', this.handleOAuthCallback.bind(this));

    // Webhook routes
    this.app.post('/webhook', this.handleWebhook.bind(this));

    // API routes
    this.app.get('/api/orgs', this.getOrganizations.bind(this));
    this.app.get('/api/orgs/:orgId', this.getOrganization.bind(this));
    this.app.get('/api/orgs/:orgId/token', this.getOrganizationToken.bind(this));
    this.app.get('/api/orgs/:orgId/datasource', this.getDataSource.bind(this));
    this.app.get('/api/orgs/:orgId/datasource/status', this.getDataSourceStatus.bind(this));
    this.app.post('/api/orgs/:orgId/datasource/refresh', this.refreshDataSource.bind(this));
    this.app.get('/api/datasource/service/status', this.getDataSourceServiceStatus.bind(this));

    // Debug routes
    this.app.post('/api/debug/set-service-app-token', this.setServiceAppToken.bind(this));

    // Health check
    this.app.get('/health', this.healthCheck.bind(this));

    // 404 handler
    this.app.use((req, res) => {
      res.status(404).json({ error: 'Endpoint not found' });
    });
  }

  /**
   * Handle OAuth authorization
   */
  async handleOAuthAuthorize(req, res) {
    try {
      // Generate OAuth authorization URL manually since BYODS SDK doesn't provide this method
      const clientId = process.env.INT_CLIENTID;
      const redirectUri = process.env.REDIRECT_URI || 'http://localhost:3000/oauth/callback';
      const scope = 'spark:all spark:applications_token application:webhooks_write application:webhooks_read';
      const state = base64url.encode(JSON.stringify({ timestamp: Date.now() }));

      const authUrl = `https://webexapis.com/v1/authorize?client_id=${clientId}&response_type=code&redirect_uri=${encodeURIComponent(redirectUri)}&scope=${encodeURIComponent(scope)}&state=${state}`;

      res.redirect(authUrl);
    } catch (error) {
      console.error('OAuth authorization error:', error);
      res.status(500).json({ error: 'Failed to get authorization URL' });
    }
  }

  /**
   * Handle OAuth callback
   */
  async handleOAuthCallback(req, res) {
    try {
      const { code, state } = req.query;

      if (!code) {
        return res.status(400).json({ error: 'Authorization code not provided' });
      }

      const tokens = await this.sdk.exchangeCodeForTokens(code);
      const storageAdapter = sharedDataManager.getStorageAdapter();

      await storageAdapter.setIntegrationTokens('integration_tokens', {
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token,
        expiresAt: new Date(Date.now() + tokens.expires_in * 1000),
        timestamp: Date.now()
      });

      res.json({
        success: true,
        message: 'Authorization successful',
        expiresIn: tokens.expires_in
      });
    } catch (error) {
      console.error('OAuth callback error:', error);
      res.status(500).json({ error: 'Failed to exchange code for tokens' });
    }
  }

  /**
   * Handle webhook
   */
  async handleWebhook(req, res) {
    try {
      const { event, data } = req.body;
      console.log('Webhook received:', event, data);

      if (event === 'authorized') {
        await this.handleAuthorizedEvent(data);
      } else if (event === 'deauthorized') {
        await this.handleDeauthorizedEvent(data);
      }

      res.json({ success: true });
    } catch (error) {
      console.error('Webhook error:', error);
      res.status(500).json({ error: 'Webhook processing failed' });
    }
  }

  /**
   * Handle authorized event
   */
  async handleAuthorizedEvent(data) {
    try {
      const { orgId } = data;
      console.log(`Handling authorized event for org: ${orgId}`);

      // Get service app token
      const serviceAppToken = await this.sdk.getServiceAppToken(orgId);

      // Create data source
      const dataSourceService = sharedDataManager.getDataSourceService();
      await dataSourceService.createDataSourceWithRetry(orgId, serviceAppToken);

      console.log(`✅ Data source created for org: ${orgId}`);
    } catch (error) {
      console.error('Error handling authorized event:', error);
    }
  }

  /**
   * Handle deauthorized event
   */
  async handleDeauthorizedEvent(data) {
    try {
      const { orgId } = data;
      console.log(`Handling deauthorized event for org: ${orgId}`);

      // Clean up webhooks
      const storageAdapter = sharedDataManager.getStorageAdapter();
      const webhookIds = await storageAdapter.getWebhookIds();

      if (webhookIds.length > 0) {
        const integrationTokens = await storageAdapter.getIntegrationTokens('integration_tokens');
        if (integrationTokens && integrationTokens.accessToken) {
          await this.cleanupWebhooks(webhookIds, integrationTokens.accessToken);
        }
      }

      console.log(`✅ Cleanup completed for org: ${orgId}`);
    } catch (error) {
      console.error('Error handling deauthorized event:', error);
    }
  }

  /**
   * Get organizations
   */
  async getOrganizations(req, res) {
    try {
      const storageAdapter = sharedDataManager.getStorageAdapter();
      const serviceAppTokens = await storageAdapter.getServiceAppTokens();

      const organizations = serviceAppTokens.map(token => ({
        orgId: token.orgId,
        hasToken: !!token.accessToken,
        expiresAt: token.expiresAt,
        refreshExpiresAt: token.refreshExpiresAt
      }));

      res.json({ organizations });
    } catch (error) {
      console.error('Error getting organizations:', error);
      res.status(500).json({ error: 'Failed to get organizations' });
    }
  }

  /**
   * Get organization details
   */
  async getOrganization(req, res) {
    try {
      const { orgId } = req.params;
      const storageAdapter = sharedDataManager.getStorageAdapter();
      const token = await storageAdapter.getServiceAppToken(orgId);

      if (!token) {
        return res.status(404).json({ error: 'Organization not found' });
      }

      res.json({
        orgId: token.orgId,
        hasToken: !!token.accessToken,
        expiresAt: token.expiresAt,
        refreshExpiresAt: token.refreshExpiresAt
      });
    } catch (error) {
      console.error('Error getting organization:', error);
      res.status(500).json({ error: 'Failed to get organization' });
    }
  }

  /**
   * Get organization token
   */
  async getOrganizationToken(req, res) {
    try {
      const { orgId } = req.params;
      const storageAdapter = sharedDataManager.getStorageAdapter();
      const token = await storageAdapter.getServiceAppToken(orgId);

      if (!token) {
        return res.status(404).json({ error: 'Token not found' });
      }

      res.json({
        orgId: token.orgId,
        accessToken: token.accessToken,
        expiresAt: token.expiresAt,
        refreshExpiresAt: token.refreshExpiresAt
      });
    } catch (error) {
      console.error('Error getting organization token:', error);
      res.status(500).json({ error: 'Failed to get organization token' });
    }
  }

  /**
   * Get data source
   */
  async getDataSource(req, res) {
    try {
      const { orgId } = req.params;
      const dataSourceService = sharedDataManager.getDataSourceService();
      const dataSource = await dataSourceService.getDataSource(orgId);

      res.json(dataSource);
    } catch (error) {
      console.error('Error getting data source:', error);
      res.status(500).json({ error: 'Failed to get data source' });
    }
  }

  /**
   * Get data source status
   */
  async getDataSourceStatus(req, res) {
    try {
      const { orgId } = req.params;
      const dataSourceService = sharedDataManager.getDataSourceService();
      const status = await dataSourceService.getDataSourceStatus(orgId);

      res.json(status);
    } catch (error) {
      console.error('Error getting data source status:', error);
      res.status(500).json({ error: 'Failed to get data source status' });
    }
  }

  /**
   * Refresh data source
   */
  async refreshDataSource(req, res) {
    try {
      const { orgId } = req.params;
      const dataSourceService = sharedDataManager.getDataSourceService();
      const result = await dataSourceService.refreshDataSource(orgId);

      res.json(result);
    } catch (error) {
      console.error('Error refreshing data source:', error);
      res.status(500).json({ error: 'Failed to refresh data source' });
    }
  }

    /**
   * Get data source service status
   */
  async getDataSourceServiceStatus(req, res) {
    try {
      const dataSourceService = sharedDataManager.getDataSourceService();

      // Get status information from available methods
      const jwsTasks = dataSourceService.getAllJWSTokenRefreshTasks();
      const nonceStats = dataSourceService.getNonceStats();
      const config = sharedDataManager.getConfig();

      const status = {
        autoCreateEnabled: dataSourceService.isAutoCreateEnabled(),
        defaultConfig: dataSourceService.getDefaultConfig(),
        retrySettings: {
          maxAttempts: config.dataSource.autoCreate.retryAttempts,
          retryDelayMs: config.dataSource.autoCreate.retryDelayMs
        },
        jwsRefreshTasks: {
          totalTasks: jwsTasks.totalTasks,
          activeTasks: jwsTasks.tasks.length
        },
        nonceManagement: {
          totalNonces: nonceStats.totalNonces,
          cacheSize: nonceStats.cache.length
        },
        timestamp: new Date().toISOString()
      };

      res.json(status);
    } catch (error) {
      console.error('Error getting data source service status:', error);
      res.status(500).json({ error: 'Failed to get data source service status' });
    }
  }

  /**
   * Set service app token (debug endpoint)
   */
  async setServiceAppToken(req, res) {
    try {
      const { orgId, accessToken, expiresAt, refreshExpiresAt } = req.body;

      const storageAdapter = sharedDataManager.getStorageAdapter();
      await storageAdapter.setServiceAppToken(orgId, accessToken);
      await storageAdapter.setServiceAppTokenExpiresAt(orgId, expiresAt);
      await storageAdapter.setServiceAppTokenRefreshExpiresAt(orgId, refreshExpiresAt);

      res.json({ success: true, message: 'Service app token set successfully' });
    } catch (error) {
      console.error('Error setting service app token:', error);
      res.status(500).json({ error: 'Failed to set service app token' });
    }
  }

  /**
   * Health check
   */
  async healthCheck(req, res) {
    res.json({
      status: 'healthy',
      service: 'BYODS',
      timestamp: new Date().toISOString()
    });
  }

  /**
   * Cleanup webhooks
   */
  async cleanupWebhooks(webhookIds, accessToken) {
    try {
      console.log(`Cleaning up ${webhookIds.length} webhooks...`);

      for (const webhookId of webhookIds) {
        try {
          await axios.delete(`https://webexapis.com/v1/webhooks/${webhookId}`, {
            headers: {
              'Authorization': `Bearer ${accessToken}`,
              'Content-Type': 'application/json'
            }
          });
          console.log(`✅ Deleted webhook: ${webhookId}`);
        } catch (error) {
          console.error(`❌ Failed to delete webhook ${webhookId}:`, error.response?.data || error.message);
        }
      }

      // Clear webhook IDs from storage
      const storageAdapter = sharedDataManager.getStorageAdapter();
      await storageAdapter.setWebhookIds([]);

      console.log('✅ Webhook cleanup completed');
    } catch (error) {
      console.error('Error during webhook cleanup:', error);
    }
  }

  /**
   * Start BYODS service
   */
  async start() {
    try {
      if (!this.isInitialized) {
        throw new Error('BYODS service not initialized');
      }

      this.server = this.app.listen(this.port, () => {
        console.log(`🚀 BYODS service running on port ${this.port}`);
        console.log(`📱 Service App ID: ${process.env.SA_CLIENTID}`);
        console.log(`🔗 Webhook URL: ${process.env.WEBHOOK_TARGET_URL || 'Not configured'}`);
        console.log(`🌍 Environment: ${process.env.BYODS_ENVIRONMENT || 'production'}`);
      });

      this.isRunning = true;

      // Setup graceful shutdown
      this.setupGracefulShutdown();

    } catch (error) {
      console.error('[BYODSService] ❌ Failed to start BYODS service:', error);
      throw error;
    }
  }

  /**
   * Stop BYODS service
   */
  async stop() {
    try {
      if (this.server) {
        this.server.close();
        this.server = null;
      }
      this.isRunning = false;
      console.log('[BYODSService] ✅ BYODS service stopped');
    } catch (error) {
      console.error('[BYODSService] ❌ Failed to stop BYODS service:', error);
      throw error;
    }
  }

  /**
   * Setup graceful shutdown
   */
  setupGracefulShutdown() {
    const shutdown = async () => {
      console.log('Shutting down BYODS service gracefully...');

      // Cleanup webhooks
      try {
        const storageAdapter = sharedDataManager.getStorageAdapter();
        const webhookIds = await storageAdapter.getWebhookIds();
        const integrationTokens = await storageAdapter.getIntegrationTokens('integration_tokens');

        if (webhookIds.length > 0 && integrationTokens && integrationTokens.accessToken) {
          await this.cleanupWebhooks(webhookIds, integrationTokens.accessToken);
        }
      } catch (error) {
        console.error('Error during shutdown cleanup:', error);
      }

      await this.stop();
      process.exit(0);
    };

    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);
  }

  /**
   * Get service status
   */
  getStatus() {
    return {
      isInitialized: this.isInitialized,
      isRunning: this.isRunning,
      port: this.port
    };
  }

  /**
   * Get Express app (for integration with other services)
   */
  getApp() {
    return this.app;
  }
}

module.exports = BYODSService;
