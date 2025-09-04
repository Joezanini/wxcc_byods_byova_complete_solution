/**
 * Barge-in Management Service for BYoVA
 * Handles barge-in detection, prompt interruption, and response management
 */

class BargeInService {
  constructor(config) {
    this.config = config;
    this.activePrompts = new Map();
    this.bargeInThreshold = config.bargeInThreshold || 0.3; // Energy threshold for barge-in
    this.bargeInTimeout = config.bargeInTimeout || 5000; // 5 seconds timeout
    this.minBargeInDuration = config.minBargeInDuration || 200; // 200ms minimum
    this.maxBargeInDuration = config.maxBargeInDuration || 10000; // 10 seconds maximum
  }

  /**
   * Start prompt playback with barge-in support
   * @param {string} conversationId - Conversation ID
   * @param {Object} prompt - Prompt object
   * @returns {Object} - Prompt playback session
   */
  startPromptPlayback(conversationId, prompt) {
    try {
      const promptSession = {
        id: prompt.id || this.generatePromptId(),
        conversationId: conversationId,
        prompt: prompt,
        startTime: new Date(),
        isActive: true,
        isBargeInEnabled: prompt.is_barge_in_enabled || false,
        bargeInDetected: false,
        bargeInTime: null,
        bargeInAudio: null,
        playbackProgress: 0,
        totalDuration: this.estimatePromptDuration(prompt),
        metadata: {
          text: prompt.text || '',
          audioUri: prompt.audio_uri || '',
          hasAudioContent: !!prompt.audio_content
        }
      };

      this.activePrompts.set(conversationId, promptSession);
      console.log(`[BargeIn] Started prompt playback for conversation: ${conversationId}, barge-in enabled: ${promptSession.isBargeInEnabled}`);

      return promptSession;
    } catch (error) {
      console.error(`[BargeIn] Error starting prompt playback:`, error);
      throw error;
    }
  }

  /**
   * Check for barge-in during prompt playback
   * @param {string} conversationId - Conversation ID
   * @param {Buffer} audioData - Incoming audio data
   * @param {string} encoding - Audio encoding
   * @returns {Object|null} - Barge-in detection result or null
   */
  checkBargeIn(conversationId, audioData, encoding) {
    try {
      const promptSession = this.activePrompts.get(conversationId);
      if (!promptSession || !promptSession.isActive) {
        return null;
      }

      if (!promptSession.isBargeInEnabled) {
        return null;
      }

      // Calculate audio energy
      const energy = this.calculateAudioEnergy(audioData, encoding);
      const hasBargeIn = energy > this.bargeInThreshold;

      if (hasBargeIn) {
        return this.handleBargeInDetection(conversationId, audioData, energy);
      }

      return null;
    } catch (error) {
      console.error(`[BargeIn] Error checking barge-in:`, error);
      return null;
    }
  }

  /**
   * Handle barge-in detection
   * @param {string} conversationId - Conversation ID
   * @param {Buffer} audioData - Barge-in audio data
   * @param {number} energy - Audio energy level
   * @returns {Object} - Barge-in response
   */
  handleBargeInDetection(conversationId, audioData, energy) {
    try {
      const promptSession = this.activePrompts.get(conversationId);
      if (!promptSession) {
        return null;
      }

      // Mark barge-in detected
      promptSession.bargeInDetected = true;
      promptSession.bargeInTime = new Date();
      promptSession.bargeInAudio = audioData;
      promptSession.isActive = false;

      const bargeInResponse = {
        conversationId: conversationId,
        promptId: promptSession.id,
        eventType: 'BARGED_IN',
        bargeInTime: promptSession.bargeInTime,
        energy: energy,
        audioData: audioData,
        metadata: {
          promptText: promptSession.prompt.text,
          playbackDuration: promptSession.bargeInTime - promptSession.startTime,
          playbackProgress: this.calculatePlaybackProgress(promptSession),
          wasBargeInEnabled: promptSession.isBargeInEnabled
        },
        timestamp: new Date()
      };

      console.log(`[BargeIn] Barge-in detected for conversation: ${conversationId}, energy: ${energy.toFixed(3)}`);
      return bargeInResponse;
    } catch (error) {
      console.error(`[BargeIn] Error handling barge-in detection:`, error);
      return null;
    }
  }

  /**
   * Complete prompt playback
   * @param {string} conversationId - Conversation ID
   * @returns {Object|null} - Playback completion summary
   */
  completePromptPlayback(conversationId) {
    try {
      const promptSession = this.activePrompts.get(conversationId);
      if (!promptSession) {
        return null;
      }

      const completionSummary = {
        conversationId: conversationId,
        promptId: promptSession.id,
        eventType: 'PROMPT_COMPLETED',
        completionTime: new Date(),
        wasBargedIn: promptSession.bargeInDetected,
        playbackDuration: Date.now() - promptSession.startTime.getTime(),
        playbackProgress: 100,
        metadata: {
          promptText: promptSession.prompt.text,
          bargeInTime: promptSession.bargeInTime,
          totalDuration: promptSession.totalDuration
        }
      };

      // Remove from active prompts
      this.activePrompts.delete(conversationId);

      console.log(`[BargeIn] Completed prompt playback for conversation: ${conversationId}, was barged in: ${promptSession.bargeInDetected}`);
      return completionSummary;
    } catch (error) {
      console.error(`[BargeIn] Error completing prompt playback:`, error);
      return null;
    }
  }

  /**
   * Cancel prompt playback
   * @param {string} conversationId - Conversation ID
   * @param {string} reason - Cancellation reason
   * @returns {Object|null} - Cancellation summary
   */
  cancelPromptPlayback(conversationId, reason = 'CANCELLED') {
    try {
      const promptSession = this.activePrompts.get(conversationId);
      if (!promptSession) {
        return null;
      }

      const cancellationSummary = {
        conversationId: conversationId,
        promptId: promptSession.id,
        eventType: 'PROMPT_CANCELLED',
        cancellationTime: new Date(),
        reason: reason,
        playbackDuration: Date.now() - promptSession.startTime.getTime(),
        playbackProgress: this.calculatePlaybackProgress(promptSession),
        metadata: {
          promptText: promptSession.prompt.text,
          wasBargedIn: promptSession.bargeInDetected,
          bargeInTime: promptSession.bargeInTime
        }
      };

      // Remove from active prompts
      this.activePrompts.delete(conversationId);

      console.log(`[BargeIn] Cancelled prompt playback for conversation: ${conversationId}, reason: ${reason}`);
      return cancellationSummary;
    } catch (error) {
      console.error(`[BargeIn] Error cancelling prompt playback:`, error);
      return null;
    }
  }

  /**
   * Calculate audio energy for barge-in detection
   * @param {Buffer} audioData - Audio data
   * @param {string} encoding - Audio encoding
   * @returns {number} - Audio energy level
   */
  calculateAudioEnergy(audioData, encoding) {
    try {
      let sum = 0;
      let samples = 0;

      if (encoding === 'LINEAR16_FORMAT') {
        // 16-bit signed PCM
        for (let i = 0; i < audioData.length; i += 2) {
          const sample = audioData.readInt16LE(i);
          sum += sample * sample;
          samples++;
        }
      } else {
        // MULAW/ALAW - 8-bit
        for (let i = 0; i < audioData.length; i++) {
          const sample = audioData[i];
          sum += sample * sample;
          samples++;
        }
      }

      return samples > 0 ? Math.sqrt(sum / samples) : 0;
    } catch (error) {
      console.error(`[BargeIn] Error calculating audio energy:`, error);
      return 0;
    }
  }

  /**
   * Estimate prompt duration
   * @param {Object} prompt - Prompt object
   * @returns {number} - Estimated duration in milliseconds
   */
  estimatePromptDuration(prompt) {
    try {
      if (prompt.audio_content && prompt.audio_content.length > 0) {
        // Estimate based on audio content size
        // Assuming 8kHz, 8-bit audio (1 byte per sample)
        const samples = prompt.audio_content.length;
        return (samples / 8000) * 1000; // Convert to milliseconds
      } else if (prompt.text) {
        // Estimate based on text length (rough approximation: 150 words per minute)
        const words = prompt.text.split(' ').length;
        return (words / 150) * 60 * 1000; // Convert to milliseconds
      }

      return 5000; // Default 5 seconds
    } catch (error) {
      console.error(`[BargeIn] Error estimating prompt duration:`, error);
      return 5000;
    }
  }

  /**
   * Calculate playback progress percentage
   * @param {Object} promptSession - Prompt session
   * @returns {number} - Progress percentage (0-100)
   */
  calculatePlaybackProgress(promptSession) {
    try {
      const elapsed = Date.now() - promptSession.startTime.getTime();
      const progress = Math.min((elapsed / promptSession.totalDuration) * 100, 100);
      return Math.round(progress);
    } catch (error) {
      console.error(`[BargeIn] Error calculating playback progress:`, error);
      return 0;
    }
  }

  /**
   * Generate unique prompt ID
   * @returns {string} - Unique prompt ID
   */
  generatePromptId() {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 15);
    return `prompt_${timestamp}_${random}`;
  }

  /**
   * Get active prompt for conversation
   * @param {string} conversationId - Conversation ID
   * @returns {Object|null} - Active prompt session
   */
  getActivePrompt(conversationId) {
    return this.activePrompts.get(conversationId) || null;
  }

  /**
   * Get all active prompts
   * @returns {Array} - Array of active prompt sessions
   */
  getActivePrompts() {
    return Array.from(this.activePrompts.values());
  }

  /**
   * Clean up inactive prompts
   */
  cleanupInactivePrompts() {
    const now = Date.now();
    let cleanedCount = 0;

    for (const [conversationId, session] of this.activePrompts.entries()) {
      const inactiveTime = now - session.startTime.getTime();
      if (inactiveTime > this.bargeInTimeout) {
        this.activePrompts.delete(conversationId);
        cleanedCount++;
        console.log(`[BargeIn] Cleaned up inactive prompt session: ${conversationId}`);
      }
    }

    if (cleanedCount > 0) {
      console.log(`[BargeIn] Cleaned up ${cleanedCount} inactive prompt sessions`);
    }
  }

  /**
   * Get barge-in service statistics
   * @returns {Object} - Service statistics
   */
  getStats() {
    const activePrompts = this.getActivePrompts();
    const bargeInCount = activePrompts.filter(p => p.bargeInDetected).length;

    return {
      activePrompts: activePrompts.length,
      bargeInDetected: bargeInCount,
      bargeInRate: activePrompts.length > 0 ? (bargeInCount / activePrompts.length * 100).toFixed(2) + '%' : '0%',
      bargeInThreshold: this.bargeInThreshold,
      bargeInTimeout: this.bargeInTimeout,
      minBargeInDuration: this.minBargeInDuration,
      maxBargeInDuration: this.maxBargeInDuration
    };
  }

  /**
   * Destroy barge-in service and cleanup resources
   */
  destroy() {
    this.activePrompts.clear();
    console.log('[BargeIn] Barge-in service destroyed');
  }
}

module.exports = BargeInService;
