# DataSourceService Documentation

## Overview

The `DataSourceService` is a modular service that provides comprehensive data source management functionality for the Webex Service App Token Getter. It handles automatic data source creation, management, and cleanup operations with robust error handling and retry logic.

## Features

- **Automatic Data Source Creation**: Creates data sources automatically when organizations authorize the service app
- **Retry Logic**: Configurable retry attempts for failed operations
- **Comprehensive CRUD Operations**: Full lifecycle management of data sources
- **Error Handling**: Detailed error reporting and logging
- **Cleanup Operations**: Automatic cleanup on organization deauthorization
- **Configuration Management**: Flexible configuration through environment variables

## Architecture

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Webhook       │───▶│ DataSourceService│───▶│   BYODS SDK     │
│   Handler       │    │                  │    │   Client        │
└─────────────────┘    └──────────────────┘    └─────────────────┘
                                │
                                ▼
                       ┌──────────────────┐
                       │ Storage Adapter  │
                       │ (Token Storage)  │
                       └──────────────────┘
```

## Configuration

### Environment Variables

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `AUTO_CREATE_DATASOURCE` | Enable/disable auto-creation | `false` | No |
| `DEFAULT_SCHEMA_ID` | Default schema ID for data sources | `default-schema` | No |
| `DEFAULT_DATASOURCE_URL` | Default URL for data sources | `https://api.example.com/data` | No |
| `DEFAULT_DATASOURCE_AUDIENCE` | Default audience for data sources | `webex-byods` | No |
| `DEFAULT_DATASOURCE_SUBJECT` | Default subject for data sources | `data-provider` | No |
| `DEFAULT_TOKEN_LIFETIME_MINUTES` | Default token lifetime in minutes | `60` | No |
| `DATASOURCE_CREATION_RETRY_ATTEMPTS` | Number of retry attempts | `3` | No |
| `DATASOURCE_CREATION_RETRY_DELAY_MS` | Delay between retries in milliseconds | `5000` | No |

### Configuration Object Structure

```javascript
{
  dataSource: {
    defaults: {
      schemaId: 'default-schema',
      url: 'https://api.example.com/data',
      audience: 'webex-byods',
      subject: 'data-provider',
      tokenLifetimeMinutes: 60
    },
    autoCreate: {
      enabled: false,
      retryAttempts: 3,
      retryDelayMs: 5000
    }
  }
}
```

## API Reference

### Constructor

```javascript
const dataSourceService = new DataSourceService(storageAdapter, config);
```

**Parameters:**
- `storageAdapter` (Object): The token storage adapter instance
- `config` (Object): Configuration object containing data source settings

### Methods

#### `createDataSource(orgId, dataSourceConfig)`

Creates a data source for an organization.

**Parameters:**
- `orgId` (string): The organization ID
- `dataSourceConfig` (Object, optional): Data source configuration

**Returns:** `Promise<Object>`

**Example:**
```javascript
const result = await dataSourceService.createDataSource('org-123', {
  schemaId: 'custom-schema',
  url: 'https://custom-api.com/data',
  audience: 'custom-audience',
  subject: 'custom-subject',
  tokenLifetimeMinutes: 120
});

if (result.success) {
  console.log('Data source created:', result.dataSource);
} else {
  console.error('Creation failed:', result.error);
}
```

#### `createDataSourceWithRetry(orgId, dataSourceConfig)`

Creates a data source with retry logic for handling transient failures.

**Parameters:**
- `orgId` (string): The organization ID
- `dataSourceConfig` (Object, optional): Data source configuration

**Returns:** `Promise<Object>`

**Example:**
```javascript
const result = await dataSourceService.createDataSourceWithRetry('org-123');

console.log(`Creation ${result.success ? 'succeeded' : 'failed'} after ${result.attempts} attempts`);
```

#### `listDataSources(orgId)`

Lists all data sources for an organization.

**Parameters:**
- `orgId` (string): The organization ID

**Returns:** `Promise<Object>`

**Example:**
```javascript
const result = await dataSourceService.listDataSources('org-123');

if (result.success) {
  console.log(`Found ${result.count} data sources:`, result.dataSources);
}
```

#### `getDataSource(orgId, dataSourceId)`

Gets a specific data source by ID.

**Parameters:**
- `orgId` (string): The organization ID
- `dataSourceId` (string): The data source ID

**Returns:** `Promise<Object>`

**Example:**
```javascript
const result = await dataSourceService.getDataSource('org-123', 'ds-456');

if (result.success) {
  console.log('Data source details:', result.dataSource);
}
```

#### `updateDataSource(orgId, dataSourceId, updateData)`

Updates a data source.

**Parameters:**
- `orgId` (string): The organization ID
- `dataSourceId` (string): The data source ID
- `updateData` (Object): Data to update

**Returns:** `Promise<Object>`

**Example:**
```javascript
const result = await dataSourceService.updateDataSource('org-123', 'ds-456', {
  url: 'https://updated-api.com/data',
  tokenLifetimeMinutes: 90
});
```

#### `deleteDataSource(orgId, dataSourceId)`

Deletes a data source.

**Parameters:**
- `orgId` (string): The organization ID
- `dataSourceId` (string): The data source ID

**Returns:** `Promise<Object>`

**Example:**
```javascript
const result = await dataSourceService.deleteDataSource('org-123', 'ds-456');

if (result.success) {
  console.log('Data source deleted successfully');
}
```

#### `isAutoCreateEnabled()`

Checks if auto-creation is enabled.

**Returns:** `boolean`

**Example:**
```javascript
if (dataSourceService.isAutoCreateEnabled()) {
  console.log('Auto-creation is enabled');
}
```

#### `getDefaultConfig()`

Gets the default data source configuration.

**Returns:** `Object`

**Example:**
```javascript
const defaultConfig = dataSourceService.getDefaultConfig();
console.log('Default configuration:', defaultConfig);
```

## Response Format

All methods return a standardized response format:

### Success Response

```javascript
{
  success: true,
  dataSource: { /* data source object */ },
  orgId: 'org-123',
  timestamp: '2025-08-28T23:00:00.000Z',
  // Additional fields for retry operations
  attempts: 1,
  maxAttempts: 3
}
```

### Error Response

```javascript
{
  success: false,
  error: 'Error message',
  orgId: 'org-123',
  timestamp: '2025-08-28T23:00:00.000Z',
  // Additional fields for retry operations
  attempts: 3,
  maxAttempts: 3
}
```

## Integration with Webhook Handler

The DataSourceService is automatically integrated with the webhook handler:

### Authorization Flow

1. **Webhook Event**: `serviceApp.authorized` event received
2. **Token Storage**: Service app tokens are stored
3. **Auto-Creation Check**: If enabled, data source is created automatically
4. **Retry Logic**: Failed attempts are retried with configurable delays
5. **Logging**: All operations are logged for monitoring

### Deauthorization Flow

1. **Webhook Event**: `serviceApp.deauthorized` event received
2. **Data Source Listing**: All data sources for the organization are retrieved
3. **Cleanup**: Each data source is deleted individually
4. **Token Cleanup**: Service app tokens are removed
5. **Logging**: All cleanup operations are logged

## Error Handling

The service includes comprehensive error handling:

- **Network Errors**: Retry logic for transient network issues
- **Authentication Errors**: Proper handling of token expiration
- **Validation Errors**: Input validation and error reporting
- **API Errors**: Detailed error messages from the BYODS SDK

## Logging

All operations are logged with appropriate levels:

- **Info**: Successful operations and status updates
- **Warn**: Retry attempts and non-critical issues
- **Error**: Failed operations and critical errors

## Best Practices

1. **Configuration**: Set appropriate retry attempts and delays for your environment
2. **Monitoring**: Use the status endpoint to monitor service health
3. **Error Handling**: Always check the `success` field in responses
4. **Logging**: Monitor logs for failed operations and retry patterns
5. **Testing**: Test auto-creation functionality in a development environment first

## Troubleshooting

### Common Issues

1. **Auto-creation not working**: Check that `AUTO_CREATE_DATASOURCE=true`
2. **Retry failures**: Increase `DATASOURCE_CREATION_RETRY_ATTEMPTS` or `DATASOURCE_CREATION_RETRY_DELAY_MS`
3. **Invalid configuration**: Verify all required environment variables are set
4. **Token issues**: Ensure service app tokens are properly stored and valid

### Debug Endpoints

Use the following endpoints for debugging:

- `GET /api/datasource-service/status` - Service configuration and status
- `GET /api/orgs/:orgId/datasources` - List data sources for an organization
- `POST /api/debug/set-service-app-token` - Manually set service app tokens for testing

## Version History

- **v1.0.0**: Initial implementation with auto-creation and retry logic
