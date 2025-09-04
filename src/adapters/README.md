# Custom In-Memory Token Storage Adapter

A custom storage adapter that extends the BYODS SDK's `InMemoryTokenStorageAdapter` with additional functionality for storing integration tokens, refresh tokens, client credentials, and webhook IDs.

## Overview

This adapter provides a complete in-memory storage solution for both service app tokens (inherited from the parent class) and integration app tokens/credentials. It's designed to work seamlessly with the BYODS SDK while adding the storage capabilities needed for OAuth 2.0 flows and webhook management.

## Features

- **Service App Token Storage**: Inherits all functionality from `InMemoryTokenStorageAdapter`
- **Integration Token Storage**: Store and manage OAuth access/refresh tokens
- **Integration Credentials**: Store client ID and client secret
- **Webhook ID Management**: Track webhook IDs for cleanup operations
- **Utility Methods**: Backup/restore, statistics, and bulk operations
- **Error Handling**: Comprehensive error handling with logging

## Installation

The adapter is included in your project at `src/adapters/CustomInMemoryTokenStorageAdapter.js`.

## Usage

### Basic Initialization

```javascript
const CustomInMemoryTokenStorageAdapter = require('./src/adapters/CustomInMemoryTokenStorageAdapter');

// Initialize the adapter
const storageAdapter = new CustomInMemoryTokenStorageAdapter();

// Use with BYODS SDK
const sdk = new BYODS({
  clientId: process.env.SA_CLIENTID,
  clientSecret: process.env.SA_CLIENTSECRET,
  tokenStorageAdapter: storageAdapter,
  logger: { level: LOGGER.INFO }
});
```

### Integration Token Management

#### Store Integration Tokens

```javascript
// Store OAuth tokens
await storageAdapter.setIntegrationTokens('integration_tokens', {
  accessToken: 'your_access_token',
  refreshToken: 'your_refresh_token',
  expiresAt: new Date(Date.now() + 3600000), // 1 hour from now
  timestamp: new Date()
});
```

#### Retrieve Integration Tokens

```javascript
// Get stored tokens
const tokens = await storageAdapter.getIntegrationTokens('integration_tokens');
if (tokens) {
  console.log('Access Token:', tokens.accessToken);
  console.log('Refresh Token:', tokens.refreshToken);
  console.log('Expires At:', tokens.expiresAt);
}
```

#### Delete Integration Tokens

```javascript
// Delete specific tokens
await storageAdapter.deleteIntegrationTokens('integration_tokens');

// Clear all integration tokens
await storageAdapter.clearIntegrationTokens();
```

### Integration Credentials Management

#### Store Client Credentials

```javascript
// Store integration app credentials
await storageAdapter.setIntegrationCredentials('integration_credentials', {
  clientId: 'your_client_id',
  clientSecret: 'your_client_secret',
  timestamp: new Date()
});
```

#### Retrieve Client Credentials

```javascript
// Get stored credentials
const credentials = await storageAdapter.getIntegrationCredentials('integration_credentials');
if (credentials) {
  console.log('Client ID:', credentials.clientId);
  console.log('Client Secret:', credentials.clientSecret);
}
```

#### Delete Client Credentials

```javascript
// Delete specific credentials
await storageAdapter.deleteIntegrationCredentials('integration_credentials');

// Clear all credentials
await storageAdapter.clearIntegrationCredentials();
```

### Webhook ID Management

#### Store Webhook IDs

```javascript
// Store webhook IDs
await storageAdapter.setWebhookIds('webhook_ids', [
  {
    id: 'webhook_123',
    type: 'authorized',
    createdAt: new Date().toISOString()
  },
  {
    id: 'webhook_456',
    type: 'deauthorized',
    createdAt: new Date().toISOString()
  }
]);
```

#### Retrieve Webhook IDs

```javascript
// Get stored webhook IDs
const webhooks = await storageAdapter.getWebhookIds('webhook_ids');
console.log(`Found ${webhooks.length} webhooks`);
webhooks.forEach(webhook => {
  console.log(`- ${webhook.type}: ${webhook.id}`);
});
```

#### Delete Webhook IDs

```javascript
// Delete specific webhook IDs
await storageAdapter.deleteWebhookIds('webhook_ids');

// Clear all webhook IDs
await storageAdapter.clearWebhookIds();
```

### Utility Methods

#### Get Storage Statistics

```javascript
// Get comprehensive storage statistics
const stats = await storageAdapter.getStorageStats();
console.log('Storage Statistics:', stats);
// Output:
// {
//   serviceAppTokens: 5,
//   integrationTokens: 1,
//   integrationCredentials: 1,
//   webhookIds: 2,
//   totalStorageSize: 9
// }
```

#### Clear All Data

```javascript
// Clear everything (service app tokens, integration tokens, credentials, webhook IDs)
await storageAdapter.clearAll();
```

#### Export/Import Data

```javascript
// Export all data for backup
const backup = await storageAdapter.exportAll();
console.log('Backup created:', backup.exportTimestamp);

// Import data from backup
await storageAdapter.importAll(backup);
```

## API Reference

### Integration Token Methods

| Method | Description | Parameters | Returns |
|--------|-------------|------------|---------|
| `setIntegrationTokens(key, tokenData)` | Store integration tokens | `key: string`, `tokenData: Object` | `Promise<boolean>` |
| `getIntegrationTokens(key)` | Retrieve integration tokens | `key: string` | `Promise<Object\|null>` |
| `deleteIntegrationTokens(key)` | Delete integration tokens | `key: string` | `Promise<boolean>` |
| `clearIntegrationTokens()` | Clear all integration tokens | None | `Promise<boolean>` |

### Integration Credentials Methods

| Method | Description | Parameters | Returns |
|--------|-------------|------------|---------|
| `setIntegrationCredentials(key, credentials)` | Store client credentials | `key: string`, `credentials: Object` | `Promise<boolean>` |
| `getIntegrationCredentials(key)` | Retrieve client credentials | `key: string` | `Promise<Object\|null>` |
| `deleteIntegrationCredentials(key)` | Delete client credentials | `key: string` | `Promise<boolean>` |
| `clearIntegrationCredentials()` | Clear all credentials | None | `Promise<boolean>` |

### Webhook ID Methods

| Method | Description | Parameters | Returns |
|--------|-------------|------------|---------|
| `setWebhookIds(key, webhookIds)` | Store webhook IDs | `key: string`, `webhookIds: Array` | `Promise<boolean>` |
| `getWebhookIds(key)` | Retrieve webhook IDs | `key: string` | `Promise<Array>` |
| `deleteWebhookIds(key)` | Delete webhook IDs | `key: string` | `Promise<boolean>` |
| `clearWebhookIds()` | Clear all webhook IDs | None | `Promise<boolean>` |

### Extended Service App Token Methods

| Method | Description | Parameters | Returns |
|--------|-------------|------------|---------|
| `setServiceAppToken(orgId, accessToken)` | Store service app access token | `orgId: string`, `accessToken: string` | `Promise<boolean>` |
| `setServiceAppRefreshToken(orgId, refreshToken)` | Store service app refresh token | `orgId: string`, `refreshToken: string` | `Promise<boolean>` |
| `setServiceAppTokenExpiresAt(orgId, expiresAt)` | Store token expiration | `orgId: string`, `expiresAt: string\|number` | `Promise<boolean>` |
| `setServiceAppTokenRefreshExpiresAt(orgId, refreshExpiresAt)` | Store refresh token expiration | `orgId: string`, `refreshExpiresAt: string\|number` | `Promise<boolean>` |
| `getServiceAppToken(orgId)` | Get service app access token | `orgId: string` | `Promise<string\|null>` |
| `getServiceAppRefreshToken(orgId)` | Get service app refresh token | `orgId: string` | `Promise<string\|null>` |
| `getServiceAppTokenExpiresAt(orgId)` | Get token expiration | `orgId: string` | `Promise<string\|number\|null>` |
| `getServiceAppTokenRefreshExpiresAt(orgId)` | Get refresh token expiration | `orgId: string` | `Promise<string\|number\|null>` |
| `deleteServiceAppToken(orgId)` | Delete service app access token | `orgId: string` | `Promise<boolean>` |
| `deleteServiceAppRefreshToken(orgId)` | Delete service app refresh token | `orgId: string` | `Promise<boolean>` |
| `deleteServiceAppTokenExpiresAt(orgId)` | Delete token expiration | `orgId: string` | `Promise<boolean>` |
| `deleteServiceAppTokenRefreshExpiresAt(orgId)` | Delete refresh token expiration | `orgId: string` | `Promise<boolean>` |
| `getServiceAppTokenData(orgId)` | Get all token data for org | `orgId: string` | `Promise<Object\|null>` |
| `deleteServiceAppTokenData(orgId)` | Delete all token data for org | `orgId: string` | `Promise<boolean>` |

### BYODS SDK Compatibility Methods

| Method | Description | Parameters | Returns |
|--------|-------------|------------|---------|
| `getServiceAppTokens()` | Get all service app tokens (compatibility) | None | `Promise<Array>` |
| `getOrgServiceAppAuthorization(orgId)` | Get service app auth for org (compatibility) | `orgId: string` | `Promise<Object>` |
| `getServiceAppId()` | Get service app ID (compatibility) | None | `string` |
| `getClientForOrg(orgId)` | Get client for organization (compatibility) | `orgId: string` | `Object` |
| `listTokens()` | List all tokens (compatibility) | None | `Promise<Array>` |

### Utility Methods

| Method | Description | Parameters | Returns |
|--------|-------------|------------|---------|
| `getStorageStats()` | Get storage statistics | None | `Promise<Object>` |
| `clearAll()` | Clear all data | None | `Promise<boolean>` |
| `exportAll()` | Export all data | None | `Promise<Object>` |
| `importAll(data)` | Import data from backup | `data: Object` | `Promise<boolean>` |

## Data Structures

### Integration Tokens

```javascript
{
  accessToken: "string",      // OAuth access token
  refreshToken: "string",     // OAuth refresh token
  expiresAt: Date,            // Token expiration date
  timestamp: Date             // Token creation timestamp
}
```

### Integration Credentials

```javascript
{
  clientId: "string",         // Integration app client ID
  clientSecret: "string",     // Integration app client secret
  timestamp: Date             // Credentials creation timestamp
}
```

### Webhook IDs

```javascript
[
  {
    id: "string",             // Webex webhook ID
    type: "string",           // Webhook type (e.g., "authorized", "deauthorized")
    createdAt: "string"       // ISO timestamp string
  }
]
```

## Error Handling

All methods include comprehensive error handling:

- **Try-catch blocks** around all operations
- **Detailed error logging** with context
- **Graceful fallbacks** (returning `null` or empty arrays)
- **Promise rejection** for critical errors

## Logging

The adapter provides detailed logging for debugging:

- **Initialization**: Confirms adapter creation
- **Operations**: Logs all storage operations with details
- **Errors**: Comprehensive error logging with context
- **Statistics**: Logs storage statistics for monitoring

## Best Practices

### Key Naming Convention

Use consistent key names for different types of data:

```javascript
// Integration tokens
await storageAdapter.setIntegrationTokens('integration_tokens', tokenData);

// Integration credentials
await storageAdapter.setIntegrationCredentials('integration_credentials', credentials);

// Webhook IDs
await storageAdapter.setWebhookIds('webhook_ids', webhookArray);
```

### Error Handling

Always handle potential errors:

```javascript
try {
  const tokens = await storageAdapter.getIntegrationTokens('integration_tokens');
  if (tokens) {
    // Use tokens
  } else {
    // Handle missing tokens
  }
} catch (error) {
  console.error('Failed to retrieve tokens:', error);
  // Handle error appropriately
}
```

### Data Validation

Validate data before storage:

```javascript
const tokenData = {
  accessToken: response.data.access_token,
  refreshToken: response.data.refresh_token,
  expiresAt: new Date(Date.now() + (response.data.expires_in * 1000)),
  timestamp: new Date()
};

// Validate required fields
if (!tokenData.accessToken || !tokenData.refreshToken) {
  throw new Error('Missing required token data');
}

await storageAdapter.setIntegrationTokens('integration_tokens', tokenData);
```

## Migration from InMemoryTokenStorageAdapter

If you're currently using the standard `InMemoryTokenStorageAdapter`, you can easily migrate:

```javascript
// Before
const storageAdapter = new InMemoryTokenStorageAdapter();

// After
const storageAdapter = new CustomInMemoryTokenStorageAdapter();

// All existing functionality continues to work
// Plus you get new methods for integration data
```

## Performance Considerations

- **In-Memory Storage**: All data is stored in memory for fast access
- **Map Data Structures**: Uses JavaScript Maps for efficient key-value operations
- **Async Operations**: All methods are async for consistency and future extensibility
- **Minimal Overhead**: Lightweight wrapper around the parent class

## Limitations

- **Memory Only**: Data is lost when the server restarts
- **Single Instance**: Not suitable for multi-server deployments
- **No Persistence**: No automatic persistence to disk or database

## Future Enhancements

Potential improvements for future versions:

- **File Persistence**: Add option to persist data to disk
- **Database Backend**: Support for various database systems
- **Encryption**: Encrypt sensitive data in memory
- **Compression**: Compress large data sets
- **TTL Support**: Automatic expiration of stored data

## Support

For issues or questions about this adapter:

1. Check the error logs for detailed information
2. Verify your data structures match the expected format
3. Ensure all required dependencies are installed
4. Review the BYODS SDK documentation for parent class functionality
