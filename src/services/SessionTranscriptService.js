/**
 * Session Transcript Service for BYoVA
 * Handles session transcript generation, summarization, and management
 */

class SessionTranscriptService {
  constructor(config) {
    this.config = config;
    this.sessionTranscripts = new Map();
    this.maxTranscriptLength = config.maxTranscriptLength || 10000; // 10k characters
    this.summaryLength = config.summaryLength || 500; // 500 characters
    this.autoSummarize = config.autoSummarize || true;
  }

  /**
   * Initialize session transcript
   * @param {string} conversationId - Conversation ID
   * @param {Object} sessionInfo - Session information
   * @returns {Object} - Transcript session
   */
  initializeSessionTranscript(conversationId, sessionInfo) {
    try {
      const transcriptSession = {
        conversationId: conversationId,
        orgId: sessionInfo.orgId,
        virtualAgentId: sessionInfo.virtualAgentId,
        startTime: new Date(),
        lastUpdate: new Date(),
        transcript: '',
        summary: '',
        interactions: [],
        metadata: {
          language: sessionInfo.language || 'en-US',
          totalInteractions: 0,
          totalDuration: 0,
          wordCount: 0,
          characterCount: 0
        },
        isActive: true
      };

      this.sessionTranscripts.set(conversationId, transcriptSession);
      console.log(`[SessionTranscript] Initialized transcript for conversation: ${conversationId}`);

      return transcriptSession;
    } catch (error) {
      console.error(`[SessionTranscript] Error initializing session transcript:`, error);
      throw error;
    }
  }

  /**
   * Add interaction to transcript
   * @param {string} conversationId - Conversation ID
   * @param {Object} interaction - Interaction data
   * @returns {Object} - Updated transcript session
   */
  addInteraction(conversationId, interaction) {
    try {
      const transcriptSession = this.sessionTranscripts.get(conversationId);
      if (!transcriptSession) {
        throw new Error(`No transcript session found for conversation: ${conversationId}`);
      }

      const interactionEntry = {
        id: this.generateInteractionId(),
        timestamp: new Date(),
        type: interaction.type, // 'user_input', 'agent_response', 'system_event'
        content: interaction.content,
        inputType: interaction.inputType, // 'audio', 'dtmf', 'event'
        metadata: {
          duration: interaction.duration || 0,
          confidence: interaction.confidence || 1.0,
          language: interaction.language || transcriptSession.metadata.language,
          ...interaction.metadata
        }
      };

      // Add to interactions array
      transcriptSession.interactions.push(interactionEntry);
      transcriptSession.metadata.totalInteractions++;

      // Update transcript text
      this.updateTranscriptText(transcriptSession, interactionEntry);

      // Update metadata
      transcriptSession.metadata.wordCount = this.countWords(transcriptSession.transcript);
      transcriptSession.metadata.characterCount = transcriptSession.transcript.length;
      transcriptSession.lastUpdate = new Date();

      console.log(`[SessionTranscript] Added interaction to transcript for conversation: ${conversationId}`);
      return transcriptSession;
    } catch (error) {
      console.error(`[SessionTranscript] Error adding interaction:`, error);
      throw error;
    }
  }

  /**
   * Update transcript text with new interaction
   * @param {Object} transcriptSession - Transcript session
   * @param {Object} interaction - Interaction entry
   */
  updateTranscriptText(transcriptSession, interaction) {
    try {
      const timestamp = interaction.timestamp.toLocaleTimeString();
      let transcriptEntry = '';

      switch (interaction.type) {
        case 'user_input':
          transcriptEntry = `[${timestamp}] User: ${interaction.content}`;
          break;
        case 'agent_response':
          transcriptEntry = `[${timestamp}] Agent: ${interaction.content}`;
          break;
        case 'system_event':
          transcriptEntry = `[${timestamp}] System: ${interaction.content}`;
          break;
        default:
          transcriptEntry = `[${timestamp}] ${interaction.type}: ${interaction.content}`;
      }

      // Add new entry to transcript
      if (transcriptSession.transcript) {
        transcriptSession.transcript += '\n' + transcriptEntry;
      } else {
        transcriptSession.transcript = transcriptEntry;
      }

      // Truncate if too long
      if (transcriptSession.transcript.length > this.maxTranscriptLength) {
        const lines = transcriptSession.transcript.split('\n');
        const keepLines = Math.floor(lines.length * 0.8); // Keep 80% of lines
        transcriptSession.transcript = lines.slice(-keepLines).join('\n');
      }
    } catch (error) {
      console.error(`[SessionTranscript] Error updating transcript text:`, error);
    }
  }

  /**
   * Generate session summary
   * @param {string} conversationId - Conversation ID
   * @returns {Object} - Session summary
   */
  generateSessionSummary(conversationId) {
    try {
      const transcriptSession = this.sessionTranscripts.get(conversationId);
      if (!transcriptSession) {
        throw new Error(`No transcript session found for conversation: ${conversationId}`);
      }

      const summary = this.createSummary(transcriptSession);
      transcriptSession.summary = summary;
      transcriptSession.lastUpdate = new Date();

      console.log(`[SessionTranscript] Generated summary for conversation: ${conversationId}`);
      return {
        conversationId: conversationId,
        summary: summary,
        metadata: {
          totalInteractions: transcriptSession.metadata.totalInteractions,
          totalDuration: Date.now() - transcriptSession.startTime.getTime(),
          wordCount: transcriptSession.metadata.wordCount,
          characterCount: transcriptSession.metadata.characterCount,
          generatedAt: new Date()
        }
      };
    } catch (error) {
      console.error(`[SessionTranscript] Error generating session summary:`, error);
      throw error;
    }
  }

  /**
   * Create summary from transcript session
   * @param {Object} transcriptSession - Transcript session
   * @returns {string} - Generated summary
   */
  createSummary(transcriptSession) {
    try {
      const interactions = transcriptSession.interactions;
      if (interactions.length === 0) {
        return 'No interactions recorded in this session.';
      }

      // Extract key information
      const userInputs = interactions.filter(i => i.type === 'user_input');
      const agentResponses = interactions.filter(i => i.type === 'agent_response');
      const systemEvents = interactions.filter(i => i.type === 'system_event');

      // Create summary
      let summary = `Session Summary:\n`;
      summary += `- Duration: ${this.formatDuration(Date.now() - transcriptSession.startTime.getTime())}\n`;
      summary += `- Total Interactions: ${interactions.length}\n`;
      summary += `- User Inputs: ${userInputs.length}\n`;
      summary += `- Agent Responses: ${agentResponses.length}\n`;
      summary += `- System Events: ${systemEvents.length}\n\n`;

      // Add key topics (simplified)
      if (userInputs.length > 0) {
        summary += `Key User Topics:\n`;
        const topics = this.extractTopics(userInputs);
        topics.slice(0, 3).forEach(topic => {
          summary += `- ${topic}\n`;
        });
        summary += '\n';
      }

      // Add resolution status
      const lastInteraction = interactions[interactions.length - 1];
      if (lastInteraction.type === 'system_event' && lastInteraction.content.includes('session_end')) {
        summary += `Session Status: Completed\n`;
      } else {
        summary += `Session Status: In Progress\n`;
      }

      // Truncate if too long
      if (summary.length > this.summaryLength) {
        summary = summary.substring(0, this.summaryLength - 3) + '...';
      }

      return summary;
    } catch (error) {
      console.error(`[SessionTranscript] Error creating summary:`, error);
      return 'Error generating session summary.';
    }
  }

  /**
   * Extract topics from user inputs
   * @param {Array} userInputs - Array of user input interactions
   * @returns {Array} - Array of topics
   */
  extractTopics(userInputs) {
    try {
      const topics = [];
      const content = userInputs.map(input => input.content).join(' ').toLowerCase();

      // Simple keyword extraction (in a real implementation, this would be more sophisticated)
      const keywords = ['help', 'support', 'problem', 'issue', 'question', 'information', 'service', 'product'];

      keywords.forEach(keyword => {
        if (content.includes(keyword)) {
          topics.push(keyword.charAt(0).toUpperCase() + keyword.slice(1));
        }
      });

      return [...new Set(topics)]; // Remove duplicates
    } catch (error) {
      console.error(`[SessionTranscript] Error extracting topics:`, error);
      return [];
    }
  }

  /**
   * Get session transcript
   * @param {string} conversationId - Conversation ID
   * @returns {Object|null} - Transcript session
   */
  getSessionTranscript(conversationId) {
    return this.sessionTranscripts.get(conversationId) || null;
  }

  /**
   * Get transcript text
   * @param {string} conversationId - Conversation ID
   * @returns {string} - Transcript text
   */
  getTranscriptText(conversationId) {
    const transcriptSession = this.getSessionTranscript(conversationId);
    return transcriptSession ? transcriptSession.transcript : '';
  }

  /**
   * Get session summary
   * @param {string} conversationId - Conversation ID
   * @returns {string} - Session summary
   */
  getSessionSummary(conversationId) {
    const transcriptSession = this.getSessionTranscript(conversationId);
    return transcriptSession ? transcriptSession.summary : '';
  }

  /**
   * End session transcript
   * @param {string} conversationId - Conversation ID
   * @returns {Object|null} - Final transcript summary
   */
  endSessionTranscript(conversationId) {
    try {
      const transcriptSession = this.sessionTranscripts.get(conversationId);
      if (!transcriptSession) {
        return null;
      }

      // Generate final summary if auto-summarize is enabled
      if (this.autoSummarize && !transcriptSession.summary) {
        this.generateSessionSummary(conversationId);
      }

      const finalSummary = {
        conversationId: conversationId,
        transcript: transcriptSession.transcript,
        summary: transcriptSession.summary,
        metadata: {
          ...transcriptSession.metadata,
          totalDuration: Date.now() - transcriptSession.startTime.getTime(),
          endTime: new Date(),
          isActive: false
        }
      };

      // Mark as inactive
      transcriptSession.isActive = false;
      transcriptSession.lastUpdate = new Date();

      console.log(`[SessionTranscript] Ended transcript session for conversation: ${conversationId}`);
      return finalSummary;
    } catch (error) {
      console.error(`[SessionTranscript] Error ending session transcript:`, error);
      return null;
    }
  }

  /**
   * Count words in text
   * @param {string} text - Text to count words in
   * @returns {number} - Word count
   */
  countWords(text) {
    if (!text) return 0;
    return text.trim().split(/\s+/).filter(word => word.length > 0).length;
  }

  /**
   * Format duration in human readable format
   * @param {number} durationMs - Duration in milliseconds
   * @returns {string} - Formatted duration
   */
  formatDuration(durationMs) {
    const seconds = Math.floor(durationMs / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);

    if (hours > 0) {
      return `${hours}h ${minutes % 60}m ${seconds % 60}s`;
    } else if (minutes > 0) {
      return `${minutes}m ${seconds % 60}s`;
    } else {
      return `${seconds}s`;
    }
  }

  /**
   * Generate unique interaction ID
   * @returns {string} - Unique interaction ID
   */
  generateInteractionId() {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 15);
    return `interaction_${timestamp}_${random}`;
  }

  /**
   * Get all active transcript sessions
   * @returns {Array} - Array of active transcript sessions
   */
  getActiveTranscriptSessions() {
    return Array.from(this.sessionTranscripts.values()).filter(session => session.isActive);
  }

  /**
   * Clean up inactive transcript sessions
   */
  cleanupInactiveSessions() {
    const now = Date.now();
    const maxInactiveTime = 60 * 60 * 1000; // 1 hour
    let cleanedCount = 0;

    for (const [conversationId, session] of this.sessionTranscripts.entries()) {
      const inactiveTime = now - session.lastUpdate.getTime();
      if (inactiveTime > maxInactiveTime && !session.isActive) {
        this.sessionTranscripts.delete(conversationId);
        cleanedCount++;
        console.log(`[SessionTranscript] Cleaned up inactive transcript session: ${conversationId}`);
      }
    }

    if (cleanedCount > 0) {
      console.log(`[SessionTranscript] Cleaned up ${cleanedCount} inactive transcript sessions`);
    }
  }

  /**
   * Get transcript service statistics
   * @returns {Object} - Service statistics
   */
  getStats() {
    const activeSessions = this.getActiveTranscriptSessions();
    const totalInteractions = Array.from(this.sessionTranscripts.values())
      .reduce((sum, session) => sum + session.metadata.totalInteractions, 0);
    const totalWords = Array.from(this.sessionTranscripts.values())
      .reduce((sum, session) => sum + session.metadata.wordCount, 0);

    return {
      activeSessions: activeSessions.length,
      totalSessions: this.sessionTranscripts.size,
      totalInteractions: totalInteractions,
      totalWords: totalWords,
      averageInteractionsPerSession: this.sessionTranscripts.size > 0 ?
        Math.round(totalInteractions / this.sessionTranscripts.size) : 0,
      maxTranscriptLength: this.maxTranscriptLength,
      summaryLength: this.summaryLength,
      autoSummarize: this.autoSummarize
    };
  }

  /**
   * Destroy transcript service and cleanup resources
   */
  destroy() {
    this.sessionTranscripts.clear();
    console.log('[SessionTranscript] Session transcript service destroyed');
  }
}

module.exports = SessionTranscriptService;
