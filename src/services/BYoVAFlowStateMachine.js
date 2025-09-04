/**
 * BYoVA Flow State Machine
 * Manages conversation flow states and transitions
 */

class BYoVAFlowStateMachine {
  constructor() {
    this.states = {
      IDLE: 'idle',
      SESSION_START: 'session_start',
      WAITING_FOR_INPUT: 'waiting_for_input',
      PROCESSING_INPUT: 'processing_input',
      GENERATING_RESPONSE: 'generating_response',
      PLAYING_RESPONSE: 'playing_response',
      SESSION_END: 'session_end'
    };

    this.transitions = {
      [this.states.IDLE]: [this.states.SESSION_START],
      [this.states.SESSION_START]: [this.states.WAITING_FOR_INPUT, this.states.SESSION_END],
      [this.states.WAITING_FOR_INPUT]: [this.states.PROCESSING_INPUT, this.states.SESSION_END],
      [this.states.PROCESSING_INPUT]: [this.states.GENERATING_RESPONSE, this.states.WAITING_FOR_INPUT, this.states.SESSION_END],
      [this.states.GENERATING_RESPONSE]: [this.states.PLAYING_RESPONSE, this.states.SESSION_END],
      [this.states.PLAYING_RESPONSE]: [this.states.WAITING_FOR_INPUT, this.states.SESSION_END],
      [this.states.SESSION_END]: []
    };
  }

  /**
   * Handle session start
   * @param {string} conversationId - Conversation ID
   * @param {string} orgId - Organization ID
   * @param {string} virtualAgentId - Virtual agent ID
   * @param {Object} conversationState - Current conversation state
   * @returns {Object} - Updated conversation state and response
   */
  handleSessionStart(conversationId, orgId, virtualAgentId, conversationState) {
    try {
      console.log(`[BYoVAFlow] Starting session for conversation: ${conversationId}`);

      // Update conversation state
      const updatedState = {
        ...conversationState,
        currentState: this.states.SESSION_START,
        isWaitingForInput: true,
        currentInputMode: 'INPUT_VOICE'
      };

      // Generate welcome prompt
      const welcomePrompt = {
        text: `Hello! Welcome to the virtual agent service. How can I help you today?`,
        is_barge_in_enabled: true
      };

      // Create response
      const response = {
        prompts: [welcomePrompt],
        output_events: [{
          event_type: 'START_OF_INPUT',
          name: 'session_start',
          metadata: {
            conversation_id: conversationId,
            org_id: orgId,
            virtual_agent_id: virtualAgentId
          }
        }],
        input_sensitive: false,
        input_mode: 'INPUT_VOICE',
        input_handling_config: updatedState.inputHandlingConfig,
        response_type: 'FINAL'
      };

      console.log(`[BYoVAFlow] Session started for conversation: ${conversationId}`);
      return { state: updatedState, response };
    } catch (error) {
      console.error(`[BYoVAFlow] Error handling session start:`, error);
      throw error;
    }
  }

  /**
   * Handle audio input
   * @param {string} conversationId - Conversation ID
   * @param {Object} audioInput - Audio input data
   * @param {Object} conversationState - Current conversation state
   * @returns {Object} - Updated conversation state and response
   */
  handleAudioInput(conversationId, audioInput, conversationState) {
    try {
      console.log(`[BYoVAFlow] Processing audio input for conversation: ${conversationId}`);

      // Update conversation state
      const updatedState = {
        ...conversationState,
        currentState: this.states.PROCESSING_INPUT,
        isWaitingForInput: false
      };

      // Process audio input (placeholder logic)
      const audioProcessed = this.processAudioInput(audioInput);

      // Generate response based on audio input
      const response = this.generateAudioResponse(conversationId, audioProcessed, updatedState);

      console.log(`[BYoVAFlow] Audio input processed for conversation: ${conversationId}`);
      return { state: updatedState, response };
    } catch (error) {
      console.error(`[BYoVAFlow] Error handling audio input:`, error);
      throw error;
    }
  }

  /**
   * Handle DTMF input
   * @param {string} conversationId - Conversation ID
   * @param {Object} dtmfInput - DTMF input data
   * @param {Object} conversationState - Current conversation state
   * @returns {Object} - Updated conversation state and response
   */
  handleDTMFInput(conversationId, dtmfInput, conversationState) {
    try {
      console.log(`[BYoVAFlow] Processing DTMF input for conversation: ${conversationId}`);

      // Update conversation state
      const updatedState = {
        ...conversationState,
        currentState: this.states.PROCESSING_INPUT,
        isWaitingForInput: false
      };

      // Process DTMF input
      const dtmfProcessed = this.processDTMFInput(dtmfInput);

      // Generate response based on DTMF input
      const response = this.generateDTMFResponse(conversationId, dtmfProcessed, updatedState);

      console.log(`[BYoVAFlow] DTMF input processed for conversation: ${conversationId}`);
      return { state: updatedState, response };
    } catch (error) {
      console.error(`[BYoVAFlow] Error handling DTMF input:`, error);
      throw error;
    }
  }

  /**
   * Handle event input
   * @param {string} conversationId - Conversation ID
   * @param {Object} eventInput - Event input data
   * @param {Object} conversationState - Current conversation state
   * @returns {Object} - Updated conversation state and response
   */
  handleEventInput(conversationId, eventInput, conversationState) {
    try {
      console.log(`[BYoVAFlow] Processing event input for conversation: ${conversationId}`, eventInput.event_type);

      switch (eventInput.event_type) {
        case 'SESSION_START':
          return this.handleSessionStart(conversationId, conversationState.orgId, conversationState.virtualAgentId, conversationState);

        case 'SESSION_END':
          return this.handleSessionEnd(conversationId, conversationState);

        case 'NO_INPUT':
          return this.handleNoInput(conversationId, conversationState);

        case 'START_OF_DTMF':
          return this.handleStartOfDTMF(conversationId, conversationState);

        default:
          console.log(`[BYoVAFlow] Unhandled event type: ${eventInput.event_type}`);
          return { state: conversationState, response: null };
      }
    } catch (error) {
      console.error(`[BYoVAFlow] Error handling event input:`, error);
      throw error;
    }
  }

  /**
   * Handle session end
   * @param {string} conversationId - Conversation ID
   * @param {Object} conversationState - Current conversation state
   * @returns {Object} - Updated conversation state and response
   */
  handleSessionEnd(conversationId, conversationState) {
    try {
      console.log(`[BYoVAFlow] Ending session for conversation: ${conversationId}`);

      // Update conversation state
      const updatedState = {
        ...conversationState,
        currentState: this.states.SESSION_END,
        isActive: false,
        isWaitingForInput: false,
        endTime: new Date()
      };

      // Generate final response
      const response = {
        prompts: [{
          text: 'Thank you for using our virtual agent service. Goodbye!',
          is_barge_in_enabled: false
        }],
        output_events: [{
          event_type: 'SESSION_END',
          name: 'session_end',
          metadata: {
            conversation_id: conversationId,
            duration: updatedState.endTime - updatedState.startTime
          }
        }],
        input_sensitive: false,
        input_mode: 'INPUT_VOICE_MODE_UNSPECIFIED',
        input_handling_config: updatedState.inputHandlingConfig,
        session_transcript: {
          text: updatedState.sessionTranscript || 'No transcript available',
          language_code: 'en-US'
        },
        session_summary: {
          text: updatedState.sessionSummary || 'Session completed',
          language_code: 'en-US'
        },
        response_type: 'FINAL'
      };

      console.log(`[BYoVAFlow] Session ended for conversation: ${conversationId}`);
      return { state: updatedState, response };
    } catch (error) {
      console.error(`[BYoVAFlow] Error handling session end:`, error);
      throw error;
    }
  }

  /**
   * Handle no input event
   * @param {string} conversationId - Conversation ID
   * @param {Object} conversationState - Current conversation state
   * @returns {Object} - Updated conversation state and response
   */
  handleNoInput(conversationId, conversationState) {
    try {
      console.log(`[BYoVAFlow] Handling no input for conversation: ${conversationId}`);

      // Update conversation state
      const updatedState = {
        ...conversationState,
        currentState: this.states.WAITING_FOR_INPUT,
        isWaitingForInput: true
      };

      // Generate no input response
      const response = {
        prompts: [{
          text: 'I didn\'t hear anything. Please try again.',
          is_barge_in_enabled: true
        }],
        output_events: [{
          event_type: 'NO_INPUT',
          name: 'no_input',
          metadata: {
            conversation_id: conversationId
          }
        }],
        input_sensitive: false,
        input_mode: 'INPUT_VOICE',
        input_handling_config: updatedState.inputHandlingConfig,
        response_type: 'FINAL'
      };

      return { state: updatedState, response };
    } catch (error) {
      console.error(`[BYoVAFlow] Error handling no input:`, error);
      throw error;
    }
  }

  /**
   * Handle start of DTMF event
   * @param {string} conversationId - Conversation ID
   * @param {Object} conversationState - Current conversation state
   * @returns {Object} - Updated conversation state and response
   */
  handleStartOfDTMF(conversationId, conversationState) {
    try {
      console.log(`[BYoVAFlow] Handling start of DTMF for conversation: ${conversationId}`);

      // Update conversation state
      const updatedState = {
        ...conversationState,
        currentState: this.states.PROCESSING_INPUT,
        currentInputMode: 'INPUT_EVENT_DTMF',
        isWaitingForInput: false
      };

      // Generate DTMF start response
      const response = {
        prompts: [],
        output_events: [{
          event_type: 'START_OF_INPUT',
          name: 'start_of_dtmf',
          metadata: {
            conversation_id: conversationId,
            input_mode: 'DTMF'
          }
        }],
        input_sensitive: false,
        input_mode: 'INPUT_EVENT_DTMF',
        input_handling_config: updatedState.inputHandlingConfig,
        response_type: 'FINAL'
      };

      return { state: updatedState, response };
    } catch (error) {
      console.error(`[BYoVAFlow] Error handling start of DTMF:`, error);
      throw error;
    }
  }

  /**
   * Process audio input (placeholder)
   * @param {Object} audioInput - Audio input data
   * @returns {Object} - Processed audio information
   */
  processAudioInput(audioInput) {
    // Placeholder for audio processing logic
    return {
      hasAudio: true,
      duration: audioInput.sample_rate_hertz ? (audioInput.caller_audio.length / audioInput.sample_rate_hertz) * 1000 : 0,
      encoding: audioInput.encoding,
      sampleRate: audioInput.sample_rate_hertz,
      language: audioInput.language_code
    };
  }

  /**
   * Process DTMF input
   * @param {Object} dtmfInput - DTMF input data
   * @returns {Object} - Processed DTMF information
   */
  processDTMFInput(dtmfInput) {
    const digits = dtmfInput.dtmf_events.map(event => this.dtmfEventToDigit(event));
    return {
      sequence: digits.join(''),
      digits: digits,
      length: digits.length
    };
  }

  /**
   * Convert DTMF event to digit
   * @param {number} dtmfEvent - DTMF event enum value
   * @returns {string} - DTMF digit
   */
  dtmfEventToDigit(dtmfEvent) {
    const dtmfMap = {
      1: '1', 2: '2', 3: '3', 4: '4',
      5: '5', 6: '6', 7: '7', 8: '8',
      9: '9', 10: '0', 11: 'A', 12: 'B',
      13: 'C', 14: 'D', 15: '*', 16: '#'
    };
    return dtmfMap[dtmfEvent] || '?';
  }

  /**
   * Generate audio response
   * @param {string} conversationId - Conversation ID
   * @param {Object} audioProcessed - Processed audio information
   * @param {Object} conversationState - Current conversation state
   * @returns {Object} - Response object
   */
  generateAudioResponse(conversationId, audioProcessed, conversationState) {
    // Placeholder response logic
    const response = {
      prompts: [{
        text: `I heard your audio input. The audio was ${audioProcessed.duration}ms long. How can I help you further?`,
        is_barge_in_enabled: true
      }],
      output_events: [{
        event_type: 'END_OF_INPUT',
        name: 'audio_processed',
        metadata: {
          conversation_id: conversationId,
          audio_duration: audioProcessed.duration,
          encoding: audioProcessed.encoding
        }
      }],
      input_sensitive: false,
      input_mode: 'INPUT_VOICE',
      input_handling_config: conversationState.inputHandlingConfig,
      response_type: 'FINAL'
    };

    return response;
  }

  /**
   * Generate DTMF response
   * @param {string} conversationId - Conversation ID
   * @param {Object} dtmfProcessed - Processed DTMF information
   * @param {Object} conversationState - Current conversation state
   * @returns {Object} - Response object
   */
  generateDTMFResponse(conversationId, dtmfProcessed, conversationState) {
    // Placeholder response logic
    const response = {
      prompts: [{
        text: `I received your DTMF input: ${dtmfProcessed.sequence}. How can I help you further?`,
        is_barge_in_enabled: true
      }],
      output_events: [{
        event_type: 'END_OF_INPUT',
        name: 'dtmf_processed',
        metadata: {
          conversation_id: conversationId,
          dtmf_sequence: dtmfProcessed.sequence,
          dtmf_length: dtmfProcessed.length
        }
      }],
      input_sensitive: false,
      input_mode: 'INPUT_VOICE',
      input_handling_config: conversationState.inputHandlingConfig,
      response_type: 'FINAL'
    };

    return response;
  }

  /**
   * Validate state transition
   * @param {string} fromState - Current state
   * @param {string} toState - Target state
   * @returns {boolean} - Whether transition is valid
   */
  isValidTransition(fromState, toState) {
    const allowedTransitions = this.transitions[fromState] || [];
    return allowedTransitions.includes(toState);
  }

  /**
   * Get available states
   * @returns {Object} - Available states
   */
  getStates() {
    return { ...this.states };
  }

  /**
   * Get state transitions
   * @returns {Object} - State transitions
   */
  getTransitions() {
    return { ...this.transitions };
  }
}

module.exports = BYoVAFlowStateMachine;
