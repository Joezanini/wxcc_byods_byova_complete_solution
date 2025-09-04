# Modular BYODS & BYoVA Services (STILL TESTING, DO NOT USE!!)

This directory contains a modular architecture that separates BYODS (Bring Your Own Data Source) and BYoVA (Bring Your Own Virtual Agent) functionality into independent services with shared data access.

## 🏗️ **Modular Architecture**

### **Core Components**

```
src/
├── server.js                          # Legacy Express server (monolithic)
├── server-modular.js                  # New modular server entry point
├── ServiceOrchestrator.js             # Service coordination and management
├── shared/
│   └── SharedDataManager.js           # Centralized data access
├── services/
│   ├── BYODSService.js                # OAuth, webhooks, data sources
│   ├── BYoVAService.js                # Voice Virtual Agent gRPC
│   ├── DataSourceService.js           # Data source management
│   ├── VoiceVirtualAgentService.js    # Voice VA gRPC implementation
│   ├── AudioStreamingService.js       # Audio processing pipeline
│   ├── BargeInService.js              # Barge-in detection
│   ├── InputModeService.js            # Input mode management
│   ├── SessionTranscriptService.js    # Session transcripts
│   ├── ConversationStateManager.js    # Conversation state
│   ├── BYoVAFlowStateMachine.js       # Flow state management
│   ├── JWTAuthenticationHandler.js    # JWT validation
│   └── HealthCheckService.js          # Health monitoring
├── grpc/
│   ├── GrpcServerManager.js           # gRPC server lifecycle
│   └── GrpcServer.js                  # Core gRPC server
├── proto/                             # Protocol buffer definitions
│   └── com/cisco/wcc/ccai/media/v1/
│       ├── voicevirtualagent.proto    # Voice VA service
│       ├── byova_common.proto         # Common messages
│       └── health.proto               # Health service
├── adapters/
│   ├── CustomInMemoryTokenStorageAdapter.js # Enhanced token storage
│   └── LocalFileTokenStorageAdapter.js      # Legacy file storage
├── config/
│   └── config.js                      # Configuration management
└── utils/
    ├── webexUtils.js                  # Webex API utilities
    └── protoLoader.js                 # Protobuf compilation
```

### **Service Architecture**

#### **1. Service Orchestrator** (`ServiceOrchestrator.js`)
- **Purpose**: Coordinates all services and manages lifecycle
- **Features**:
  - Service initialization and startup
  - Health monitoring and statistics
  - Graceful shutdown coordination
  - Individual service restart capabilities

#### **2. Shared Data Manager** (`shared/SharedDataManager.js`)
- **Purpose**: Centralized access to shared data and services
- **Features**:
  - Token storage adapter management
  - Data source service coordination
  - Configuration access
  - Statistics and monitoring

#### **3. BYODS Service** (`services/BYODSService.js`)
- **Purpose**: Handles OAuth 2.0, webhooks, and data source operations
- **Features**:
  - Complete OAuth 2.0 flow
  - Webhook event processing
  - Data source CRUD operations
  - REST API endpoints
  - Token management

#### **4. BYoVA Service** (`services/BYoVAService.js`)
- **Purpose**: Manages Voice Virtual Agent gRPC functionality
- **Features**:
  - gRPC server lifecycle management
  - Voice Virtual Agent services
  - Advanced audio processing
  - Barge-in detection
  - Session transcripts

#### **5. Advanced BYoVA Services**
- **AudioStreamingService**: Real-time audio chunk processing
- **BargeInService**: Energy-based barge-in detection
- **InputModeService**: Dynamic input mode switching
- **SessionTranscriptService**: Real-time transcript generation
- **ConversationStateManager**: Conversation lifecycle management
- **BYoVAFlowStateMachine**: Flow state transitions

## 🚀 **Getting Started - Modular Services**

### **Prerequisites**

- **Node.js 16+** (check with `node --version`)
- **npm or yarn** package manager
- **Webex Developer Account** with Service App and Integration App
- **ngrok** for webhook testing (optional but recommended)

### **Step 1: Environment Setup**

1. **Copy environment template:**
   ```bash
   cp env.example .env
   ```

2. **Configure your credentials in `.env`:**
   ```bash
   # Service App Credentials (BYODS SDK)
   SA_CLIENTID=your_service_app_client_id
   SA_CLIENTSECRET=your_service_app_client_secret

   # Integration App Credentials (OAuth flow)
   INT_CLIENTID=your_integration_app_client_id
   INT_CLIENTSECRET=your_integration_app_client_secret

   # OAuth Configuration
   TOKEN_ENDPOINT=https://webexapis.com/v1/access_token
   REDIRECT_URI=http://localhost:3000/redirect

   # Webex API Configuration
   WEBEX_API_BASE=https://webexapis.com/v1

   # Webhook Configuration (will be updated by ngrok)
   WEBHOOK_TARGET_URL=https://your-ngrok-url.ngrok.io/webhook

   # BYODS SDK Environment
   BYODS_ENVIRONMENT=production

   # Server Configuration
   PORT=3000
   NODE_ENV=development

   # gRPC Configuration
   GRPC_PORT=8086
   GRPC_HOST=0.0.0.0

   # Voice Virtual Agent Configuration
   DEFAULT_VIRTUAL_AGENT_ID=default-va
   DEFAULT_VIRTUAL_AGENT_NAME=Default Virtual Agent

   # Audio Processing Configuration
   AUDIO_CHUNK_SIZE=1024
   AUDIO_STREAM_TIMEOUT=30000
   MAX_CONCURRENT_STREAMS=10

   # Barge-in Configuration
   BARGE_IN_THRESHOLD=0.5
   BARGE_IN_TIMEOUT=5000
   MIN_BARGE_IN_DURATION=100
   MAX_BARGE_IN_DURATION=5000

   # Input Mode Configuration
   DEFAULT_INPUT_MODE=VOICE_DTMF
   AUTO_INPUT_MODE_TRANSITION=true

   # Session Transcript Configuration
   MAX_TRANSCRIPT_LENGTH=10000
   SUMMARY_LENGTH=500
   AUTO_SUMMARIZE=true
   ```

### **Step 2: Install Dependencies**

```bash
npm install
```

### **Step 3: Create Required Directories**

```bash
mkdir -p token-storage logs src/logs
```

### **Step 4: Choose Your Server Mode**

#### **Option A: Modular Services (Recommended)**
```bash
# Start modular services (BYODS + BYoVA)
npm run start:modular

# Development mode with auto-restart
npm run dev:modular

# Test modular services
npm run test:modular
```

#### **Option B: Legacy Monolithic Server**
```bash
# Start legacy server (BYODS only)
npm start

# Development mode
npm run dev

# Test legacy server
npm test
```

### **Step 5: Verify Services**

```bash
# Check if modular services are running
curl http://localhost:3000/health
curl http://localhost:3000/api/orgs

# Check gRPC service (requires grpcurl or similar tool)
grpcurl -plaintext localhost:8086 list
```

## 🚀 **Local Development**

### **Prerequisites for Local Development**

- **Node.js** (v18 or higher) installed
- **npm** or **yarn** package manager
- **Port 3000** available on your machine
- **Port 8086** available for gRPC services (optional)

### **Quick Start for Local Development**

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment:**
   ```bash
   cp env.example .env
   # Edit .env with your Webex credentials
   ```

3. **Start the development server:**
   ```bash
   # For modular services (recommended)
   npm run dev:modular

   # Or for legacy server
   npm run dev
   ```

4. **View logs in real-time:**
   ```bash
   # Logs will appear in the terminal where you started the server
   # Or check the logs/ directory for persistent logs
   ```

### **Local Development Workflow**

#### **Modular Services Development (Recommended)**
```bash
# Start all services with hot reloading
npm run dev:modular

# In another terminal, run tests
npm run test:modular

# Check service status
curl http://localhost:3000/health
```

#### **Individual Service Development**
```bash
# Start only BYODS service
node src/services/BYODSService.js

# Start only BYoVA service
node src/services/BYoVAService.js

# Start with specific configuration
NODE_ENV=development node src/server-modular.js
```

### **Development with ngrok**

1. **Start the local server:**
   ```bash
   npm run dev:modular
   ```

2. **Start ngrok tunnel (in separate terminal):**
   ```bash
   npm run ngrok
   ```

3. **Update .env with ngrok URLs:**
   - The ngrok script will automatically update your `.env` file
   - The server will pick up the new environment variables

4. **Test webhook endpoint:**
   ```bash
   # Test from your local machine
   curl -X POST https://your-ngrok-url.ngrok.io/webhook \
     -H "Content-Type: application/json" \
     -d '{"test": "webhook"}'
   ```

### **Local Development Tips**

#### **Hot Reloading**
- **nodemon** automatically restarts the server on file changes
- **Logs** are immediately visible in your terminal
- **Environment variables** are loaded from `.env` file

#### **Debugging**
```bash
# Check if services are running
curl http://localhost:3000/health

# View detailed logs
tail -f logs/*.log

# Check environment variables
node -e "console.log(process.env.SA_CLIENTID)"

# Test specific endpoints
curl http://localhost:3000/api/orgs
```

#### **Performance Optimization**
```bash
# Use development mode for faster startup
NODE_ENV=development npm run dev:modular

# Enable debug logging
DEBUG=* npm run dev:modular

# Profile memory usage
node --inspect src/server-modular.js
```

### **Troubleshooting Local Development Issues**

#### **Common Problems**

1. **Port already in use:**
   ```bash
   # Check what's using port 3000
   lsof -i :3000

   # Kill the process or change port in .env
   kill -9 <PID>
   ```

2. **Permission issues with token storage:**
   ```bash
   # Fix ownership issues
   chmod -R 755 token-storage
   chown -R $USER:$USER token-storage
   ```

3. **Server won't start:**
   ```bash
   # Check for syntax errors
   node -c src/server-modular.js

   # Check environment variables
   node -e "console.log(process.env)"

   # Check logs
   tail -f logs/*.log
   ```

4. **Environment variables not loading:**
   ```bash
   # Check .env file exists and is readable
   ls -la .env

   # Check environment variables
   node -e "console.log(process.env.SA_CLIENTID)"

   # Restart with explicit environment file
   node -r dotenv/config src/server-modular.js
   ```

#### **Reset Development Environment**

```bash
# Clean up node_modules and reinstall
rm -rf node_modules package-lock.json
npm install

# Clear token storage (if needed)
rm -rf token-storage/*

# Clear logs
rm -rf logs/*

# Restart development server
npm run dev:modular
```

## 🔧 **Development Workflow**

### **Starting the Development Server**

```bash
# Start with auto-restart on file changes
npm run dev

# Or start manually
npm start
```

### **Setting Up Webhook Testing with ngrok**

1. **Start ngrok tunnel (in separate terminal):**
   ```bash
   npm run ngrok
   ```

2. **Update your Webex app configuration:**
   - Use the webhook URL provided by ngrok
   - Update redirect URI with the ngrok URL

3. **Verify webhook endpoint:**
   ```bash
   curl -X POST https://your-ngrok-url.ngrok.io/webhook \
     -H "Content-Type: application/json" \
     -d '{"test": "webhook"}'
   ```

### **Testing API Endpoints**

```bash
# Health check
curl http://localhost:3000/health

# Service information
curl http://localhost:3000/

# Test server connection
npm test
```

## 📡 **Service Endpoints**

### **BYODS Service Endpoints (Port 3000)**

#### **OAuth & Webhook Endpoints**
| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/oauth/authorize` | GET | OAuth authorization URL |
| `/oauth/callback` | GET | OAuth callback endpoint |
| `/webhook` | POST | Receives Webex service app events |

#### **Organization Management**
| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/orgs` | GET | List all authorized organizations |
| `/api/orgs/:orgId` | GET | Get organization details |
| `/api/orgs/:orgId/token` | GET | Get organization token |

#### **Data Source Management**
| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/orgs/:orgId/datasource` | GET | Get data source |
| `/api/orgs/:orgId/datasource/status` | GET | Get data source status |
| `/api/orgs/:orgId/datasource/refresh` | POST | Refresh data source |
| `/api/datasource/service/status` | GET | Get data source service status |

#### **Debug & Utility Endpoints**
| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/debug/set-service-app-token` | POST | Set service app token (debug) |
| `/health` | GET | BYODS service health check |

### **BYoVA Service Endpoints (Port 8086)**

#### **gRPC Services**
| Service | Method | Purpose |
|---------|--------|---------|
| `VoiceVirtualAgent` | `ProcessCallerInput` | Bidirectional audio streaming |
| `VoiceVirtualAgent` | `ListVirtualAgents` | List available virtual agents |
| `Health` | `Check` | gRPC health check |

#### **Advanced Features**
- **Audio Streaming**: Real-time audio chunk processing
- **Barge-in Detection**: Energy-based prompt interruption
- **Input Mode Management**: Dynamic VOICE/DTMF switching
- **Session Transcripts**: Real-time conversation logging
- **Conversation State**: Complete conversation lifecycle management

### **Service Integration**

#### **Shared Data Access**
- **Token Storage**: Both services access the same token storage
- **Data Sources**: BYODS manages data sources, BYoVA can access them
- **Configuration**: Centralized configuration management
- **Health Monitoring**: Coordinated health checks across services

## 🔐 **OAuth Flow Implementation**

### **Flow Sequence**

1. **User initiates OAuth** → Webex Integration app
2. **Webex redirects** → `/oauth/callback` endpoint with authorization code
3. **BYODS Service exchanges code** → Access and refresh tokens
4. **BYODS Service creates webhooks** → For service app events
5. **Webex sends events** → To `/webhook` endpoint
6. **BYODS Service processes events** → Stores tokens via shared storage
7. **Data sources created** → Automatically for authorized organizations

### **Token Management**

- **Integration Tokens**: Stored via CustomInMemoryTokenStorageAdapter
- **Service App Tokens**: Stored via shared storage adapter
- **Automatic Refresh**: Handled by BYODS SDK
- **Shared Access**: Both BYODS and BYoVA services access same tokens
- **Storage Adapter**: Enhanced in-memory storage with additional features

## 🗄️ **Token Storage System**

### **CustomInMemoryTokenStorageAdapter**

- **Purpose**: Enhanced in-memory token storage with additional features
- **Location**: `src/adapters/CustomInMemoryTokenStorageAdapter.js`
- **Features**:
  - Extends BYODS InMemoryTokenStorageAdapter
  - Integration token management (access, refresh, client credentials)
  - Service app token granular storage (access, expires, refresh expires)
  - Webhook ID management
  - Organization-specific token storage
  - Shared access across BYODS and BYoVA services

### **Storage Methods**

#### **Integration Tokens**
```javascript
// Store integration tokens
await storageAdapter.setIntegrationTokens('integration_tokens', {
  accessToken: 'access_token',
  refreshToken: 'refresh_token',
  expiresAt: new Date(),
  timestamp: Date.now()
});

// Retrieve integration tokens
const tokens = await storageAdapter.getIntegrationTokens('integration_tokens');
```

#### **Service App Tokens**
```javascript
// Store service app token components
await storageAdapter.setServiceAppToken(orgId, accessToken);
await storageAdapter.setServiceAppTokenExpiresAt(orgId, expiresAt);
await storageAdapter.setServiceAppTokenRefreshExpiresAt(orgId, refreshExpiresAt);

// Retrieve service app tokens
const token = await storageAdapter.getServiceAppToken(orgId);
const expiresAt = await storageAdapter.getServiceAppTokenExpiresAt(orgId);
const refreshExpiresAt = await storageAdapter.getServiceAppTokenRefreshExpiresAt(orgId);
```

#### **Webhook Management**
```javascript
// Store webhook IDs
await storageAdapter.setWebhookIds(['webhook_id_1', 'webhook_id_2']);

// Retrieve webhook IDs
const webhookIds = await storageAdapter.getWebhookIds();
```

### **Legacy Storage Adapters**

#### **LocalFileTokenStorageAdapter**
- **Purpose**: Development and testing token storage
- **Location**: `./token-storage/tokens.json`
- **Features**:
  - Automatic directory creation
  - JSON file persistence
  - Error handling and logging
  - Implements BYODS interface

### **Custom Storage Adapters**

You can implement custom storage by extending the `TokenStorageAdapter`:

```javascript
class CustomTokenStorageAdapter extends TokenStorageAdapter {
  async setToken(orgId, token) { /* implementation */ }
  async getToken(orgId) { /* implementation */ }
  async listTokens() { /* implementation */ }
  async deleteToken(orgId) { /* implementation */ }
  async resetTokens() { /* implementation */ }
}
```

## 🐛 **Debugging and Troubleshooting**

### **Modular Services Issues**

1. **"Service not initialized"**
   - Check if SharedDataManager is properly initialized
   - Verify service startup sequence
   - Check for missing dependencies

2. **"gRPC server failed to start"**
   - Verify protobuf files are present
   - Check gRPC port availability (8086)
   - Ensure JWT authentication is configured

3. **"BYODS service OAuth errors"**
   - Verify client credentials in `.env`
   - Check redirect URI configuration
   - Ensure proper scopes are configured

4. **"Shared data access errors"**
   - Verify SharedDataManager initialization
   - Check storage adapter configuration
   - Ensure services are using shared instance

### **Legacy Server Issues**

1. **"Service App token not found"**
   - Ensure organization has authorized your service app
   - Check token storage configuration
   - Verify BYODS SDK initialization

2. **Webhook not receiving events**
   - Verify ngrok tunnel is running
   - Check Webex app configuration
   - Ensure webhook URLs are correct

3. **OAuth flow failures**
   - Verify client credentials in `.env`
   - Check redirect URI configuration
   - Ensure proper scopes are configured

### **Debug Mode**

Enable debug logging:

```bash
# In .env file
LOG_LEVEL=debug
```

### **Service Testing**

#### **Test Modular Services**
```bash
# Test all modular services
npm run test:modular

# Test individual services
curl http://localhost:3000/health  # BYODS service
grpcurl -plaintext localhost:8086 list  # BYoVA gRPC service
```

#### **Test Legacy Server**
```bash
# Test legacy server
npm test

# Test individual endpoints
curl http://localhost:3000/health
curl http://localhost:3000/api/orgs
```

### **Logs and Monitoring**

- **Console Logs**: All operations logged to console with service prefixes
- **BYODS SDK Logs**: SDK-specific logging with configurable levels
- **gRPC Logs**: gRPC server and service logging
- **Error Handling**: Comprehensive error logging with stack traces
- **Health Monitoring**: Service-specific health endpoints
- **Service Statistics**: Detailed service performance metrics

## 🔒 **Security Considerations**

### **Modular Services Security**

#### **BYODS Service**
- **OAuth 2.0**: Secure authorization flow with PKCE
- **Token Management**: Secure token storage and refresh
- **Webhook Validation**: Signature validation when secret configured
- **CORS**: Configurable CORS policies
- **Helmet**: Security headers and protection

#### **BYoVA Service**
- **JWT Authentication**: Secure gRPC request authentication
- **mTLS Support**: Mutual TLS for secure communication
- **Audio Encryption**: Secure audio data transmission
- **Session Management**: Secure conversation state handling

### **Development Mode**

- **CSP Disabled**: Content Security Policy disabled for development
- **CORS**: Open CORS configuration for local development
- **Token Storage**: In-memory storage (not suitable for production)
- **gRPC**: Plaintext communication for development

### **Production Mode**

- **Full Security**: Helmet, CORS, and input validation enabled
- **Token Storage**: Secure storage solutions (database, Redis)
- **Webhook Validation**: Signature validation when secret configured
- **Environment Variables**: Secure credential management
- **gRPC Security**: mTLS and JWT authentication enabled
- **Audio Security**: Encrypted audio transmission

## 🚀 **Production Deployment**

### **Modular Services Deployment**

#### **Environment Configuration**
```bash
# Production environment
NODE_ENV=production
BYODS_ENVIRONMENT=production
LOG_LEVEL=info

# Service ports
PORT=3000
GRPC_PORT=8086
GRPC_HOST=0.0.0.0

# Security
JWT_SECRET=your_jwt_secret
MTLS_ENABLED=true

# Use production token storage
TOKEN_STORAGE_TYPE=database  # or 'redis'
```


#### **Service Orchestration**
```bash
# Start modular services
npm run start:modular

# Or start individual services
node src/services/BYODSService.js  # BYODS only
node src/services/BYoVAService.js  # BYoVA only
```

### **Legacy Server Deployment**

#### **Environment Configuration**
```bash
# Production environment
NODE_ENV=production
BYODS_ENVIRONMENT=production
LOG_LEVEL=info

# Use production token storage
TOKEN_STORAGE_TYPE=database  # or 'redis'
```


## 📚 **Additional Resources**

### **Modular Services Documentation**

- **Implementation Strategy**: `../DIALOG_CONNECTOR_IMPLEMENTATION_STRATEGY.md`
- **BYoVA Implementation Guide**: `../BYOVA_IMPLEMENTATION_GUIDE.md`
- **API Documentation**: `../API_DOCUMENTATION.md`
- **Service Architecture**: This README

### **BYODS SDK Documentation**

- **Main Guide**: `../BYODS_SDK_DEV_GUIDE.md`
- **API Reference**: SDK types and interfaces
- **Examples**: Complete usage examples

### **Webex Developer Resources**

- **Developer Portal**: [developer.webex.com](https://developer.webex.com)
- **Service Apps**: [Service Apps Guide](https://developer.webex.com/docs/service-apps)
- **Webhooks**: [Webhooks Documentation](https://developer.webex.com/docs/api/v1/webhooks)
- **Contact Center APIs**: [Contact Center Documentation](https://developer.webex.com/docs/contact-center)

### **gRPC & Protocol Buffers**

- **gRPC Documentation**: [grpc.io](https://grpc.io)
- **Protocol Buffers**: [protobuf.dev](https://protobuf.dev)
- **Node.js gRPC**: [@grpc/grpc-js](https://www.npmjs.com/package/@grpc/grpc-js)

### **Express.js Resources**

- **Express Documentation**: [expressjs.com](https://expressjs.com)
- **Middleware**: Helmet, CORS, Morgan
- **Error Handling**: Express error handling patterns

## 🤝 **Contributing**

### **Development Guidelines**

1. **Code Style**: Follow existing patterns and conventions
2. **Error Handling**: Implement proper error handling for all operations
3. **Logging**: Add appropriate logging with service prefixes
4. **Testing**: Test both modular and legacy services before committing
5. **Documentation**: Update this README for new features
6. **Modularity**: Maintain separation between BYODS and BYoVA services

### **File Structure**

#### **Modular Services**
- **New Services**: Add to `src/services/` directory
- **Shared Components**: Add to `src/shared/` directory
- **gRPC Services**: Add to `src/grpc/` directory
- **Protocol Buffers**: Add to `src/proto/` directory
- **Configuration**: Update `src/config/config.js` for new options

#### **Legacy Server**
- **New Routes**: Add to `src/server.js` in appropriate sections
- **New Utilities**: Add to `src/utils/` directory
- **New Adapters**: Add to `src/adapters/` directory

### **Service Development**

#### **Adding New Services**
1. Create service class in `src/services/`
2. Add to `ServiceOrchestrator.js`
3. Update shared data access if needed
4. Add configuration options
5. Update documentation

#### **Adding New gRPC Services**
1. Define protobuf in `src/proto/`
2. Implement service in `src/services/`
3. Register in `src/grpc/GrpcServer.js`
4. Add to `GrpcServerManager.js`
5. Update documentation

### **Testing**

#### **Modular Services**
```bash
# Test all services
npm run test:modular

# Test individual services
node test-modular-services.js
```

#### **Legacy Server**
```bash
# Test legacy server
npm test

# Test individual endpoints
node scripts/test-server.js
```

---

**Note**: The modular architecture is the recommended approach for new development. The legacy server is maintained for backward compatibility. For production deployment, ensure proper security measures, environment configuration, and token storage solutions are implemented.
