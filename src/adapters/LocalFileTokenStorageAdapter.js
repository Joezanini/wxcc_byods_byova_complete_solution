const fs = require('fs').promises;
const path = require('path');
const { TokenStorageAdapter } = require('@webex/byods/dist');

/**
 * Local file-based token storage adapter for development
 * Stores tokens in JSON files in a local directory
 */
class LocalFileTokenStorageAdapter extends TokenStorageAdapter {
  constructor(storageDir = './token-storage') {
    this.storageDir = storageDir;
    this.tokensFile = path.join(storageDir, 'tokens.json');
    this.ensureStorageDir();
  }

  async ensureStorageDir() {
    try {
      await fs.access(this.storageDir);
    } catch (error) {
      await fs.mkdir(this.storageDir, { recursive: true });
    }
  }

  async readTokensFile() {
    try {
      const data = await fs.readFile(this.tokensFile, 'utf8');
      return JSON.parse(data);
    } catch (error) {
      if (error.code === 'ENOENT') {
        // File doesn't exist, return empty object
        return {};
      }
      throw error;
    }
  }

  async writeTokensFile(tokens) {
    await this.ensureStorageDir();
    await fs.writeFile(this.tokensFile, JSON.stringify(tokens, null, 2), 'utf8');
  }

  async setToken(orgId, token) {
    try {
      const tokens = await this.readTokensFile();
      tokens[orgId] = token;
      await this.writeTokensFile(tokens);
      console.log(`Token stored for org: ${orgId}`);
    } catch (error) {
      console.error(`Error storing token for org ${orgId}:`, error);
      throw error;
    }
  }

  async getToken(orgId) {
    try {
      const tokens = await this.readTokensFile();
      const token = tokens[orgId];

      if (!token) {
        throw new Error(`Service App token not found for org ID: ${orgId}`);
      }

      return token;
    } catch (error) {
      if (error.message.includes('Service App token not found')) {
        throw error;
      }
      console.error(`Error retrieving token for org ${orgId}:`, error);
      throw error;
    }
  }

  async listTokens() {
    try {
      const tokens = await this.readTokensFile();
      return Object.values(tokens);
    } catch (error) {
      console.error('Error listing tokens:', error);
      return [];
    }
  }

  async deleteToken(orgId) {
    try {
      const tokens = await this.readTokensFile();
      if (tokens[orgId]) {
        delete tokens[orgId];
        await this.writeTokensFile(tokens);
        console.log(`Token deleted for org: ${orgId}`);
      }
    } catch (error) {
      console.error(`Error deleting token for org ${orgId}:`, error);
      throw error;
    }
  }

  async resetTokens() {
    try {
      await this.writeTokensFile({});
      console.log('All tokens reset');
    } catch (error) {
      console.error('Error resetting tokens:', error);
      throw error;
    }
  }
}

module.exports = LocalFileTokenStorageAdapter;
