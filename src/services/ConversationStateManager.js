/**
 * Conversation State Manager for BYoVA
 * Manages conversation state, audio buffering, and session tracking
 */

const { v4: uuidv4 } = require('uuid');

class ConversationStateManager {
  constructor() {
    this.conversations = new Map();
    this.cleanupInterval = null;
    this.maxInactiveTime = 30 * 60 * 1000; // 30 minutes
    this.startCleanupTimer();
  }

  /**
   * Create new conversation
   * @param {string} conversationId - Unique conversation identifier
   * @param {string} orgId - Organization ID
   * @param {string} virtualAgentId - Virtual agent ID
   * @returns {Object} - Conversation state
   */
  createConversation(conversationId, orgId, virtualAgentId) {
    const state = {
      id: conversationId,
      orgId: orgId,
      virtualAgentId: virtualAgentId,
      startTime: new Date(),
      lastActivity: new Date(),
      audioBuffer: Buffer.alloc(0),
      dtmfBuffer: [],
      currentInputMode: 'INPUT_VOICE',
      isActive: true,
      sessionTranscript: '',
      sessionSummary: '',
      prompts: [],
      currentPrompt: null,
      isWaitingForInput: false,
      inputHandlingConfig: {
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
      },
      metadata: {}
    };

    this.conversations.set(conversationId, state);
    console.log(`[ConversationState] Created conversation: ${conversationId} for org: ${orgId}`);
    return state;
  }

  /**
   * Get conversation state
   * @param {string} conversationId - Conversation ID
   * @returns {Object|null} - Conversation state or null if not found
   */
  getConversation(conversationId) {
    const state = this.conversations.get(conversationId);
    if (state) {
      state.lastActivity = new Date();
    }
    return state;
  }

  /**
   * Update conversation state
   * @param {string} conversationId - Conversation ID
   * @param {Object} updates - Updates to apply
   * @returns {Object|null} - Updated conversation state
   */
  updateConversation(conversationId, updates) {
    const state = this.conversations.get(conversationId);
    if (state) {
      Object.assign(state, updates);
      state.lastActivity = new Date();
      console.log(`[ConversationState] Updated conversation: ${conversationId}`);
      return state;
    }
    return null;
  }

  /**
   * Add audio data to conversation buffer
   * @param {string} conversationId - Conversation ID
   * @param {Buffer} audioData - Audio data to append
   * @returns {Object|null} - Updated conversation state
   */
  addAudioData(conversationId, audioData) {
    const state = this.conversations.get(conversationId);
    if (state) {
      state.audioBuffer = Buffer.concat([state.audioBuffer, audioData]);
      state.lastActivity = new Date();
      console.log(`[ConversationState] Added ${audioData.length} bytes to audio buffer for conversation: ${conversationId}`);
      return state;
    }
    return null;
  }

  /**
   * Clear audio buffer for conversation
   * @param {string} conversationId - Conversation ID
   * @returns {Object|null} - Updated conversation state
   */
  clearAudioBuffer(conversationId) {
    const state = this.conversations.get(conversationId);
    if (state) {
      state.audioBuffer = Buffer.alloc(0);
      state.lastActivity = new Date();
      console.log(`[ConversationState] Cleared audio buffer for conversation: ${conversationId}`);
      return state;
    }
    return null;
  }

  /**
   * Add DTMF input to conversation
   * @param {string} conversationId - Conversation ID
   * @param {Array} dtmfEvents - DTMF events array
   * @returns {Object|null} - Updated conversation state
   */
  addDTMFInput(conversationId, dtmfEvents) {
    const state = this.conversations.get(conversationId);
    if (state) {
      state.dtmfBuffer.push(...dtmfEvents);
      state.lastActivity = new Date();
      console.log(`[ConversationState] Added DTMF input to conversation: ${conversationId}`, dtmfEvents);
      return state;
    }
    return null;
  }

  /**
   * Clear DTMF buffer for conversation
   * @param {string} conversationId - Conversation ID
   * @returns {Object|null} - Updated conversation state
   */
  clearDTMFBuffer(conversationId) {
    const state = this.conversations.get(conversationId);
    if (state) {
      state.dtmfBuffer = [];
      state.lastActivity = new Date();
      console.log(`[ConversationState] Cleared DTMF buffer for conversation: ${conversationId}`);
      return state;
    }
    return null;
  }

  /**
   * Add prompt to conversation
   * @param {string} conversationId - Conversation ID
   * @param {Object} prompt - Prompt object
   * @returns {Object|null} - Updated conversation state
   */
  addPrompt(conversationId, prompt) {
    const state = this.conversations.get(conversationId);
    if (state) {
      const promptWithId = {
        ...prompt,
        id: uuidv4(),
        timestamp: new Date(),
        status: 'queued'
      };
      state.prompts.push(promptWithId);
      state.lastActivity = new Date();
      console.log(`[ConversationState] Added prompt to conversation: ${conversationId}`, promptWithId.id);
      return state;
    }
    return null;
  }

  /**
   * Get next prompt for conversation
   * @param {string} conversationId - Conversation ID
   * @returns {Object|null} - Next queued prompt or null
   */
  getNextPrompt(conversationId) {
    const state = this.conversations.get(conversationId);
    if (state) {
      return state.prompts.find(p => p.status === 'queued') || null;
    }
    return null;
  }

  /**
   * Mark prompt as played
   * @param {string} conversationId - Conversation ID
   * @param {string} promptId - Prompt ID
   * @returns {Object|null} - Updated conversation state
   */
  markPromptPlayed(conversationId, promptId) {
    const state = this.conversations.get(conversationId);
    if (state) {
      const prompt = state.prompts.find(p => p.id === promptId);
      if (prompt) {
        prompt.status = 'played';
        prompt.playedAt = new Date();
        state.lastActivity = new Date();
        console.log(`[ConversationState] Marked prompt as played: ${promptId}`);
      }
      return state;
    }
    return null;
  }

  /**
   * Update session transcript
   * @param {string} conversationId - Conversation ID
   * @param {string} transcript - Transcript text
   * @returns {Object|null} - Updated conversation state
   */
  updateTranscript(conversationId, transcript) {
    const state = this.conversations.get(conversationId);
    if (state) {
      state.sessionTranscript = transcript;
      state.lastActivity = new Date();
      console.log(`[ConversationState] Updated transcript for conversation: ${conversationId}`);
      return state;
    }
    return null;
  }

  /**
   * Update session summary
   * @param {string} conversationId - Conversation ID
   * @param {string} summary - Session summary
   * @returns {Object|null} - Updated conversation state
   */
  updateSummary(conversationId, summary) {
    const state = this.conversations.get(conversationId);
    if (state) {
      state.sessionSummary = summary;
      state.lastActivity = new Date();
      console.log(`[ConversationState] Updated summary for conversation: ${conversationId}`);
      return state;
    }
    return null;
  }

  /**
   * End conversation
   * @param {string} conversationId - Conversation ID
   * @returns {Object|null} - Final conversation state
   */
  endConversation(conversationId) {
    const state = this.conversations.get(conversationId);
    if (state) {
      state.isActive = false;
      state.endTime = new Date();
      state.lastActivity = new Date();
      console.log(`[ConversationState] Ended conversation: ${conversationId}`);
      return state;
    }
    return null;
  }

  /**
   * Get all active conversations
   * @returns {Array} - Array of active conversation states
   */
  getActiveConversations() {
    return Array.from(this.conversations.values()).filter(c => c.isActive);
  }

  /**
   * Get conversation statistics
   * @returns {Object} - Conversation statistics
   */
  getStats() {
    const conversations = Array.from(this.conversations.values());
    const active = conversations.filter(c => c.isActive);
    const ended = conversations.filter(c => !c.isActive);

    return {
      total: conversations.length,
      active: active.length,
      ended: ended.length,
      oldestActive: active.length > 0 ? Math.min(...active.map(c => c.startTime.getTime())) : null,
      newestActive: active.length > 0 ? Math.max(...active.map(c => c.startTime.getTime())) : null
    };
  }

  /**
   * Start cleanup timer for inactive conversations
   */
  startCleanupTimer() {
    this.cleanupInterval = setInterval(() => {
      this.cleanupInactiveConversations();
    }, 5 * 60 * 1000); // Run every 5 minutes
  }

  /**
   * Clean up inactive conversations
   */
  cleanupInactiveConversations() {
    const now = Date.now();
    let cleanedCount = 0;

    for (const [conversationId, state] of this.conversations.entries()) {
      const inactiveTime = now - state.lastActivity.getTime();
      if (inactiveTime > this.maxInactiveTime) {
        this.conversations.delete(conversationId);
        cleanedCount++;
        console.log(`[ConversationState] Cleaned up inactive conversation: ${conversationId}`);
      }
    }

    if (cleanedCount > 0) {
      console.log(`[ConversationState] Cleaned up ${cleanedCount} inactive conversations`);
    }
  }

  /**
   * Stop cleanup timer
   */
  stopCleanupTimer() {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
  }

  /**
   * Destroy conversation state manager
   */
  destroy() {
    this.stopCleanupTimer();
    this.conversations.clear();
    console.log('[ConversationState] Conversation state manager destroyed');
  }
}

module.exports = ConversationStateManager;
