# BYoVA API Documentation

## Overview

This document provides detailed API documentation for the BYoVA (Bring Your Own Virtual Agent) implementation, including both gRPC services and REST API endpoints.

## Table of Contents

1. [gRPC Services](#grpc-services)
2. [REST API Endpoints](#rest-api-endpoints)
3. [Message Definitions](#message-definitions)
4. [Error Handling](#error-handling)
5. [Authentication](#authentication)
6. [Examples](#examples)

## gRPC Services

### Voice Virtual Agent Service

**Service**: `com.cisco.wcc.ccai.media.v1.VoiceVirtualAgent`

#### ProcessCallerInput

**Type**: Bidirectional Streaming RPC

**Description**: Handles real-time audio, DTMF, and event inputs from callers and returns appropriate responses.

**Request Message**: `VoiceVARequest`
**Response Message**: `VoiceVAResponse`

**Request Fields**:
```protobuf
message VoiceVARequest {
  string conversation_id = 1;
  string customer_org_id = 2;
  string virtual_agent_id = 3;
  oneof input {
    VoiceInput audio_input = 4;
    DTMFInputs dtmf_input = 5;
    EventInput event_input = 6;
  }
}
```

**Response Fields**:
```protobuf
message VoiceVAResponse {
  repeated Prompt prompts = 1;
  repeated OutputEvent output_events = 2;
  bool input_sensitive = 3;
  InputMode input_mode = 4;
  InputHandlingConfig input_handling_config = 5;
  ResponseType response_type = 6;
  SessionTranscript session_transcript = 7;
  SessionSummary session_summary = 8;
}
```

**Usage Example**:
```javascript
const call = client.ProcessCallerInput();

// Send audio input
call.write({
  conversation_id: 'conv-123',
  customer_org_id: 'org-456',
  virtual_agent_id: 'va-789',
  audio_input: {
    caller_audio: audioBuffer,
    encoding: 'MULAW_FORMAT',
    sample_rate_hertz: 8000,
    language_code: 'en-US'
  }
});

// Handle responses
call.on('data', (response) => {
  console.log('Received response:', response);
});

call.on('end', () => {
  console.log('Stream ended');
});
```

#### ListVirtualAgents

**Type**: Unary RPC

**Description**: Returns a list of available virtual agents for the specified organization.

**Request Message**: `ListVARequest`
**Response Message**: `ListVAResponse`

**Request Fields**:
```protobuf
message ListVARequest {
  string customer_org_id = 1;
}
```

**Response Fields**:
```protobuf
message ListVAResponse {
  repeated VirtualAgentInfo virtual_agents = 1;
}
```

**Usage Example**:
```javascript
client.ListVirtualAgents({
  customer_org_id: 'org-456'
}, (error, response) => {
  if (error) {
    console.error('Error:', error);
  } else {
    console.log('Virtual Agents:', response.virtual_agents);
  }
});
```

### Health Check Service

**Service**: `com.cisco.wcc.ccai.v1.Health`

#### Check

**Type**: Unary RPC

**Description**: Performs a health check on the specified service.

**Request Message**: `HealthCheckRequest`
**Response Message**: `HealthCheckResponse`

**Request Fields**:
```protobuf
message HealthCheckRequest {
  string service = 1;
}
```

**Response Fields**:
```protobuf
message HealthCheckResponse {
  enum ServingStatus {
    UNKNOWN = 0;
    SERVING = 1;
    NOT_SERVING = 2;
    SERVICE_UNKNOWN = 3;
  }
  ServingStatus status = 1;
}
```

**Usage Example**:
```javascript
client.Check({
  service: 'VoiceVirtualAgent'
}, (error, response) => {
  if (error) {
    console.error('Error:', error);
  } else {
    console.log('Health Status:', response.status);
  }
});
```

#### Watch

**Type**: Server Streaming RPC

**Description**: Performs a streaming health check on the specified service.

**Request Message**: `HealthCheckRequest`
**Response Message**: `HealthCheckResponse` (stream)

**Usage Example**:
```javascript
const call = client.Watch({
  service: 'VoiceVirtualAgent'
});

call.on('data', (response) => {
  console.log('Health Status:', response.status);
});

call.on('end', () => {
  console.log('Health watch ended');
});
```

## REST API Endpoints

### gRPC Server Management

#### Get gRPC Server Status

**Endpoint**: `GET /api/grpc/status`

**Description**: Returns the current status of the gRPC server.

**Response**:
```json
{
  "success": true,
  "data": {
    "isInitialized": true,
    "isRunning": true,
    "port": 8086,
    "host": "0.0.0.0",
    "services": ["voiceVA", "health"],
    "healthStats": {
      "uptime": 12345,
      "uptimeFormatted": "3h 25m 45s",
      "requestCount": 100,
      "errorCount": 0,
      "errorRate": "0%",
      "serviceStatus": {
        "VoiceVirtualAgent": "SERVING",
        "Health": "SERVING"
      },
      "startTime": "2025-09-03T22:28:16.310Z"
    },
    "jwtCacheStats": {
      "cachedKeys": 5,
      "validIssuers": 6,
      "requiredClaims": 6
    },
    "voiceVAStats": {
      "virtualAgents": 1,
      "activeConversations": 5,
      "conversationStats": {
        "total": 10,
        "active": 5,
        "ended": 5
      },
      "audioStats": {
        "encoding": "MULAW",
        "sampleRate": 8000,
        "bufferSize": 8192
      }
    }
  }
}
```

#### Get gRPC Server Health

**Endpoint**: `GET /api/grpc/health`

**Description**: Returns detailed health statistics for the gRPC server.

**Response**:
```json
{
  "success": true,
  "data": {
    "uptime": 12345,
    "uptimeFormatted": "3h 25m 45s",
    "requestCount": 100,
    "errorCount": 0,
    "errorRate": "0%",
    "serviceStatus": {
      "VoiceVirtualAgent": "SERVING",
      "Health": "SERVING"
    },
    "startTime": "2025-09-03T22:28:16.310Z"
  }
}
```

#### Get Voice VA Service Statistics

**Endpoint**: `GET /api/grpc/voice-va/stats`

**Description**: Returns detailed statistics for the Voice Virtual Agent service.

**Response**:
```json
{
  "success": true,
  "data": {
    "virtualAgents": 1,
    "activeConversations": 5,
    "conversationStats": {
      "total": 10,
      "active": 5,
      "ended": 5,
      "oldestActive": 1756938000000,
      "newestActive": 1756938500000
    },
    "audioStats": {
      "encoding": "MULAW",
      "sampleRate": 8000,
      "bufferSize": 8192,
      "saveAudio": false,
      "audioPath": "./audio/va"
    },
    "flowStates": {
      "IDLE": "idle",
      "SESSION_START": "session_start",
      "WAITING_FOR_INPUT": "waiting_for_input",
      "PROCESSING_INPUT": "processing_input",
      "GENERATING_RESPONSE": "generating_response",
      "PLAYING_RESPONSE": "playing_response",
      "SESSION_END": "session_end"
    }
  }
}
```

#### Get Advanced Features Statistics

**Endpoint**: `GET /api/grpc/advanced/stats`

**Description**: Returns statistics for all advanced BYoVA features.

**Response**:
```json
{
  "success": true,
  "data": {
    "audioStreaming": {
      "activeStreams": 3,
      "totalStreams": 15,
      "totalBytes": 1024000,
      "totalChunks": 1000,
      "averageChunkSize": 1024,
      "maxConcurrentStreams": 100,
      "streamTimeout": 30000,
      "chunkSize": 1024
    },
    "bargeIn": {
      "activePrompts": 2,
      "bargeInDetected": 5,
      "bargeInRate": "25%",
      "bargeInThreshold": 0.3,
      "bargeInTimeout": 5000,
      "minBargeInDuration": 200,
      "maxBargeInDuration": 10000
    },
    "inputMode": {
      "activeConversations": 5,
      "modeDistribution": {
        "VOICE": 3,
        "VOICE_DTMF": 2
      },
      "availableModes": 3,
      "totalConversations": 10
    },
    "transcript": {
      "activeSessions": 5,
      "totalSessions": 10,
      "totalInteractions": 150,
      "totalWords": 2500,
      "averageInteractionsPerSession": 15,
      "maxTranscriptLength": 10000,
      "summaryLength": 500,
      "autoSummarize": true
    }
  }
}
```

#### Restart gRPC Server

**Endpoint**: `POST /api/grpc/restart`

**Description**: Restarts the gRPC server.

**Response**:
```json
{
  "success": true,
  "message": "gRPC server restarted successfully"
}
```

#### Clear JWT Cache

**Endpoint**: `POST /api/grpc/clear-jwt-cache`

**Description**: Clears the JWT authentication cache.

**Response**:
```json
{
  "success": true,
  "message": "JWT cache cleared successfully"
}
```

## Message Definitions

### VoiceVARequest

```protobuf
message VoiceVARequest {
  string conversation_id = 1;
  string customer_org_id = 2;
  string virtual_agent_id = 3;
  oneof input {
    VoiceInput audio_input = 4;
    DTMFInputs dtmf_input = 5;
    EventInput event_input = 6;
  }
}
```

### VoiceVAResponse

```protobuf
message VoiceVAResponse {
  repeated Prompt prompts = 1;
  repeated OutputEvent output_events = 2;
  bool input_sensitive = 3;
  InputMode input_mode = 4;
  InputHandlingConfig input_handling_config = 5;
  ResponseType response_type = 6;
  SessionTranscript session_transcript = 7;
  SessionSummary session_summary = 8;
}
```

### VoiceInput

```protobuf
message VoiceInput {
  bytes caller_audio = 1;
  AudioEncoding encoding = 2;
  int32 sample_rate_hertz = 3;
  string language_code = 4;
}
```

### DTMFInputs

```protobuf
message DTMFInputs {
  repeated DTMFInput dtmf_events = 1;
}
```

### EventInput

```protobuf
message EventInput {
  string event_type = 1;
  string name = 2;
  google.protobuf.Struct parameters = 3;
}
```

### Prompt

```protobuf
message Prompt {
  string text = 1;
  string audio_uri = 2;
  bytes audio_content = 3;
  bool is_barge_in_enabled = 4;
}
```

### OutputEvent

```protobuf
message OutputEvent {
  string event_type = 1;
  string name = 2;
  google.protobuf.Struct metadata = 3;
}
```

### InputHandlingConfig

```protobuf
message InputHandlingConfig {
  DTMFInputConfig dtmf_config = 1;
  InputSpeechTimers speech_timers = 2;
}
```

### DTMFInputConfig

```protobuf
message DTMFInputConfig {
  int32 inter_digit_timeout_msec = 1;
  int32 termchar = 2;
  int32 dtmf_input_length = 3;
}
```

### InputSpeechTimers

```protobuf
message InputSpeechTimers {
  int32 max_speech_timeout_msec = 1;
  int32 complete_timeout_msec = 2;
  int32 incomplete_timeout_msec = 3;
}
```

### Enums

#### AudioEncoding

```protobuf
enum AudioEncoding {
  AUDIO_ENCODING_UNSPECIFIED = 0;
  LINEAR16_FORMAT = 1;
  MULAW_FORMAT = 2;
  ALAW_FORMAT = 3;
}
```

#### InputMode

```protobuf
enum InputMode {
  INPUT_VOICE_MODE_UNSPECIFIED = 0;
  INPUT_VOICE = 1;
  INPUT_EVENT_DTMF = 2;
  INPUT_VOICE_DTMF = 3;
}
```

#### ResponseType

```protobuf
enum ResponseType {
  RESPONSE_TYPE_UNSPECIFIED = 0;
  FINAL = 1;
  PARTIAL = 2;
  CHUNK = 3;
}
```

#### DTMFInput

```protobuf
enum DTMFInput {
  DTMF_INPUT_UNSPECIFIED = 0;
  DTMF_DIGIT_0 = 10;
  DTMF_DIGIT_1 = 1;
  DTMF_DIGIT_2 = 2;
  DTMF_DIGIT_3 = 3;
  DTMF_DIGIT_4 = 4;
  DTMF_DIGIT_5 = 5;
  DTMF_DIGIT_6 = 6;
  DTMF_DIGIT_7 = 7;
  DTMF_DIGIT_8 = 8;
  DTMF_DIGIT_9 = 9;
  DTMF_DIGIT_A = 11;
  DTMF_DIGIT_B = 12;
  DTMF_DIGIT_C = 13;
  DTMF_DIGIT_D = 14;
  DTMF_DIGIT_STAR = 15;
  DTMF_DIGIT_POUND = 16;
}
```

## Error Handling

### gRPC Errors

gRPC services return standard gRPC status codes:

- `OK (0)`: Success
- `CANCELLED (1)`: Operation was cancelled
- `UNKNOWN (2)`: Unknown error
- `INVALID_ARGUMENT (3)`: Invalid argument provided
- `DEADLINE_EXCEEDED (4)`: Operation timed out
- `NOT_FOUND (5)`: Resource not found
- `ALREADY_EXISTS (6)`: Resource already exists
- `PERMISSION_DENIED (7)`: Permission denied
- `RESOURCE_EXHAUSTED (8)`: Resource exhausted
- `FAILED_PRECONDITION (9)`: Precondition failed
- `ABORTED (10)`: Operation aborted
- `OUT_OF_RANGE (11)`: Value out of range
- `UNIMPLEMENTED (12)`: Method not implemented
- `INTERNAL (13)`: Internal server error
- `UNAVAILABLE (14)`: Service unavailable
- `DATA_LOSS (15)`: Data loss
- `UNAUTHENTICATED (16)`: Authentication required

### REST API Errors

REST API endpoints return HTTP status codes with error details:

```json
{
  "success": false,
  "error": "Error message describing what went wrong",
  "code": "ERROR_CODE",
  "details": {
    "field": "Additional error details"
  }
}
```

Common HTTP status codes:
- `200 OK`: Success
- `400 Bad Request`: Invalid request
- `401 Unauthorized`: Authentication required
- `403 Forbidden`: Permission denied
- `404 Not Found`: Resource not found
- `500 Internal Server Error`: Server error

## Authentication

### JWT Authentication

gRPC services use JWT authentication for secure communication:

1. **JWT Token**: Required in the `Authorization` header as `Bearer <token>`
2. **Validation**: Tokens are validated against configured issuers
3. **Caching**: Public keys are cached for performance
4. **Claims**: Required claims are validated for each request

### Configuration

JWT authentication is configured via environment variables:

```bash
JWT_VALIDATION_ENABLED=true
JWT_ISSUER_WHITELIST=https://idbroker.webex.com/idb,https://idbroker-eu.webex.com/idb
```

## Examples

### Complete gRPC Client Example

```javascript
const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');

// Load proto definitions
const packageDefinition = protoLoader.loadSync('src/proto/**/*.proto', {
  keepCase: true,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true
});

const voiceVA = grpc.loadPackageDefinition(packageDefinition)
  .com.cisco.wcc.ccai.media.v1;

// Create client
const client = new voiceVA.VoiceVirtualAgent(
  'localhost:8086',
  grpc.credentials.createInsecure()
);

// Example: List Virtual Agents
function listVirtualAgents() {
  client.ListVirtualAgents({
    customer_org_id: 'org-123'
  }, (error, response) => {
    if (error) {
      console.error('Error listing virtual agents:', error);
    } else {
      console.log('Virtual Agents:', response.virtual_agents);
    }
  });
}

// Example: Process Caller Input
function processCallerInput() {
  const call = client.ProcessCallerInput();

  // Handle responses
  call.on('data', (response) => {
    console.log('Received response:', response);

    // Handle prompts
    if (response.prompts && response.prompts.length > 0) {
      response.prompts.forEach(prompt => {
        console.log('Prompt:', prompt.text);
      });
    }

    // Handle output events
    if (response.output_events && response.output_events.length > 0) {
      response.output_events.forEach(event => {
        console.log('Event:', event.event_type, event.name);
      });
    }
  });

  call.on('end', () => {
    console.log('Stream ended');
  });

  call.on('error', (error) => {
    console.error('Stream error:', error);
  });

  // Send audio input
  const audioBuffer = Buffer.from('audio data');
  call.write({
    conversation_id: 'conv-123',
    customer_org_id: 'org-456',
    virtual_agent_id: 'va-789',
    audio_input: {
      caller_audio: audioBuffer,
      encoding: 'MULAW_FORMAT',
      sample_rate_hertz: 8000,
      language_code: 'en-US'
    }
  });

  // Send DTMF input
  call.write({
    conversation_id: 'conv-123',
    customer_org_id: 'org-456',
    virtual_agent_id: 'va-789',
    dtmf_input: {
      dtmf_events: [1, 2, 3] // DTMF digits 1, 2, 3
    }
  });

  // Send event input
  call.write({
    conversation_id: 'conv-123',
    customer_org_id: 'org-456',
    virtual_agent_id: 'va-789',
    event_input: {
      event_type: 'SESSION_START',
      name: 'session_start',
      parameters: {
        fields: {
          'session_id': { string_value: 'session-123' }
        }
      }
    }
  });

  // End the stream
  call.end();
}

// Run examples
listVirtualAgents();
processCallerInput();
```

### REST API Client Example

```javascript
const axios = require('axios');

const baseURL = 'http://localhost:3000';

// Example: Get gRPC server status
async function getGrpcStatus() {
  try {
    const response = await axios.get(`${baseURL}/api/grpc/status`);
    console.log('gRPC Status:', response.data);
  } catch (error) {
    console.error('Error getting gRPC status:', error.response?.data || error.message);
  }
}

// Example: Get Voice VA statistics
async function getVoiceVAStats() {
  try {
    const response = await axios.get(`${baseURL}/api/grpc/voice-va/stats`);
    console.log('Voice VA Stats:', response.data);
  } catch (error) {
    console.error('Error getting Voice VA stats:', error.response?.data || error.message);
  }
}

// Example: Get advanced features statistics
async function getAdvancedStats() {
  try {
    const response = await axios.get(`${baseURL}/api/grpc/advanced/stats`);
    console.log('Advanced Stats:', response.data);
  } catch (error) {
    console.error('Error getting advanced stats:', error.response?.data || error.message);
  }
}

// Example: Restart gRPC server
async function restartGrpcServer() {
  try {
    const response = await axios.post(`${baseURL}/api/grpc/restart`);
    console.log('Restart Result:', response.data);
  } catch (error) {
    console.error('Error restarting gRPC server:', error.response?.data || error.message);
  }
}

// Example: Clear JWT cache
async function clearJWTCache() {
  try {
    const response = await axios.post(`${baseURL}/api/grpc/clear-jwt-cache`);
    console.log('Clear Cache Result:', response.data);
  } catch (error) {
    console.error('Error clearing JWT cache:', error.response?.data || error.message);
  }
}

// Run examples
async function runExamples() {
  await getGrpcStatus();
  await getVoiceVAStats();
  await getAdvancedStats();
  // await restartGrpcServer(); // Uncomment to test restart
  // await clearJWTCache(); // Uncomment to test cache clear
}

runExamples();
```

This comprehensive API documentation provides all the information needed to integrate with and use the BYoVA services effectively.
