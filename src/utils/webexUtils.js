const base64url = require('base64url');
const axios = require('axios');

/**
 * Generate application ID for Webex Service App
 * @param {string} clientId - The service app client ID
 * @returns {string} - Base64 encoded application ID
 */
function generateApplicationId(clientId) {
  const prefix = "ciscospark://us/APPLICATION/";
  return base64url(prefix + clientId);
}

/**
 * Extract organization ID from encoded value
 * @param {string} encodedValue - The encoded value from webhook event
 * @returns {string} - The organization ID
 */
function getOrgId(encodedValue) {
  try {
    const decodedValue = base64url.decode(encodedValue);
    const parts = decodedValue.split("/");
    if (parts.length >= 5) {
      return parts[4];
    }
    throw new Error('Invalid encoded value format');
  } catch (error) {
    throw new Error(`Failed to decode org ID: ${error.message}`);
  }
}

/**
 * Exchange OAuth authorization code for access tokens
 * @param {string} code - The authorization code
 * @param {Object} config - Configuration object
 * @returns {Promise<Object>} - Token response
 */
async function exchangeCodeForTokens(code, config) {
  try {
    const response = await axios.post(
      config.webex.api.tokenEndpoint,
      new URLSearchParams({
        grant_type: 'authorization_code',
        code: code,
        client_id: config.webex.integration.clientId,
        client_secret: config.webex.integration.clientSecret,
        redirect_uri: config.webex.oauth.redirectUri
      }),
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        }
      }
    );

    return response.data;
  } catch (error) {
    if (error.response) {
      throw new Error(`OAuth token exchange failed: ${error.response.status} - ${error.response.data?.error || 'Unknown error'}`);
    }
    throw new Error(`OAuth token exchange failed: ${error.message}`);
  }
}

/**
 * Refresh integration access tokens
 * @param {string} refreshToken - The refresh token
 * @param {Object} config - Configuration object
 * @returns {Promise<Object>} - New token response
 */
async function refreshIntegrationTokens(refreshToken, config) {
  try {
    const response = await axios.post(
      config.webex.api.tokenEndpoint,
      new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
        client_id: config.webex.integration.clientId,
        client_secret: config.webex.integration.clientSecret
      }),
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        }
      }
    );

    return response.data;
  } catch (error) {
    if (error.response) {
      throw new Error(`Token refresh failed: ${error.response.status} - ${error.response.data?.error || 'Unknown error'}`);
    }
    throw new Error(`Token refresh failed: ${error.message}`);
  }
}

/**
 * Create a Webex webhook
 * @param {Object} webhookData - Webhook configuration
 * @param {string} accessToken - Integration access token
 * @param {Object} config - Configuration object
 * @returns {Promise<Object>} - Created webhook response
 */
async function createWebhook(webhookData, accessToken, config) {
  try {
    const response = await axios.post(
      `${config.webex.api.baseUrl}/webhooks`,
      webhookData,
      {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      }
    );

    return response.data;
  } catch (error) {
    if (error.response) {
      throw new Error(`Webhook creation failed: ${error.response.status} - ${error.response.data?.error || 'Unknown error'}`);
    }
    throw new Error(`Webhook creation failed: ${error.message}`);
  }
}

/**
 * Get service app token for an organization
 * @param {string} applicationId - The service app application ID
 * @param {string} orgId - The organization ID
 * @param {string} accessToken - Integration access token
 * @param {Object} config - Configuration object
 * @returns {Promise<Object>} - Service app token response
 */
async function getServiceAppToken(applicationId, orgId, accessToken, config) {
  try {
    const response = await axios.post(
      `${config.webex.api.baseUrl}/applications/${applicationId}/token`,
      {
        clientId: config.webex.serviceApp.clientId,
        clientSecret: config.webex.serviceApp.clientSecret,
        targetOrgId: orgId
      },
      {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      }
    );

    return response.data;
  } catch (error) {
    if (error.response) {
      throw new Error(`Service app token request failed: ${error.response.status} - ${error.response.data?.error || 'Unknown error'}`);
    }
    throw new Error(`Service app token request failed: ${error.message}`);
  }
}

/**
 * Validate webhook signature (if webhook secret is configured)
 * @param {string} signature - The webhook signature
 * @param {string} body - The request body
 * @param {string} secret - The webhook secret
 * @returns {boolean} - Whether the signature is valid
 */
function validateWebhookSignature(signature, body, secret) {
  if (!secret) {
    // If no secret is configured, accept all webhooks (development mode)
    return true;
  }

  // In production, implement proper signature validation
  // This is a placeholder for the actual implementation
  const crypto = require('crypto');
  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(body)
    .digest('hex');

  return crypto.timingSafeEqual(
    Buffer.from(signature.replace('sha256=', ''), 'hex'),
    Buffer.from(expectedSignature, 'hex')
  );
}

/**
 * Generate a random nonce for data source operations
 * @returns {string} - Random nonce
 */
function generateNonce() {
  return require('crypto').randomUUID();
}

module.exports = {
  generateApplicationId,
  getOrgId,
  exchangeCodeForTokens,
  refreshIntegrationTokens,
  createWebhook,
  getServiceAppToken,
  validateWebhookSignature,
  generateNonce
};
