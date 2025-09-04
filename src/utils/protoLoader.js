/**
 * Protocol Buffer Loader Utility
 * Loads and compiles protobuf definitions for gRPC services
 */

const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const path = require('path');

class ProtoLoader {
  constructor() {
    this.protoPath = path.join(__dirname, '../proto');
    this.packageDefinition = null;
    this.services = {};
  }

  /**
   * Load all proto definitions
   */
  loadProtoDefinitions() {
    try {
      console.log('Loading protobuf definitions from:', this.protoPath);

      // Load specific proto files
      const protoFiles = [
        path.join(this.protoPath, 'com/cisco/wcc/ccai/media/v1/voicevirtualagent.proto'),
        path.join(this.protoPath, 'com/cisco/wcc/ccai/media/v1/common/byova_common.proto'),
        path.join(this.protoPath, 'com/cisco/wcc/ccai/v1/health.proto')
      ];

      this.packageDefinition = protoLoader.loadSync(protoFiles, {
        keepCase: true,
        longs: String,
        enums: String,
        defaults: true,
        oneofs: true,
        includeDirs: [this.protoPath]
      });

      console.log('✅ Protobuf definitions loaded successfully');
      return this.packageDefinition;
    } catch (error) {
      console.error('❌ Error loading protobuf definitions:', error);
      throw error;
    }
  }

  /**
   * Get Voice Virtual Agent service definition
   */
  getVoiceVirtualAgentService() {
    if (!this.packageDefinition) {
      this.loadProtoDefinitions();
    }

    try {
      const voiceVAProto = grpc.loadPackageDefinition(this.packageDefinition)
        .com.cisco.wcc.ccai.media.v1;

      if (!voiceVAProto.VoiceVirtualAgent) {
        throw new Error('VoiceVirtualAgent service not found in proto definition');
      }

      console.log('✅ Voice Virtual Agent service loaded');
      return voiceVAProto.VoiceVirtualAgent;
    } catch (error) {
      console.error('❌ Error loading Voice Virtual Agent service:', error);
      throw error;
    }
  }

  /**
   * Get Health Check service definition
   */
  getHealthService() {
    if (!this.packageDefinition) {
      this.loadProtoDefinitions();
    }

    try {
      const healthProto = grpc.loadPackageDefinition(this.packageDefinition)
        .com.cisco.wcc.ccai.v1;

      if (!healthProto.Health) {
        throw new Error('Health service not found in proto definition');
      }

      console.log('✅ Health Check service loaded');
      return healthProto.Health;
    } catch (error) {
      console.error('❌ Error loading Health Check service:', error);
      throw error;
    }
  }

  /**
   * Get all message types for Voice Virtual Agent
   */
  getVoiceVAMessages() {
    if (!this.packageDefinition) {
      this.loadProtoDefinitions();
    }

    try {
      const voiceVAProto = grpc.loadPackageDefinition(this.packageDefinition)
        .com.cisco.wcc.ccai.media.v1;

      return {
        VoiceVARequest: voiceVAProto.VoiceVARequest,
        VoiceVAResponse: voiceVAProto.VoiceVAResponse,
        VoiceInput: voiceVAProto.VoiceInput,
        Prompt: voiceVAProto.Prompt,
        ListVARequest: voiceVAProto.ListVARequest,
        ListVAResponse: voiceVAProto.ListVAResponse,
        VirtualAgentInfo: voiceVAProto.VirtualAgentInfo,
        OutputEvent: voiceVAProto.OutputEvent,
        EventInput: voiceVAProto.EventInput,
        DTMFInputs: voiceVAProto.DTMFInputs,
        InputHandlingConfig: voiceVAProto.InputHandlingConfig,
        TextContent: voiceVAProto.TextContent
      };
    } catch (error) {
      console.error('❌ Error loading Voice VA messages:', error);
      throw error;
    }
  }

  /**
   * Get all message types for Health Check
   */
  getHealthMessages() {
    if (!this.packageDefinition) {
      this.loadProtoDefinitions();
    }

    try {
      const healthProto = grpc.loadPackageDefinition(this.packageDefinition)
        .com.cisco.wcc.ccai.v1;

      return {
        HealthCheckRequest: healthProto.HealthCheckRequest,
        HealthCheckResponse: healthProto.HealthCheckResponse
      };
    } catch (error) {
      console.error('❌ Error loading Health Check messages:', error);
      throw error;
    }
  }

  /**
   * Get all services and messages
   */
  getAllServices() {
    if (!this.packageDefinition) {
      this.loadProtoDefinitions();
    }

    return {
      voiceVA: {
        service: this.getVoiceVirtualAgentService(),
        messages: this.getVoiceVAMessages()
      },
      health: {
        service: this.getHealthService(),
        messages: this.getHealthMessages()
      }
    };
  }
}

module.exports = ProtoLoader;
