require('dotenv').config();

const config = {
  // Server configuration
  server: {
    port: process.env.PORT || 3000,
    nodeEnv: process.env.NODE_ENV || 'development',
    cors: {
      origin: process.env.CORS_ORIGIN || '*',
      credentials: true
    }
  },

  // Webex configuration
  webex: {
    serviceApp: {
      clientId: process.env.SA_CLIENTID,
      clientSecret: process.env.SA_CLIENTSECRET
    },
    integration: {
      clientId: process.env.INT_CLIENTID,
      clientSecret: process.env.INT_CLIENTSECRET
    },
    api: {
      baseUrl: process.env.WEBEX_API_BASE || 'https://webexapis.com/v1',
      tokenEndpoint: process.env.TOKEN_ENDPOINT || 'https://webexapis.com/v1/access_token'
    },
    oauth: {
      redirectUri: process.env.REDIRECT_URI || 'http://localhost:3000/redirect'
    }
  },

  // BYODS SDK configuration
  byods: {
    environment: process.env.BYODS_ENVIRONMENT || 'production',
    logger: {
      level: process.env.LOG_LEVEL || 'info'
    },
    storage: {
      type: process.env.TOKEN_STORAGE_TYPE || 'file', // 'file', 'memory', 'redis', 'database'
      file: {
        directory: process.env.TOKEN_STORAGE_DIR || './token-storage'
      },
      redis: {
        host: process.env.REDIS_HOST || 'localhost',
        port: process.env.REDIS_PORT || 6379,
        password: process.env.REDIS_PASSWORD,
        db: process.env.REDIS_DB || 0
      },
      database: {
        host: process.env.DB_HOST || 'localhost',
        port: process.env.DB_PORT || 5432,
        name: process.env.DB_NAME || 'webex_tokens',
        user: process.env.DB_USER || 'postgres',
        password: process.env.DB_PASSWORD
      }
    }
  },

  // Webhook configuration
  webhook: {
    targetUrl: process.env.WEBHOOK_TARGET_URL,
    secret: process.env.WEBHOOK_SECRET
  },

  // Data Source configuration
  dataSource: {
    // Default data source settings for auto-creation
    defaults: {
      schemaId: process.env.DEFAULT_SCHEMA_ID || 'default-schema',
      url: process.env.DEFAULT_DATASOURCE_URL || 'https://api.example.com/data',
      audience: process.env.DEFAULT_DATASOURCE_AUDIENCE || 'webex-byods',
      subject: process.env.DEFAULT_DATASOURCE_SUBJECT || 'data-provider',
      tokenLifetimeMinutes: parseInt(process.env.DEFAULT_TOKEN_LIFETIME_MINUTES) || 60
    },
    // Auto-creation settings
    autoCreate: {
      enabled: process.env.AUTO_CREATE_DATASOURCE === 'true',
      retryAttempts: parseInt(process.env.DATASOURCE_CREATION_RETRY_ATTEMPTS) || 3,
      retryDelayMs: parseInt(process.env.DATASOURCE_CREATION_RETRY_DELAY_MS) || 5000
    }
  },

  // gRPC Server configuration
  grpc: {
    port: parseInt(process.env.GRPC_PORT) || 8086,
    host: process.env.GRPC_HOST || '0.0.0.0',
    useTLS: process.env.GRPC_USE_TLS === 'true',
    mTLS: {
      enabled: process.env.GRPC_MTLS_ENABLED === 'true',
      keyPath: process.env.GRPC_MTLS_KEY_PATH,
      certPath: process.env.GRPC_MTLS_CERT_PATH,
      caPath: process.env.GRPC_MTLS_CA_PATH
    }
  },

  // Voice Virtual Agent configuration
  voiceVA: {
    defaultAgent: {
      id: process.env.DEFAULT_VA_ID || 'default-va',
      name: process.env.DEFAULT_VA_NAME || 'Default Virtual Agent',
      isDefault: true
    },
    audio: {
      encoding: process.env.AUDIO_ENCODING || 'MULAW',
      sampleRate: parseInt(process.env.AUDIO_SAMPLE_RATE) || 8000,
      bufferSize: parseInt(process.env.AUDIO_BUFFER_SIZE) || 8192,
      chunkSize: parseInt(process.env.AUDIO_CHUNK_SIZE) || 1024,
      streamTimeout: parseInt(process.env.AUDIO_STREAM_TIMEOUT) || 30000,
      maxConcurrentStreams: parseInt(process.env.MAX_CONCURRENT_STREAMS) || 100
    },
    timers: {
      maxSpeechTimeout: parseInt(process.env.MAX_SPEECH_TIMEOUT) || 10000,
      completeTimeout: parseInt(process.env.COMPLETE_TIMEOUT) || 3000,
      incompleteTimeout: parseInt(process.env.INCOMPLETE_TIMEOUT) || 1000
    },
    processing: {
      saveAudio: process.env.SAVE_VA_AUDIO === 'true',
      audioPath: process.env.VA_AUDIO_PATH || './audio/va'
    },
    bargeIn: {
      bargeInThreshold: parseFloat(process.env.BARGE_IN_THRESHOLD) || 0.3,
      bargeInTimeout: parseInt(process.env.BARGE_IN_TIMEOUT) || 5000,
      minBargeInDuration: parseInt(process.env.MIN_BARGE_IN_DURATION) || 200,
      maxBargeInDuration: parseInt(process.env.MAX_BARGE_IN_DURATION) || 10000
    },
    inputMode: {
      defaultMode: parseInt(process.env.DEFAULT_INPUT_MODE) || 1, // INPUT_VOICE
      autoTransition: process.env.AUTO_INPUT_MODE_TRANSITION === 'true'
    },
    transcript: {
      maxTranscriptLength: parseInt(process.env.MAX_TRANSCRIPT_LENGTH) || 10000,
      summaryLength: parseInt(process.env.SUMMARY_LENGTH) || 500,
      autoSummarize: process.env.AUTO_SUMMARIZE === 'true'
    }
  },

  // Security configuration
  security: {
    helmet: {
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          scriptSrc: ["'self'"],
          imgSrc: ["'self'", "data:", "https:"]
        }
      }
    }
  },

  // Logging configuration
  logging: {
    level: process.env.LOG_LEVEL || 'info',
    format: process.env.LOG_FORMAT || 'combined'
  }
};

// Validation
function validateConfig() {
  const required = [
    'webex.serviceApp.clientId',
    'webex.serviceApp.clientSecret',
    'webex.integration.clientId',
    'webex.integration.clientSecret'
  ];

  const missing = required.filter(key => {
    const value = key.split('.').reduce((obj, k) => obj?.[k], config);
    return !value;
  });

  if (missing.length > 0) {
    throw new Error(`Missing required configuration: ${missing.join(', ')}`);
  }

  return true;
}

// Environment-specific overrides
if (config.server.nodeEnv === 'development') {
  config.logging.level = 'debug';
  config.security.helmet.contentSecurityPolicy = false; // Disable CSP in development
}

if (config.byods.environment === 'integration') {
  config.webex.api.baseUrl = 'https://integration.webexapis.com/v1';
  config.webex.api.tokenEndpoint = 'https://integration.webexapis.com/v1/access_token';
}

module.exports = {
  config,
  validateConfig
};
