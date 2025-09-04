# BYODS SDK Developer Guide

## Table of Contents

- [Introduction](#introduction)
- [Installation](#installation)
- [Quick Start](#quick-start)
- [Core Concepts](#core-concepts)
- [SDK Configuration](#sdk-configuration)
- [Main SDK Class](#main-sdk-class)
- [Token Management](#token-management)
- [Base Client](#base-client)
- [Data Source Client](#data-source-client)
- [Token Storage Adapters](#token-storage-adapters)
- [Logging](#logging)
- [Error Handling](#error-handling)
- [Environment Configuration](#environment-configuration)
- [Complete Examples](#complete-examples)
- [API Reference](#api-reference)

## Introduction

The **Bring Your Own Data Source (BYODS)** Node.js SDK is a comprehensive toolkit that enables developers to integrate their data sources with the Webex BYODS system. This SDK abstracts away the complexities of authentication, token management, and API interactions, allowing you to focus on building robust data source applications.

### Key Features

- **Automatic Token Management**: Handles OAuth2 token lifecycle including refresh and storage
- **JWS Token Verification**: Built-in JWT Web Signature verification for secure data exchange
- **Flexible Storage**: Customizable token storage adapters (in-memory, database, etc.)
- **Data Source CRUD Operations**: Complete management of data source lifecycle
- **Auto-refresh Capabilities**: Automatic JWS token refresh with configurable intervals
- **Environment Support**: Production and integration environment support
- **Comprehensive Logging**: Configurable logging levels for debugging and monitoring

## Installation

### Prerequisites

- Node.js 16+
- npm or yarn package manager

### Install the SDK

```bash
npm install @webex/byods
```

Or using yarn:

```bash
yarn add @webex/byods
```

## Quick Start

```typescript
import { BYODS, InMemoryTokenStorageAdapter, LOGGER } from '@webex/byods';

// Initialize the SDK
const sdk = new BYODS({
  clientId: 'your-client-id',
  clientSecret: 'your-client-secret',
  tokenStorageAdapter: new InMemoryTokenStorageAdapter(),
  logger: { level: LOGGER.INFO }
});

// Get a client for a specific organization
const client = sdk.getClientForOrg('your-org-id');

// Use the client to interact with data sources
const dataSources = await client.dataSource.list();
```

## Core Concepts

### 1. **BYODS SDK** (`BYODS` class)
The main entry point that handles initialization, JWS token verification, and provides organization-specific clients.

### 2. **Token Manager** (`TokenManager` class)
Manages the lifecycle of service app tokens including acquisition, refresh, and storage.

### 3. **Base Client** (`BaseClient` class)
Provides HTTP client functionality for making authenticated API requests to Webex APIs.

### 4. **Data Source Client** (`DataSourceClient` class)
Handles all data source-related operations (CRUD operations, JWS token refresh scheduling).

### 5. **Token Storage Adapter** (`TokenStorageAdapter` interface)
Abstracts token storage, allowing you to implement custom storage solutions.

## SDK Configuration

### Configuration Options

```typescript
interface SDKConfig {
  clientId: string;                    // Required: Your service app client ID
  clientSecret: string;                // Required: Your service app client secret
  tokenStorageAdapter?: TokenStorageAdapter;  // Optional: Custom token storage
  logger?: LoggerConfig;               // Optional: Logging configuration
}
```

### Environment Configuration

The SDK automatically detects the environment based on the `BYODS_ENVIRONMENT` environment variable:

```bash
# For production (default)
export BYODS_ENVIRONMENT=production

# For integration/testing
export BYODS_ENVIRONMENT=integration
```

**Note**: If not set, the SDK defaults to production environment.

## Main SDK Class

### BYODS Constructor

```typescript
const sdk = new BYODS({
  clientId: 'your-client-id',
  clientSecret: 'your-client-secret',
  tokenStorageAdapter: new InMemoryTokenStorageAdapter(),
  logger: { level: LOGGER.INFO }
});
```

### Methods

#### `verifyJWSToken(jws: string): Promise<JWSTokenVerificationResult>`

Verifies a JWS token using the appropriate public key for your environment.

```typescript
const result = await sdk.verifyJWSToken('your-jws-token');
if (result.isValid) {
  console.log('Token is valid');
} else {
  console.log('Token verification failed:', result.error);
}
```

**Returns**: `Promise<JWSTokenVerificationResult>`
- `isValid: boolean` - Whether the token is valid
- `error?: string` - Error message if validation fails

#### `getClientForOrg(orgId: string): BaseClient`

Creates a client instance for a specific organization.

```typescript
const client = sdk.getClientForOrg('org-123');
```

**Parameters**:
- `orgId: string` - The unique identifier of the organization

**Returns**: `BaseClient` - A configured client for the specified organization

## Token Management

The `TokenManager` class handles all aspects of service app token lifecycle.

### Key Methods

#### `getServiceAppTokenUsingPAT(orgId: string, personalAccessToken: string, headers?: Record<string, string>): Promise<void>`

Retrieves a new service app token using a personal access token (PAT).

```typescript
await sdk.tokenManager.getServiceAppTokenUsingPAT(
  'org-123',
  'your-personal-access-token'
);
```

**Parameters**:
- `orgId: string` - Organization ID
- `personalAccessToken: string` - Personal access token with `spark:applications_token` scope
- `headers?: Record<string, string>` - Optional additional headers

#### `refreshServiceAppAccessToken(orgId: string, headers?: Record<string, string>): Promise<void>`

Refreshes an expired access token using the stored refresh token.

```typescript
await sdk.tokenManager.refreshServiceAppAccessToken('org-123');
```

#### `saveServiceAppRegistrationData(orgId: string, refreshToken: string, headers?: Record<string, string>): Promise<void>`

Saves service app registration data using a refresh token.

```typescript
await sdk.tokenManager.saveServiceAppRegistrationData(
  'org-123',
  'your-refresh-token'
);
```

#### `getOrgServiceAppAuthorization(orgId: string): Promise<OrgServiceAppAuthorization>`

Retrieves the current service app authorization for an organization.

```typescript
const auth = await sdk.tokenManager.getOrgServiceAppAuthorization('org-123');
console.log('Access token expires at:', auth.serviceAppToken.expiresAt);
```

#### `listTokens(): Promise<OrgServiceAppAuthorization[]>`

Lists all stored tokens across all organizations.

```typescript
const tokens = await sdk.tokenManager.listTokens();
tokens.forEach(token => {
  console.log(`Org ${token.orgId}: ${token.serviceAppToken.accessToken}`);
});
```

#### `deleteToken(orgId: string): Promise<void>`

Deletes a token for a specific organization.

```typescript
await sdk.tokenManager.deleteToken('org-123');
```

#### `resetTokens(): Promise<void>`

Removes all stored tokens.

```typescript
await sdk.tokenManager.resetTokens();
```

#### `getServiceAppId(): string`

Returns the service app ID (base64 encoded).

```typescript
const serviceAppId = sdk.tokenManager.getServiceAppId();
```

## Base Client

The `BaseClient` class provides HTTP client functionality for making authenticated API requests.

### HTTP Methods

#### `get<T>(endpoint: string, headers?: Record<string, string>): Promise<ApiResponse<T>>`

Makes a GET request to the specified endpoint.

```typescript
const response = await client.get('/users/me');
const userData = response.data;
```

#### `post<T>(endpoint: string, body: Record<string, any>, headers?: Record<string, string>): Promise<ApiResponse<T>>`

Makes a POST request with JSON body.

```typescript
const response = await client.post('/messages', {
  toPersonId: 'user-123',
  text: 'Hello from BYODS SDK!'
});
```

#### `put<T>(endpoint: string, body: Record<string, any>, headers?: Record<string, string>): Promise<ApiResponse<T>>`

Makes a PUT request with JSON body.

```typescript
const response = await client.put('/users/me', {
  displayName: 'Updated Name'
});
```

#### `patch<T>(endpoint: string, body: Record<string, any>, headers?: Record<string, string>): Promise<ApiResponse<T>>`

Makes a PATCH request with JSON body.

```typescript
const response = await client.patch('/users/me', {
  displayName: 'Partially Updated Name'
});
```

#### `delete<T>(endpoint: string, headers?: Record<string, string>): Promise<ApiResponse<T>>`

Makes a DELETE request.

```typescript
const response = await client.delete('/messages/message-123');
```

#### `request<T>(endpoint: string, options: HttpRequestInit): Promise<ApiResponse<T>>`

Makes a custom HTTP request with full control over method, headers, and body.

```typescript
const response = await client.request('/custom-endpoint', {
  method: 'POST',
  headers: { 'Custom-Header': 'value' },
  body: 'custom body content'
});
```

#### `getHttpClientForOrg(): HttpClient`

Returns an HTTP client interface for the organization.

```typescript
const httpClient = client.getHttpClientForOrg();
const response = await httpClient.get('/endpoint');
```

## Data Source Client

The `DataSourceClient` class handles all data source-related operations.

### Data Source Operations

#### `create(dataSourcePayload: DataSourceRequest): Promise<ApiResponse<DataSourceResponse>>`

Creates a new data source.

```typescript
const dataSource = await client.dataSource.create({
  schemaId: 'schema-123',
  url: 'https://your-datasource.com/api',
  audience: 'your-audience',
  subject: 'your-subject',
  nonce: 'unique-nonce-123',
  tokenLifetimeMinutes: 60
});
```

#### `get(id: string): Promise<ApiResponse<DataSourceResponse>>`

Retrieves a data source by ID.

```typescript
const dataSource = await client.dataSource.get('datasource-123');
```

#### `list(): Promise<ApiResponse<DataSourceResponse[]>>`

Lists all data sources.

```typescript
const dataSources = await client.dataSource.list();
dataSources.data.forEach(ds => {
  console.log(`Data Source: ${ds.id} - ${ds.status}`);
});
```

#### `update(id: string, dataSourcePayload: DataSourceUpdateRequest): Promise<ApiResponse<DataSourceResponse>>`

Updates an existing data source.

```typescript
const updatedDataSource = await client.dataSource.update('datasource-123', {
  schemaId: 'schema-123',
  url: 'https://updated-datasource.com/api',
  audience: 'updated-audience',
  subject: 'updated-subject',
  nonce: 'new-nonce-456',
  tokenLifetimeMinutes: 120,
  status: 'active'
});
```

#### `delete(id: string): Promise<ApiResponse<void>>`

Deletes a data source.

```typescript
await client.dataSource.delete('datasource-123');
```

#### `scheduleJWSTokenRefresh(dataSourceId: string, tokenLifetimeMinutes?: number, nonceGenerator?: () => string): Promise<Cancellable>`

Schedules automatic JWS token refresh for a data source.

```typescript
const refreshTask = await client.dataSource.scheduleJWSTokenRefresh(
  'datasource-123',
  60, // Refresh every 60 minutes
  () => crypto.randomUUID() // Custom nonce generator
);

// Cancel the refresh task if needed
refreshTask.cancel();
```

**Parameters**:
- `dataSourceId: string` - The data source ID
- `tokenLifetimeMinutes?: number` - Refresh interval in minutes (default: 60, max: 1440)
- `nonceGenerator?: () => string` - Custom nonce generator function (default: `crypto.randomUUID`)

**Returns**: `Promise<Cancellable>` - Object with a `cancel()` method to stop the refresh task

## Token Storage Adapters

The SDK provides a flexible token storage system through the `TokenStorageAdapter` interface.

### Built-in Adapters

#### `InMemoryTokenStorageAdapter`

Simple in-memory storage for development and testing.

```typescript
import { InMemoryTokenStorageAdapter } from '@webex/byods';

const storageAdapter = new InMemoryTokenStorageAdapter();
```

### Custom Storage Adapters

Implement the `TokenStorageAdapter` interface for custom storage solutions:

```typescript
import { TokenStorageAdapter, OrgServiceAppAuthorization } from '@webex/byods';

class DatabaseTokenStorageAdapter implements TokenStorageAdapter {
  async setToken(orgId: string, token: OrgServiceAppAuthorization): Promise<void> {
    // Store token in database
  }

  async getToken(orgId: string): Promise<OrgServiceAppAuthorization> {
    // Retrieve token from database
  }

  async listTokens(): Promise<OrgServiceAppAuthorization[]> {
    // List all tokens from database
  }

  async deleteToken(orgId: string): Promise<void> {
    // Delete token from database
  }

  async resetTokens(): Promise<void> {
    // Clear all tokens from database
  }
}
```

## Logging

The SDK provides configurable logging with multiple levels.

### Log Levels

```typescript
import { LOGGER } from '@webex/byods';

enum LOGGER {
  ERROR = 'error',   // Only error messages
  WARN = 'warn',     // Warnings and errors
  LOG = 'log',       // Logs, warnings, and errors
  INFO = 'info',     // Info, logs, warnings, and errors
  TRACE = 'trace'    // All messages including trace
}
```

### Configuration

```typescript
const sdk = new BYODS({
  clientId: 'your-client-id',
  clientSecret: 'your-client-secret',
  logger: { level: LOGGER.INFO }
});
```

## Error Handling

The SDK uses a comprehensive error handling system with typed errors.

### Error Types

```typescript
enum ERROR_TYPE {
  TOKEN_ERROR = 'TOKEN_ERROR',
  REGISTRATION_ERROR = 'REGISTRATION_ERROR',
  SCHEDULE_JWS_TOKEN_REFRESH_ERROR = 'SCHEDULE_JWS_TOKEN_REFRESH_ERROR',
  START_AUTO_REFRESH_ERROR = 'START_AUTO_REFRESH_ERROR'
}
```

### Error Handling Example

```typescript
try {
  const client = sdk.getClientForOrg('org-123');
  const dataSources = await client.dataSource.list();
} catch (error) {
  if (error.message.includes('Service App token not found')) {
    // Handle missing token
    await sdk.tokenManager.getServiceAppTokenUsingPAT('org-123', 'pat-token');
  } else {
    console.error('Unexpected error:', error);
  }
}
```

## Environment Configuration

### Production Environment

```bash
export BYODS_ENVIRONMENT=production
# Uses: https://webexapis.com/v1
# JWKS: https://idbroker.webex.com/idb/oauth2/v2/keys/verificationjwk
```

### Integration Environment

```bash
export BYODS_ENVIRONMENT=integration
# Uses: https://integration.webexapis.com/v1
# JWKS: https://idbrokerbts.webex.com/idb/oauth2/v2/keys/verificationjwk
```

## Complete Examples

### Example 1: Basic Data Source Management

```typescript
import { BYODS, InMemoryTokenStorageAdapter, LOGGER } from '@webex/byods';

async function manageDataSources() {
  // Initialize SDK
  const sdk = new BYODS({
    clientId: 'your-client-id',
    clientSecret: 'your-client-secret',
    tokenStorageAdapter: new InMemoryTokenStorageAdapter(),
    logger: { level: LOGGER.INFO }
  });

  // Get client for organization
  const client = sdk.getClientForOrg('org-123');

  // Create a data source
  const newDataSource = await client.dataSource.create({
    schemaId: 'schema-123',
    url: 'https://your-api.com/data',
    audience: 'your-app',
    subject: 'data-provider',
    nonce: crypto.randomUUID(),
    tokenLifetimeMinutes: 60
  });

  console.log('Created data source:', newDataSource.data.id);

  // List all data sources
  const dataSources = await client.dataSource.list();
  console.log('Total data sources:', dataSources.data.length);

  // Schedule automatic token refresh
  const refreshTask = await client.dataSource.scheduleJWSTokenRefresh(
    newDataSource.data.id,
    60
  );

  // Clean up when done
  refreshTask.cancel();
}
```

### Example 2: Token Management Workflow

```typescript
async function tokenManagementWorkflow() {
  const sdk = new BYODS({
    clientId: 'your-client-id',
    clientSecret: 'your-client-secret'
  });

  // Step 1: Get initial token using PAT
  await sdk.tokenManager.getServiceAppTokenUsingPAT(
    'org-123',
    'your-personal-access-token'
  );

  // Step 2: Get client for organization
  const client = sdk.getClientForOrg('org-123');

  // Step 3: Use the client (tokens are automatically managed)
  const dataSources = await client.dataSource.list();

  // Step 4: Check token status
  const auth = await sdk.tokenManager.getOrgServiceAppAuthorization('org-123');
  console.log('Token expires at:', auth.serviceAppToken.expiresAt);

  // Step 5: List all tokens
  const allTokens = await sdk.tokenManager.listTokens();
  console.log('Managing tokens for organizations:', allTokens.map(t => t.orgId));
}
```

### Example 3: JWS Token Verification

```typescript
async function verifyTokens() {
  const sdk = new BYODS({
    clientId: 'your-client-id',
    clientSecret: 'your-client-secret'
  });

  // Verify a JWS token
  const verificationResult = await sdk.verifyJWSToken('your-jws-token');

  if (verificationResult.isValid) {
    console.log('JWS token is valid');
  } else {
    console.log('JWS token verification failed:', verificationResult.error);
  }
}
```

### Example 4: Custom Token Storage

```typescript
import { TokenStorageAdapter, OrgServiceAppAuthorization } from '@webex/byods';

class RedisTokenStorageAdapter implements TokenStorageAdapter {
  constructor(private redisClient: any) {}

  async setToken(orgId: string, token: OrgServiceAppAuthorization): Promise<void> {
    await this.redisClient.set(`token:${orgId}`, JSON.stringify(token));
  }

  async getToken(orgId: string): Promise<OrgServiceAppAuthorization> {
    const tokenData = await this.redisClient.get(`token:${orgId}`);
    if (!tokenData) {
      throw new Error(`Service App token not found for org ID: ${orgId}`);
    }
    return JSON.parse(tokenData);
  }

  async listTokens(): Promise<OrgServiceAppAuthorization[]> {
    const keys = await this.redisClient.keys('token:*');
    const tokens = await Promise.all(
      keys.map(key => this.redisClient.get(key))
    );
    return tokens.map(token => JSON.parse(token));
  }

  async deleteToken(orgId: string): Promise<void> {
    await this.redisClient.del(`token:${orgId}`);
  }

  async resetTokens(): Promise<void> {
    const keys = await this.redisClient.keys('token:*');
    if (keys.length > 0) {
      await this.redisClient.del(...keys);
    }
  }
}

// Use custom storage adapter
const redisAdapter = new RedisTokenStorageAdapter(redisClient);
const sdk = new BYODS({
  clientId: 'your-client-id',
  clientSecret: 'your-client-secret',
  tokenStorageAdapter: redisAdapter
});
```

## API Reference

### Types

#### `SDKConfig`
```typescript
interface SDKConfig {
  clientId: string;
  clientSecret: string;
  tokenStorageAdapter?: TokenStorageAdapter;
  logger?: LoggerConfig;
}
```

#### `TokenResponse`
```typescript
interface TokenResponse {
  access_token: string;
  expires_in: number;
  refresh_token: string;
  refresh_token_expires_in: number;
  token_type: string;
}
```

#### `ServiceAppToken`
```typescript
interface ServiceAppToken {
  accessToken: string;
  refreshToken: string;
  expiresAt: Date;
  refreshAccessTokenExpiresAt: Date;
}
```

#### `OrgServiceAppAuthorization`
```typescript
interface OrgServiceAppAuthorization {
  orgId: string;
  serviceAppToken: ServiceAppToken;
}
```

#### `JWSTokenVerificationResult`
```typescript
interface JWSTokenVerificationResult {
  isValid: boolean;
  error?: string;
}
```

#### `DataSourceRequest`
```typescript
interface DataSourceRequest {
  schemaId: string;
  url: string;
  audience: string;
  subject: string;
  nonce: string;
  tokenLifetimeMinutes: number;
}
```

#### `DataSourceResponse`
```typescript
interface DataSourceResponse {
  id: string;
  schemaId: string;
  orgId: string;
  applicationId: string;
  status: 'active' | 'disabled';
  jwsToken: string;
  createdBy: string;
  createdAt: string;
  updatedBy?: string;
  updatedAt?: string;
  errorMessage?: string;
}
```

#### `Cancellable`
```typescript
interface Cancellable {
  cancel: () => void;
}
```

### Constants

```typescript
// Environment URLs
PRODUCTION_BASE_URL = 'https://webexapis.com/v1'
INTEGRATION_BASE_URL = 'https://integration.webexapis.com/v1'

// JWKS URLs
PRODUCTION_JWKS_URL = 'https://idbroker.webex.com/idb/oauth2/v2/keys/verificationjwk'
INTEGRATION_JWKS_URL = 'https://idbrokerbts.webex.com/idb/oauth2/v2/keys/verificationjwk'

// Default configurations
DEFAULT_LOGGER_CONFIG = { level: LOGGER.ERROR }
```

## Best Practices

### 1. **Token Management**
- Always use the `TokenManager` methods instead of manually handling tokens
- Implement proper error handling for token-related operations
- Use appropriate token storage adapters for your deployment environment

### 2. **Error Handling**
- Wrap SDK operations in try-catch blocks
- Check for specific error types and handle them appropriately
- Implement retry logic for transient failures

### 3. **Resource Management**
- Cancel JWS token refresh tasks when they're no longer needed
- Clean up resources in your application shutdown process
- Monitor token expiration and refresh cycles

### 4. **Security**
- Store client secrets securely (use environment variables)
- Implement proper access controls for your data sources
- Validate all input data before passing to SDK methods

### 5. **Performance**
- Use appropriate logging levels in production
- Implement caching strategies for frequently accessed data
- Monitor API rate limits and implement backoff strategies

## Troubleshooting

### Common Issues

#### 1. **"Service App token not found" Error**
- Ensure you've called `getServiceAppTokenUsingPAT()` or `saveServiceAppRegistrationData()` first
- Check that the organization ID is correct
- Verify your token storage adapter is working properly

#### 2. **JWS Token Verification Failures**
- Ensure you're using the correct environment (production vs integration)
- Check that the JWS token is properly formatted
- Verify the token hasn't expired

#### 3. **Token Refresh Issues**
- Check that refresh tokens haven't expired
- Ensure your client ID and secret are correct
- Verify network connectivity to Webex APIs

#### 4. **Data Source Operations Fail**
- Ensure you have a valid access token for the organization
- Check that the data source ID exists
- Verify all required fields are provided in requests

### Debug Mode

Enable detailed logging for troubleshooting:

```typescript
const sdk = new BYODS({
  clientId: 'your-client-id',
  clientSecret: 'your-client-secret',
  logger: { level: LOGGER.TRACE } // Most verbose logging
});
```

## Support and Resources

- **GitHub Repository**: [webex-js-sdk](https://github.com/webex/webex-js-sdk)
- **Package**: [@webex/byods](https://www.npmjs.com/package/@webex/byods)
- **Webex Developer Portal**: [developer.webex.com](https://developer.webex.com)
- **Issues**: Report bugs and feature requests on GitHub

---

This developer guide covers all the essential aspects of the BYODS SDK. For additional examples and advanced usage patterns, refer to the demo server implementation in the `packages/byods-demo-server` directory.
