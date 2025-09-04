/**
 * Voice Virtual Agent Service for BYoVA
 * Implements the core Voice Virtual Agent functionality
 */

const grpc = require('@grpc/grpc-js');
const ConversationStateManager = require('./ConversationStateManager');
const AudioProcessingPipeline = require('./AudioProcessingPipeline');
const BYoVAFlowStateMachine = require('./BYoVAFlowStateMachine');
const AudioStreamingService = require('./AudioStreamingService');
const BargeInService = require('./BargeInService');
const InputModeService = require('./InputModeService');
const SessionTranscriptService = require('./SessionTranscriptService');
const WAVFilePlaybackService = require('./WAVFilePlaybackService');
const { config } = require('../config/config');

class VoiceVirtualAgentService {
  constructor() {
    this.conversationManager = new ConversationStateManager();
    this.audioPipeline = new AudioProcessingPipeline(config.voiceVA.audio);
    this.flowStateMachine = new BYoVAFlowStateMachine();
    this.audioStreamingService = new AudioStreamingService(config.voiceVA.audio);
    this.bargeInService = new BargeInService(config.voiceVA.bargeIn || {});
    this.inputModeService = new InputModeService(config.voiceVA.inputMode || {});
    this.transcriptService = new SessionTranscriptService(config.voiceVA.transcript || {});
    this.wavPlaybackService = new WAVFilePlaybackService();
    this.virtualAgents = new Map();
    this.initializeDefaultAgent();
  }

  /**
   * Initialize default virtual agent
   */
  initializeDefaultAgent() {
    const defaultAgent = {
      virtual_agent_id: config.voiceVA.defaultAgent.id,
      virtual_agent_name: config.voiceVA.defaultAgent.name,
      is_default: true,
      attributes: {
        description: 'Default virtual agent for BYoVA',
        version: '1.0.0',
        capabilities: ['voice', 'dtmf'],
        language: 'en-US'
      }
    };

    this.virtualAgents.set(defaultAgent.virtual_agent_id, defaultAgent);
    console.log(`[VoiceVA] Initialized default virtual agent: ${defaultAgent.virtual_agent_name}`);
  }

  /**
   * Handle ProcessCallerInput bidirectional streaming
   * @param {Object} call - gRPC call object
   */
  processCallerInput(call) {
    const conversationId = this.generateConversationId();
    let conversationState = null;

    console.log(`[VoiceVA] Starting ProcessCallerInput stream for conversation: ${conversationId}`);

    // Handle incoming requests
    call.on('data', (request) => {
      try {
        this.handleVoiceVARequest(conversationId, request, call);
      } catch (error) {
        console.error(`[VoiceVA] Error handling request:`, error);
        this.sendErrorResponse(call, error);
      }
    });

    // Handle stream end
    call.on('end', () => {
      console.log(`[VoiceVA] ProcessCallerInput stream ended for conversation: ${conversationId}`);
      if (conversationState) {
        this.conversationManager.endConversation(conversationId);
      }
    });

    // Handle stream errors
    call.on('error', (error) => {
      console.error(`[VoiceVA] ProcessCallerInput stream error:`, error);
      if (conversationState) {
        this.conversationManager.endConversation(conversationId);
      }
    });

    // Handle client cancellation
    call.on('cancelled', () => {
      console.log(`[VoiceVA] ProcessCallerInput stream cancelled for conversation: ${conversationId}`);
      if (conversationState) {
        this.conversationManager.endConversation(conversationId);
      }
    });
  }

  /**
   * Handle individual VoiceVARequest
   * @param {string} conversationId - Conversation ID
   * @param {Object} request - VoiceVARequest object
   * @param {Object} call - gRPC call object
   */
  async handleVoiceVARequest(conversationId, request, call) {
    try {
      console.log(`[VoiceVA] Processing request for conversation: ${conversationId}`, {
        customer_org_id: request.customer_org_id,
        virtual_agent_id: request.virtual_agent_id,
        input_type: this.getInputType(request)
      });

      // Get or create conversation state
      let conversationState = this.conversationManager.getConversation(conversationId);
      if (!conversationState) {
        conversationState = this.conversationManager.createConversation(
          conversationId,
          request.customer_org_id,
          request.virtual_agent_id || config.voiceVA.defaultAgent.id
        );

        // Initialize advanced services for new conversation
        this.initializeAdvancedServices(conversationId, request);
      }

      // Process different input types
      let response = null;
      if (request.audio_input) {
        response = await this.handleAudioInput(conversationId, request.audio_input, conversationState);
      } else if (request.dtmf_input) {
        response = await this.handleDTMFInput(conversationId, request.dtmf_input, conversationState);
      } else if (request.event_input) {
        response = await this.handleEventInput(conversationId, request.event_input, conversationState);
      } else {
        throw new Error('No valid input type provided in request');
      }

      // Send response if available
      if (response) {
        call.write(response);
        console.log(`[VoiceVA] Sent response for conversation: ${conversationId}`);
      }

    } catch (error) {
      console.error(`[VoiceVA] Error processing request:`, error);
      this.sendErrorResponse(call, error);
    }
  }

  /**
   * Handle audio input
   * @param {string} conversationId - Conversation ID
   * @param {Object} audioInput - Audio input data
   * @param {Object} conversationState - Current conversation state
   * @returns {Object} - VoiceVAResponse
   */
  async handleAudioInput(conversationId, audioInput, conversationState) {
    try {
      console.log(`[VoiceVA] Processing audio input for conversation: ${conversationId}`);

      // Check for barge-in during prompt playback
      const bargeInResult = this.bargeInService.checkBargeIn(
        conversationId,
        audioInput.caller_audio,
        audioInput.encoding
      );

      if (bargeInResult) {
        return this.handleBargeInResponse(conversationId, bargeInResult);
      }

      // Validate input mode
      if (!this.inputModeService.validateInput(conversationId, 'audio')) {
        throw new Error('Audio input not supported in current input mode');
      }

      // Process audio through pipeline
      const audioProcessed = this.audioPipeline.processAudio(
        audioInput.caller_audio,
        audioInput.encoding,
        audioInput.sample_rate_hertz
      );

      // Add audio to conversation buffer
      this.conversationManager.addAudioData(conversationId, audioInput.caller_audio);

      // Add to transcript
      this.transcriptService.addInteraction(conversationId, {
        type: 'user_input',
        content: `Audio input (${audioProcessed.duration}ms, ${audioProcessed.encoding})`,
        inputType: 'audio',
        duration: audioProcessed.duration,
        metadata: {
          encoding: audioProcessed.encoding,
          sampleRate: audioProcessed.sampleRate,
          isValid: audioProcessed.isValid
        }
      });

      // Use flow state machine to handle audio input
      const { state: updatedState, response } = this.flowStateMachine.handleAudioInput(
        conversationId,
        audioInput,
        conversationState
      );

      // Update conversation state
      this.conversationManager.updateConversation(conversationId, updatedState);

      // Handle input mode transitions
      this.inputModeService.handleInputModeTransition(conversationId, 'audio');

      // Update response with current input handling config
      response.input_handling_config = this.inputModeService.getInputHandlingConfig(conversationId);

      return response;
    } catch (error) {
      console.error(`[VoiceVA] Error handling audio input:`, error);
      throw error;
    }
  }

  /**
   * Handle DTMF input
   * @param {string} conversationId - Conversation ID
   * @param {Object} dtmfInput - DTMF input data
   * @param {Object} conversationState - Current conversation state
   * @returns {Object} - VoiceVAResponse
   */
  async handleDTMFInput(conversationId, dtmfInput, conversationState) {
    try {
      console.log(`[VoiceVA] Processing DTMF input for conversation: ${conversationId}`);

      // Process DTMF through pipeline
      const dtmfProcessed = this.audioPipeline.processDTMFInput(dtmfInput.dtmf_events);

      // Add DTMF to conversation buffer
      this.conversationManager.addDTMFInput(conversationId, dtmfInput.dtmf_events);

      // Use flow state machine to handle DTMF input
      const { state: updatedState, response } = this.flowStateMachine.handleDTMFInput(
        conversationId,
        dtmfInput,
        conversationState
      );

      // Update conversation state
      this.conversationManager.updateConversation(conversationId, updatedState);

      return response;
    } catch (error) {
      console.error(`[VoiceVA] Error handling DTMF input:`, error);
      throw error;
    }
  }

  /**
   * Handle event input
   * @param {string} conversationId - Conversation ID
   * @param {Object} eventInput - Event input data
   * @param {Object} conversationState - Current conversation state
   * @returns {Object} - VoiceVAResponse
   */
  async handleEventInput(conversationId, eventInput, conversationState) {
    try {
      console.log(`[VoiceVA] Processing event input for conversation: ${conversationId}`, eventInput.event_type);

      // Use flow state machine to handle event input
      const { state: updatedState, response } = this.flowStateMachine.handleEventInput(
        conversationId,
        eventInput,
        conversationState
      );

      // Update conversation state
      this.conversationManager.updateConversation(conversationId, updatedState);

      return response;
    } catch (error) {
      console.error(`[VoiceVA] Error handling event input:`, error);
      throw error;
    }
  }

  /**
   * Handle ListVirtualAgents unary RPC
   * @param {Object} call - gRPC call object
   * @param {Function} callback - gRPC callback
   */
  listVirtualAgents(call, callback) {
    try {
      console.log(`[VoiceVA] Listing virtual agents for org: ${call.request.customer_org_id}`);

      const virtualAgents = Array.from(this.virtualAgents.values());

      const response = {
        virtual_agents: virtualAgents
      };

      console.log(`[VoiceVA] Returning ${virtualAgents.length} virtual agents`);
      callback(null, response);
    } catch (error) {
      console.error(`[VoiceVA] Error listing virtual agents:`, error);
      callback({
        code: grpc.status.INTERNAL,
        message: 'Failed to list virtual agents'
      });
    }
  }

  /**
   * Get input type from request
   * @param {Object} request - VoiceVARequest
   * @returns {string} - Input type
   */
  getInputType(request) {
    if (request.audio_input) return 'audio';
    if (request.dtmf_input) return 'dtmf';
    if (request.event_input) return 'event';
    return 'unknown';
  }

  /**
   * Generate unique conversation ID
   * @returns {string} - Unique conversation ID
   */
  generateConversationId() {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 15);
    return `conv_${timestamp}_${random}`;
  }

  /**
   * Send error response
   * @param {Object} call - gRPC call object
   * @param {Error} error - Error object
   */
  sendErrorResponse(call, error) {
    try {
      const errorResponse = {
        prompts: [],
        output_events: [{
          event_type: 'CUSTOM_EVENT',
          name: 'error',
          metadata: {
            error: error.message,
            timestamp: new Date().toISOString()
          }
        }],
        input_sensitive: false,
        input_mode: 'INPUT_VOICE',
        input_handling_config: {
          dtmf_config: {
            inter_digit_timeout_msec: 3000,
            termchar: 16,
            dtmf_input_length: 10
          },
          speech_timers: {
            max_speech_timeout_msec: 10000,
            complete_timeout_msec: 3000,
            incomplete_timeout_msec: 1000
          }
        },
        response_type: 'FINAL'
      };

      call.write(errorResponse);
    } catch (writeError) {
      console.error(`[VoiceVA] Error sending error response:`, writeError);
    }
  }

  /**
   * Get service statistics
   * @returns {Object} - Service statistics
   */
  getStats() {
    return {
      virtualAgents: this.virtualAgents.size,
      activeConversations: this.conversationManager.getActiveConversations().length,
      conversationStats: this.conversationManager.getStats(),
      audioStats: this.audioPipeline.getStats(),
      flowStates: this.flowStateMachine.getStates()
    };
  }

  /**
   * Add virtual agent
   * @param {Object} agent - Virtual agent configuration
   */
  addVirtualAgent(agent) {
    this.virtualAgents.set(agent.virtual_agent_id, agent);
    console.log(`[VoiceVA] Added virtual agent: ${agent.virtual_agent_name}`);
  }

  /**
   * Remove virtual agent
   * @param {string} agentId - Virtual agent ID
   */
  removeVirtualAgent(agentId) {
    if (this.virtualAgents.has(agentId)) {
      const agent = this.virtualAgents.get(agentId);
      this.virtualAgents.delete(agentId);
      console.log(`[VoiceVA] Removed virtual agent: ${agent.virtual_agent_name}`);
    }
  }

  /**
   * Get virtual agent by ID
   * @param {string} agentId - Virtual agent ID
   * @returns {Object|null} - Virtual agent or null
   */
  getVirtualAgent(agentId) {
    return this.virtualAgents.get(agentId) || null;
  }

  /**
   * Initialize advanced services for new conversation
   * @param {string} conversationId - Conversation ID
   * @param {Object} request - Initial request
   */
  initializeAdvancedServices(conversationId, request) {
    try {
      // Initialize input mode
      this.inputModeService.setInputMode(conversationId, 1); // INPUT_VOICE

      // Initialize transcript service
      this.transcriptService.initializeSessionTranscript(conversationId, {
        orgId: request.customer_org_id,
        virtualAgentId: request.virtual_agent_id || config.voiceVA.defaultAgent.id,
        language: 'en-US'
      });

      // Initialize audio streaming session
      this.audioStreamingService.startStreamingSession(conversationId, {
        encoding: 'MULAW',
        sampleRate: 8000,
        channels: 1
      });

      // Initialize WAV playback service callbacks
      this.initializeWAVPlaybackCallbacks(conversationId);

      console.log(`[VoiceVA] Initialized advanced services for conversation: ${conversationId}`);
    } catch (error) {
      console.error(`[VoiceVA] Error initializing advanced services:`, error);
    }
  }

  /**
   * Initialize WAV playback callbacks for a conversation
   * @param {string} conversationId - Conversation ID
   */
  initializeWAVPlaybackCallbacks(conversationId) {
    const callbacks = {
      onAudioData: (audioChunk, metadata) => {
        console.log(`[VoiceVA] WAV playback audio data: ${metadata.fileName} chunk ${metadata.chunkIndex + 1}/${metadata.totalChunks}`);

        // Process audio chunk through the audio pipeline
        this.audioPipeline.processAudioChunk(audioChunk, {
          conversationId,
          source: 'wav_playback',
          metadata
        });
      },

      onPlaybackComplete: (fileName, metadata) => {
        console.log(`[VoiceVA] WAV playback completed: ${fileName} (${metadata.duration}ms)`);

        // Update conversation state
        const conversation = this.conversationManager.getConversation(conversationId);
        if (conversation) {
          conversation.lastAudioPlayed = fileName;
          conversation.lastPlaybackTime = Date.now();
        }

        // Log to transcript
        this.transcriptService.logInteraction(conversationId, {
          type: 'audio_playback',
          content: `Played audio file: ${fileName}`,
          timestamp: Date.now()
        });
      }
    };

    this.wavPlaybackService.registerCallbacks(conversationId, callbacks);
  }

  /**
   * Handle barge-in response
   * @param {string} conversationId - Conversation ID
   * @param {Object} bargeInResult - Barge-in detection result
   * @returns {Object} - Barge-in response
   */
  handleBargeInResponse(conversationId, bargeInResult) {
    try {
      // Add barge-in to transcript
      this.transcriptService.addInteraction(conversationId, {
        type: 'system_event',
        content: 'User barged in during prompt playback',
        inputType: 'audio',
        metadata: {
          energy: bargeInResult.energy,
          bargeInTime: bargeInResult.bargeInTime
        }
      });

      // Create barge-in response
      const response = {
        prompts: [],
        output_events: [{
          event_type: 'START_OF_INPUT',
          name: 'barge_in',
          metadata: {
            conversation_id: conversationId,
            energy: bargeInResult.energy,
            barge_in_time: bargeInResult.bargeInTime
          }
        }],
        input_sensitive: false,
        input_mode: 'INPUT_VOICE',
        input_handling_config: this.inputModeService.getInputHandlingConfig(conversationId),
        response_type: 'FINAL'
      };

      console.log(`[VoiceVA] Handled barge-in for conversation: ${conversationId}`);
      return response;
    } catch (error) {
      console.error(`[VoiceVA] Error handling barge-in response:`, error);
      throw error;
    }
  }

  /**
   * Start prompt playback with barge-in support
   * @param {string} conversationId - Conversation ID
   * @param {Object} prompt - Prompt object
   * @returns {Object} - Prompt playback session
   */
  startPromptPlayback(conversationId, prompt) {
    return this.bargeInService.startPromptPlayback(conversationId, prompt);
  }

  /**
   * Complete prompt playback
   * @param {string} conversationId - Conversation ID
   * @returns {Object} - Playback completion summary
   */
  completePromptPlayback(conversationId) {
    return this.bargeInService.completePromptPlayback(conversationId);
  }

  /**
   * Get session transcript
   * @param {string} conversationId - Conversation ID
   * @returns {string} - Session transcript
   */
  getSessionTranscript(conversationId) {
    return this.transcriptService.getTranscriptText(conversationId);
  }

  /**
   * Get session summary
   * @param {string} conversationId - Conversation ID
   * @returns {string} - Session summary
   */
  getSessionSummary(conversationId) {
    return this.transcriptService.getSessionSummary(conversationId);
  }

  /**
   * Generate session summary
   * @param {string} conversationId - Conversation ID
   * @returns {Object} - Session summary
   */
  generateSessionSummary(conversationId) {
    return this.transcriptService.generateSessionSummary(conversationId);
  }

  /**
   * Get advanced service statistics
   * @returns {Object} - Advanced service statistics
   */
  getAdvancedStats() {
    return {
      audioStreaming: this.audioStreamingService.getStats(),
      bargeIn: this.bargeInService.getStats(),
      inputMode: this.inputModeService.getStats(),
      transcript: this.transcriptService.getStats()
    };
  }

  /**
   * Play WAV file for a conversation
   * @param {string} conversationId - Conversation ID
   * @param {string} fileName - Name of the WAV file to play
   * @param {Object} options - Playback options
   * @returns {boolean} Success status
   */
  playWAVFile(conversationId, fileName, options = {}) {
    try {
      const success = this.wavPlaybackService.queueAudioFile(conversationId, fileName, options);

      if (success) {
        console.log(`[VoiceVA] Queued WAV file for playback: ${fileName} (conversation: ${conversationId})`);

        // Log to transcript
        this.transcriptService.logInteraction(conversationId, {
          type: 'wav_playback_start',
          content: `Started playing: ${fileName}`,
          timestamp: Date.now()
        });
      }

      return success;
    } catch (error) {
      console.error(`[VoiceVA] Error playing WAV file:`, error);
      return false;
    }
  }

  /**
   * Play WAV file immediately (clears queue)
   * @param {string} conversationId - Conversation ID
   * @param {string} fileName - Name of the WAV file to play
   * @param {Object} options - Playback options
   * @returns {boolean} Success status
   */
  playWAVFileImmediately(conversationId, fileName, options = {}) {
    try {
      const success = this.wavPlaybackService.playImmediately(conversationId, fileName, options);

      if (success) {
        console.log(`[VoiceVA] Playing WAV file immediately: ${fileName} (conversation: ${conversationId})`);

        // Log to transcript
        this.transcriptService.logInteraction(conversationId, {
          type: 'wav_playback_immediate',
          content: `Playing immediately: ${fileName}`,
          timestamp: Date.now()
        });
      }

      return success;
    } catch (error) {
      console.error(`[VoiceVA] Error playing WAV file immediately:`, error);
      return false;
    }
  }

  /**
   * Stop WAV playback for a conversation
   * @param {string} conversationId - Conversation ID
   */
  stopWAVPlayback(conversationId) {
    try {
      this.wavPlaybackService.stopPlayback(conversationId);
      console.log(`[VoiceVA] Stopped WAV playback for conversation: ${conversationId}`);

      // Log to transcript
      this.transcriptService.logInteraction(conversationId, {
        type: 'wav_playback_stop',
        content: 'Stopped audio playback',
        timestamp: Date.now()
      });
    } catch (error) {
      console.error(`[VoiceVA] Error stopping WAV playback:`, error);
    }
  }

  /**
   * Get WAV playback status for a conversation
   * @param {string} conversationId - Conversation ID
   * @returns {Object} Playback status
   */
  getWAVPlaybackStatus(conversationId) {
    return this.wavPlaybackService.getPlaybackStatus(conversationId);
  }

  /**
   * Get available WAV files
   * @returns {Array} List of available WAV files
   */
  getAvailableWAVFiles() {
    return this.wavPlaybackService.getAvailableFiles();
  }

  /**
   * Get WAV file metadata
   * @param {string} fileName - Name of the WAV file
   * @returns {Object|null} File metadata
   */
  getWAVFileMetadata(fileName) {
    return this.wavPlaybackService.getAudioFileMetadata(fileName);
  }

  /**
   * Refresh available WAV files
   */
  refreshWAVFiles() {
    this.wavPlaybackService.refreshAudioFiles();
    console.log('[VoiceVA] Refreshed available WAV files');
  }

  /**
   * Destroy service and cleanup resources
   */
  destroy() {
    this.conversationManager.destroy();
    this.audioStreamingService.destroy();
    this.bargeInService.destroy();
    this.inputModeService.destroy();
    this.transcriptService.destroy();
    this.virtualAgents.clear();
    console.log('[VoiceVA] Voice Virtual Agent service destroyed');
  }
}

module.exports = VoiceVirtualAgentService;
