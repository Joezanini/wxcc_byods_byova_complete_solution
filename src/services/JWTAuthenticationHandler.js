/**
 * JWT Authentication Handler for gRPC Services
 * Validates JWT tokens from Webex Contact Center
 */

const jwt = require('jsonwebtoken');
const axios = require('axios');
const crypto = require('crypto');

class JWTAuthenticationHandler {
  constructor() {
    this.publicKeys = new Map();
    this.validIssuers = [
      'https://idbrokerbts.webex.com/idb',
      'https://idbrokerbts-eu.webex.com/idb',
      'https://idbroker.webex.com/idb',
      'https://idbroker-eu.webex.com/idb',
      'https://idbroker-b-us.webex.com/idb',
      'https://idbroker-ca.webex.com/idb'
    ];
    this.requiredClaims = [
      'iss', 'aud', 'sub', 'jti', 'com.cisco.datasource.url', 'com.cisco.datasource.schema.uuid'
    ];
    this.expectedSchemaUuid = '5397013b-7920-4ffc-807c-e8a3e0a18f43';
  }

  /**
   * Validate JWT token from gRPC metadata
   * @param {Object} metadata - gRPC metadata
   * @param {string} expectedDatasourceUrl - Expected datasource URL
   * @returns {Object} - Decoded JWT claims
   */
  async validateToken(metadata, expectedDatasourceUrl) {
    try {
      // Extract token from metadata
      const token = this.extractTokenFromMetadata(metadata);
      if (!token) {
        throw new Error('No authorization token found in metadata');
      }

      // Decode token header to get issuer
      const decodedHeader = jwt.decode(token, { complete: true });
      if (!decodedHeader || !decodedHeader.header.kid) {
        throw new Error('Invalid token format - missing kid in header');
      }

      const issuer = decodedHeader.payload.iss;
      if (!this.validIssuers.includes(issuer)) {
        throw new Error(`Invalid issuer: ${issuer}`);
      }

      // Fetch public key
      const publicKey = await this.fetchPublicKey(issuer, decodedHeader.header.kid);

      // Verify token
      const decoded = jwt.verify(token, publicKey, {
        issuer: issuer,
        algorithms: ['RS256']
      });

      // Validate required claims
      this.validateClaims(decoded, expectedDatasourceUrl);

      console.log('✅ JWT token validated successfully for org:', decoded.sub);
      return decoded;
    } catch (error) {
      console.error('❌ JWT validation failed:', error.message);
      throw new Error(`JWT validation failed: ${error.message}`);
    }
  }

  /**
   * Extract token from gRPC metadata
   * @param {Object} metadata - gRPC metadata
   * @returns {string|null} - JWT token
   */
  extractTokenFromMetadata(metadata) {
    const authHeader = metadata.get('authorization');
    if (!authHeader) {
      return null;
    }

    // Handle both "Bearer token" and "token" formats
    const token = authHeader.startsWith('Bearer ')
      ? authHeader.substring(7)
      : authHeader;

    return token;
  }

  /**
   * Fetch public key from issuer
   * @param {string} issuer - JWT issuer
   * @param {string} kid - Key ID
   * @returns {string} - Public key
   */
  async fetchPublicKey(issuer, kid) {
    const cacheKey = `${issuer}:${kid}`;

    // Check cache first
    if (this.publicKeys.has(cacheKey)) {
      return this.publicKeys.get(cacheKey);
    }

    try {
      // Fetch JWKS from issuer
      const jwksUrl = `${issuer}/.well-known/jwks.json`;
      console.log('Fetching JWKS from:', jwksUrl);

      const response = await axios.get(jwksUrl, { timeout: 5000 });
      const jwks = response.data;

      // Find the key with matching kid
      const key = jwks.keys.find(k => k.kid === kid);
      if (!key) {
        throw new Error(`Key with kid ${kid} not found in JWKS`);
      }

      // Convert JWK to PEM format
      const publicKey = this.jwkToPem(key);

      // Cache the key
      this.publicKeys.set(cacheKey, publicKey);

      console.log('✅ Public key fetched and cached for kid:', kid);
      return publicKey;
    } catch (error) {
      console.error('❌ Error fetching public key:', error.message);
      throw new Error(`Failed to fetch public key: ${error.message}`);
    }
  }

  /**
   * Convert JWK to PEM format
   * @param {Object} jwk - JSON Web Key
   * @returns {string} - PEM formatted public key
   */
  jwkToPem(jwk) {
    try {
      // Create public key from JWK
      const key = crypto.createPublicKey({
        key: {
          kty: jwk.kty,
          n: jwk.n,
          e: jwk.e,
          alg: jwk.alg,
          use: jwk.use
        },
        format: 'jwk'
      });

      return key.export({ type: 'spki', format: 'pem' });
    } catch (error) {
      console.error('❌ Error converting JWK to PEM:', error.message);
      throw new Error(`Failed to convert JWK to PEM: ${error.message}`);
    }
  }

  /**
   * Validate required claims
   * @param {Object} claims - JWT claims
   * @param {string} expectedDatasourceUrl - Expected datasource URL
   */
  validateClaims(claims, expectedDatasourceUrl) {
    // Check required claims
    for (const claim of this.requiredClaims) {
      if (!claims[claim]) {
        throw new Error(`Missing required claim: ${claim}`);
      }
    }

    // Validate datasource URL
    if (claims['com.cisco.datasource.url'] !== expectedDatasourceUrl) {
      throw new Error(`Datasource URL mismatch. Expected: ${expectedDatasourceUrl}, Got: ${claims['com.cisco.datasource.url']}`);
    }

    // Validate schema UUID
    if (claims['com.cisco.datasource.schema.uuid'] !== this.expectedSchemaUuid) {
      throw new Error(`Schema UUID mismatch. Expected: ${this.expectedSchemaUuid}, Got: ${claims['com.cisco.datasource.schema.uuid']}`);
    }

    // Validate expiration
    const now = Math.floor(Date.now() / 1000);
    if (claims.exp && claims.exp < now) {
      throw new Error('Token has expired');
    }

    // Validate not before
    if (claims.nbf && claims.nbf > now) {
      throw new Error('Token is not yet valid');
    }

    console.log('✅ All JWT claims validated successfully');
  }

  /**
   * Clear cached public keys
   */
  clearCache() {
    this.publicKeys.clear();
    console.log('✅ JWT public key cache cleared');
  }

  /**
   * Get cache statistics
   * @returns {Object} - Cache statistics
   */
  getCacheStats() {
    return {
      cachedKeys: this.publicKeys.size,
      validIssuers: this.validIssuers.length,
      requiredClaims: this.requiredClaims.length
    };
  }
}

module.exports = JWTAuthenticationHandler;
