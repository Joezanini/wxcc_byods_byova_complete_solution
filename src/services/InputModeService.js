/**
 * Input Mode Management Service for BYoVA
 * Handles input mode switching between VOICE, DTMF, and VOICE_DTMF
 */

class InputModeService {
  constructor(config) {
    this.config = config;
    this.inputModes = {
      INPUT_VOICE_MODE_UNSPECIFIED: 0,
      INPUT_VOICE: 1,
      INPUT_EVENT_DTMF: 2,
      INPUT_VOICE_DTMF: 3
    };

    this.modeConfigurations = {
      [this.inputModes.INPUT_VOICE]: {
        name: 'VOICE',
        description: 'Voice input only',
        supportsAudio: true,
        supportsDTMF: false,
        defaultTimers: {
          max_speech_timeout_msec: 10000,
          complete_timeout_msec: 3000,
          incomplete_timeout_msec: 1000
        }
      },
      [this.inputModes.INPUT_EVENT_DTMF]: {
        name: 'DTMF',
        description: 'DTMF input only',
        supportsAudio: false,
        supportsDTMF: true,
        defaultTimers: {
          max_speech_timeout_msec: 0,
          complete_timeout_msec: 0,
          incomplete_timeout_msec: 0
        }
      },
      [this.inputModes.INPUT_VOICE_DTMF]: {
        name: 'VOICE_DTMF',
        description: 'Both voice and DTMF input',
        supportsAudio: true,
        supportsDTMF: true,
        defaultTimers: {
          max_speech_timeout_msec: 10000,
          complete_timeout_msec: 3000,
          incomplete_timeout_msec: 1000
        }
      }
    };

    this.conversationModes = new Map();
  }

  /**
   * Set input mode for conversation
   * @param {string} conversationId - Conversation ID
   * @param {number} inputMode - Input mode enum value
   * @param {Object} customConfig - Custom configuration (optional)
   * @returns {Object} - Mode configuration
   */
  setInputMode(conversationId, inputMode, customConfig = {}) {
    try {
      if (!this.isValidInputMode(inputMode)) {
        throw new Error(`Invalid input mode: ${inputMode}`);
      }

      const modeConfig = this.modeConfigurations[inputMode];
      const conversationMode = {
        conversationId: conversationId,
        inputMode: inputMode,
        modeName: modeConfig.name,
        description: modeConfig.description,
        supportsAudio: modeConfig.supportsAudio,
        supportsDTMF: modeConfig.supportsDTMF,
        timers: { ...modeConfig.defaultTimers, ...customConfig.timers },
        dtmfConfig: {
          inter_digit_timeout_msec: 3000,
          termchar: 16, // DTMF_DIGIT_POUND
          dtmf_input_length: 10,
          ...customConfig.dtmfConfig
        },
        setTime: new Date(),
        isActive: true
      };

      this.conversationModes.set(conversationId, conversationMode);
      console.log(`[InputMode] Set input mode to ${modeConfig.name} for conversation: ${conversationId}`);

      return conversationMode;
    } catch (error) {
      console.error(`[InputMode] Error setting input mode:`, error);
      throw error;
    }
  }

  /**
   * Get input mode for conversation
   * @param {string} conversationId - Conversation ID
   * @returns {Object|null} - Current input mode configuration
   */
  getInputMode(conversationId) {
    return this.conversationModes.get(conversationId) || null;
  }

  /**
   * Switch input mode for conversation
   * @param {string} conversationId - Conversation ID
   * @param {number} newInputMode - New input mode enum value
   * @param {Object} customConfig - Custom configuration (optional)
   * @returns {Object} - Updated mode configuration
   */
  switchInputMode(conversationId, newInputMode, customConfig = {}) {
    try {
      const currentMode = this.getInputMode(conversationId);
      if (currentMode) {
        console.log(`[InputMode] Switching from ${currentMode.modeName} to ${this.modeConfigurations[newInputMode].name} for conversation: ${conversationId}`);
      }

      return this.setInputMode(conversationId, newInputMode, customConfig);
    } catch (error) {
      console.error(`[InputMode] Error switching input mode:`, error);
      throw error;
    }
  }

  /**
   * Validate input for current mode
   * @param {string} conversationId - Conversation ID
   * @param {string} inputType - Type of input ('audio', 'dtmf', 'event')
   * @returns {boolean} - Whether input is valid for current mode
   */
  validateInput(conversationId, inputType) {
    try {
      const modeConfig = this.getInputMode(conversationId);
      if (!modeConfig) {
        return false;
      }

      switch (inputType) {
        case 'audio':
          return modeConfig.supportsAudio;
        case 'dtmf':
          return modeConfig.supportsDTMF;
        case 'event':
          return true; // Events are always valid
        default:
          return false;
      }
    } catch (error) {
      console.error(`[InputMode] Error validating input:`, error);
      return false;
    }
  }

  /**
   * Get input handling configuration for conversation
   * @param {string} conversationId - Conversation ID
   * @returns {Object} - Input handling configuration
   */
  getInputHandlingConfig(conversationId) {
    try {
      const modeConfig = this.getInputMode(conversationId);
      if (!modeConfig) {
        // Return default configuration
        return this.getDefaultInputHandlingConfig();
      }

      return {
        dtmf_config: modeConfig.dtmfConfig,
        speech_timers: modeConfig.timers
      };
    } catch (error) {
      console.error(`[InputMode] Error getting input handling config:`, error);
      return this.getDefaultInputHandlingConfig();
    }
  }

  /**
   * Get default input handling configuration
   * @returns {Object} - Default configuration
   */
  getDefaultInputHandlingConfig() {
    return {
      dtmf_config: {
        inter_digit_timeout_msec: 3000,
        termchar: 16, // DTMF_DIGIT_POUND
        dtmf_input_length: 10
      },
      speech_timers: {
        max_speech_timeout_msec: 10000,
        complete_timeout_msec: 3000,
        incomplete_timeout_msec: 1000
      }
    };
  }

  /**
   * Handle input mode transition based on input type
   * @param {string} conversationId - Conversation ID
   * @param {string} inputType - Type of input received
   * @returns {Object|null} - Mode transition result
   */
  handleInputModeTransition(conversationId, inputType) {
    try {
      const currentMode = this.getInputMode(conversationId);
      if (!currentMode) {
        return null;
      }

      // Check if mode transition is needed
      let newMode = null;
      let transitionReason = '';

      if (inputType === 'dtmf' && currentMode.inputMode === this.inputModes.INPUT_VOICE) {
        // Switch from VOICE to VOICE_DTMF when DTMF is detected
        newMode = this.inputModes.INPUT_VOICE_DTMF;
        transitionReason = 'DTMF detected during voice mode';
      } else if (inputType === 'audio' && currentMode.inputMode === this.inputModes.INPUT_EVENT_DTMF) {
        // Switch from DTMF to VOICE_DTMF when audio is detected
        newMode = this.inputModes.INPUT_VOICE_DTMF;
        transitionReason = 'Audio detected during DTMF mode';
      }

      if (newMode && newMode !== currentMode.inputMode) {
        const updatedMode = this.switchInputMode(conversationId, newMode);

        const transitionResult = {
          conversationId: conversationId,
          previousMode: currentMode.modeName,
          newMode: updatedMode.modeName,
          transitionReason: transitionReason,
          inputType: inputType,
          transitionTime: new Date()
        };

        console.log(`[InputMode] Mode transition: ${currentMode.modeName} -> ${updatedMode.modeName} for conversation: ${conversationId}`);
        return transitionResult;
      }

      return null;
    } catch (error) {
      console.error(`[InputMode] Error handling mode transition:`, error);
      return null;
    }
  }

  /**
   * Check if input mode is valid
   * @param {number} inputMode - Input mode enum value
   * @returns {boolean} - Whether mode is valid
   */
  isValidInputMode(inputMode) {
    return Object.values(this.inputModes).includes(inputMode);
  }

  /**
   * Get available input modes
   * @returns {Object} - Available input modes
   */
  getAvailableInputModes() {
    return { ...this.inputModes };
  }

  /**
   * Get mode configuration for specific mode
   * @param {number} inputMode - Input mode enum value
   * @returns {Object|null} - Mode configuration
   */
  getModeConfiguration(inputMode) {
    return this.modeConfigurations[inputMode] || null;
  }

  /**
   * End conversation input mode
   * @param {string} conversationId - Conversation ID
   * @returns {Object|null} - Mode summary
   */
  endConversationMode(conversationId) {
    try {
      const modeConfig = this.getInputMode(conversationId);
      if (!modeConfig) {
        return null;
      }

      const modeSummary = {
        conversationId: conversationId,
        finalMode: modeConfig.modeName,
        duration: Date.now() - modeConfig.setTime.getTime(),
        endTime: new Date(),
        wasActive: modeConfig.isActive
      };

      // Remove from active modes
      this.conversationModes.delete(conversationId);

      console.log(`[InputMode] Ended input mode for conversation: ${conversationId}`);
      return modeSummary;
    } catch (error) {
      console.error(`[InputMode] Error ending conversation mode:`, error);
      return null;
    }
  }

  /**
   * Get all active conversation modes
   * @returns {Array} - Array of active conversation modes
   */
  getActiveConversationModes() {
    return Array.from(this.conversationModes.values()).filter(mode => mode.isActive);
  }

  /**
   * Clean up inactive conversation modes
   */
  cleanupInactiveModes() {
    const now = Date.now();
    const maxInactiveTime = 30 * 60 * 1000; // 30 minutes
    let cleanedCount = 0;

    for (const [conversationId, mode] of this.conversationModes.entries()) {
      const inactiveTime = now - mode.setTime.getTime();
      if (inactiveTime > maxInactiveTime) {
        this.conversationModes.delete(conversationId);
        cleanedCount++;
        console.log(`[InputMode] Cleaned up inactive conversation mode: ${conversationId}`);
      }
    }

    if (cleanedCount > 0) {
      console.log(`[InputMode] Cleaned up ${cleanedCount} inactive conversation modes`);
    }
  }

  /**
   * Get input mode service statistics
   * @returns {Object} - Service statistics
   */
  getStats() {
    const activeModes = this.getActiveConversationModes();
    const modeCounts = {};

    activeModes.forEach(mode => {
      modeCounts[mode.modeName] = (modeCounts[mode.modeName] || 0) + 1;
    });

    return {
      activeConversations: activeModes.length,
      modeDistribution: modeCounts,
      availableModes: Object.keys(this.modeConfigurations).length,
      totalConversations: this.conversationModes.size
    };
  }

  /**
   * Destroy input mode service and cleanup resources
   */
  destroy() {
    this.conversationModes.clear();
    console.log('[InputMode] Input mode service destroyed');
  }
}

module.exports = InputModeService;
