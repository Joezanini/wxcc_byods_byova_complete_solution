/**
 * Audio Streaming Service for BYoVA
 * Handles real-time audio streaming with WAV/CHUNK support
 */

class AudioStreamingService {
  constructor(config) {
    this.config = config;
    this.activeStreams = new Map();
    this.chunkSize = config.chunkSize || 1024;
    this.streamTimeout = config.streamTimeout || 30000; // 30 seconds
    this.maxConcurrentStreams = config.maxConcurrentStreams || 100;
  }

  /**
   * Start audio streaming session
   * @param {string} conversationId - Conversation ID
   * @param {Object} streamConfig - Stream configuration
   * @returns {Object} - Stream session information
   */
  startStreamingSession(conversationId, streamConfig) {
    try {
      if (this.activeStreams.size >= this.maxConcurrentStreams) {
        throw new Error('Maximum concurrent streams reached');
      }

      const streamSession = {
        id: conversationId,
        startTime: new Date(),
        lastActivity: new Date(),
        config: streamConfig,
        audioBuffer: Buffer.alloc(0),
        chunkCount: 0,
        totalBytes: 0,
        isActive: true,
        metadata: {
          encoding: streamConfig.encoding || 'MULAW',
          sampleRate: streamConfig.sampleRate || 8000,
          channels: streamConfig.channels || 1
        }
      };

      this.activeStreams.set(conversationId, streamSession);
      console.log(`[AudioStreaming] Started streaming session: ${conversationId}`);

      return streamSession;
    } catch (error) {
      console.error(`[AudioStreaming] Error starting streaming session:`, error);
      throw error;
    }
  }

  /**
   * Process audio chunk for streaming
   * @param {string} conversationId - Conversation ID
   * @param {Buffer} audioChunk - Audio chunk data
   * @param {string} responseType - Response type (FINAL, PARTIAL, CHUNK)
   * @returns {Object} - Processed chunk information
   */
  processAudioChunk(conversationId, audioChunk, responseType = 'CHUNK') {
    try {
      const streamSession = this.activeStreams.get(conversationId);
      if (!streamSession) {
        throw new Error(`No active streaming session found for conversation: ${conversationId}`);
      }

      if (!streamSession.isActive) {
        throw new Error(`Streaming session is not active for conversation: ${conversationId}`);
      }

      // Update stream session
      streamSession.audioBuffer = Buffer.concat([streamSession.audioBuffer, audioChunk]);
      streamSession.chunkCount++;
      streamSession.totalBytes += audioChunk.length;
      streamSession.lastActivity = new Date();

      // Create streaming response
      const chunkResponse = {
        conversationId: conversationId,
        chunkIndex: streamSession.chunkCount,
        audioData: audioChunk,
        responseType: responseType,
        metadata: {
          totalChunks: streamSession.chunkCount,
          totalBytes: streamSession.totalBytes,
          streamDuration: Date.now() - streamSession.startTime.getTime(),
          encoding: streamSession.metadata.encoding,
          sampleRate: streamSession.metadata.sampleRate
        },
        timestamp: new Date()
      };

      console.log(`[AudioStreaming] Processed chunk ${streamSession.chunkCount} for conversation: ${conversationId}`);
      return chunkResponse;
    } catch (error) {
      console.error(`[AudioStreaming] Error processing audio chunk:`, error);
      throw error;
    }
  }

  /**
   * Stream audio data in chunks
   * @param {string} conversationId - Conversation ID
   * @param {Buffer} audioData - Complete audio data
   * @param {string} responseType - Response type (FINAL, PARTIAL, CHUNK)
   * @returns {Array} - Array of chunk responses
   */
  streamAudioData(conversationId, audioData, responseType = 'CHUNK') {
    try {
      const streamSession = this.activeStreams.get(conversationId);
      if (!streamSession) {
        throw new Error(`No active streaming session found for conversation: ${conversationId}`);
      }

      const chunks = [];
      let offset = 0;
      let chunkIndex = 0;

      while (offset < audioData.length) {
        const end = Math.min(offset + this.chunkSize, audioData.length);
        const chunk = audioData.slice(offset, end);

        const chunkResponse = {
          conversationId: conversationId,
          chunkIndex: chunkIndex,
          audioData: chunk,
          responseType: responseType,
          metadata: {
            totalChunks: Math.ceil(audioData.length / this.chunkSize),
            totalBytes: audioData.length,
            chunkSize: chunk.length,
            isLastChunk: end === audioData.length,
            encoding: streamSession.metadata.encoding,
            sampleRate: streamSession.metadata.sampleRate
          },
          timestamp: new Date()
        };

        chunks.push(chunkResponse);
        offset = end;
        chunkIndex++;
      }

      console.log(`[AudioStreaming] Created ${chunks.length} chunks for conversation: ${conversationId}`);
      return chunks;
    } catch (error) {
      console.error(`[AudioStreaming] Error streaming audio data:`, error);
      throw error;
    }
  }

  /**
   * Generate WAV header for audio data
   * @param {number} sampleRate - Sample rate
   * @param {number} channels - Number of channels
   * @param {number} bitsPerSample - Bits per sample
   * @param {number} dataSize - Size of audio data
   * @returns {Buffer} - WAV header
   */
  generateWAVHeader(sampleRate, channels, bitsPerSample, dataSize) {
    try {
      const header = Buffer.alloc(44);
      let offset = 0;

      // RIFF header
      header.write('RIFF', offset); offset += 4;
      header.writeUInt32LE(36 + dataSize, offset); offset += 4;
      header.write('WAVE', offset); offset += 4;

      // fmt chunk
      header.write('fmt ', offset); offset += 4;
      header.writeUInt32LE(16, offset); offset += 4; // fmt chunk size
      header.writeUInt16LE(1, offset); offset += 2;  // audio format (PCM)
      header.writeUInt16LE(channels, offset); offset += 2;
      header.writeUInt32LE(sampleRate, offset); offset += 4;
      header.writeUInt32LE(sampleRate * channels * bitsPerSample / 8, offset); offset += 4; // byte rate
      header.writeUInt16LE(channels * bitsPerSample / 8, offset); offset += 2; // block align
      header.writeUInt16LE(bitsPerSample, offset); offset += 2;

      // data chunk
      header.write('data', offset); offset += 4;
      header.writeUInt32LE(dataSize, offset);

      return header;
    } catch (error) {
      console.error(`[AudioStreaming] Error generating WAV header:`, error);
      throw error;
    }
  }

  /**
   * Convert audio to WAV format
   * @param {string} conversationId - Conversation ID
   * @param {Buffer} audioData - Raw audio data
   * @param {string} encoding - Audio encoding
   * @returns {Buffer} - WAV formatted audio data
   */
  convertToWAV(conversationId, audioData, encoding) {
    try {
      const streamSession = this.activeStreams.get(conversationId);
      if (!streamSession) {
        throw new Error(`No active streaming session found for conversation: ${conversationId}`);
      }

      // Convert audio data based on encoding
      let convertedData = audioData;
      let bitsPerSample = 8;
      let channels = 1;

      if (encoding === 'LINEAR16_FORMAT') {
        bitsPerSample = 16;
        // Data is already in correct format
      } else if (encoding === 'MULAW_FORMAT' || encoding === 'ALAW_FORMAT') {
        bitsPerSample = 8;
        // Data is already in correct format
      }

      // Generate WAV header
      const header = this.generateWAVHeader(
        streamSession.metadata.sampleRate,
        channels,
        bitsPerSample,
        convertedData.length
      );

      // Combine header and data
      const wavData = Buffer.concat([header, convertedData]);

      console.log(`[AudioStreaming] Converted audio to WAV format for conversation: ${conversationId}`);
      return wavData;
    } catch (error) {
      console.error(`[AudioStreaming] Error converting to WAV:`, error);
      throw error;
    }
  }

  /**
   * Handle barge-in during audio streaming
   * @param {string} conversationId - Conversation ID
   * @param {Buffer} bargeInAudio - Barge-in audio data
   * @returns {Object} - Barge-in response
   */
  handleBargeIn(conversationId, bargeInAudio) {
    try {
      const streamSession = this.activeStreams.get(conversationId);
      if (!streamSession) {
        throw new Error(`No active streaming session found for conversation: ${conversationId}`);
      }

      // Stop current streaming
      streamSession.isActive = false;
      streamSession.bargeInTime = new Date();
      streamSession.bargeInAudio = bargeInAudio;

      const bargeInResponse = {
        conversationId: conversationId,
        eventType: 'BARGED_IN',
        audioData: bargeInAudio,
        metadata: {
          streamDuration: streamSession.bargeInTime - streamSession.startTime,
          chunksProcessed: streamSession.chunkCount,
          totalBytes: streamSession.totalBytes,
          bargeInTime: streamSession.bargeInTime
        },
        timestamp: new Date()
      };

      console.log(`[AudioStreaming] Barge-in detected for conversation: ${conversationId}`);
      return bargeInResponse;
    } catch (error) {
      console.error(`[AudioStreaming] Error handling barge-in:`, error);
      throw error;
    }
  }

  /**
   * End streaming session
   * @param {string} conversationId - Conversation ID
   * @returns {Object} - Session summary
   */
  endStreamingSession(conversationId) {
    try {
      const streamSession = this.activeStreams.get(conversationId);
      if (!streamSession) {
        throw new Error(`No active streaming session found for conversation: ${conversationId}`);
      }

      const sessionSummary = {
        conversationId: conversationId,
        startTime: streamSession.startTime,
        endTime: new Date(),
        duration: Date.now() - streamSession.startTime.getTime(),
        chunksProcessed: streamSession.chunkCount,
        totalBytes: streamSession.totalBytes,
        averageChunkSize: streamSession.chunkCount > 0 ? streamSession.totalBytes / streamSession.chunkCount : 0,
        wasBargedIn: !!streamSession.bargeInTime,
        bargeInTime: streamSession.bargeInTime,
        metadata: streamSession.metadata
      };

      // Remove from active streams
      this.activeStreams.delete(conversationId);

      console.log(`[AudioStreaming] Ended streaming session: ${conversationId}`);
      return sessionSummary;
    } catch (error) {
      console.error(`[AudioStreaming] Error ending streaming session:`, error);
      throw error;
    }
  }

  /**
   * Get streaming session information
   * @param {string} conversationId - Conversation ID
   * @returns {Object|null} - Stream session information
   */
  getStreamingSession(conversationId) {
    return this.activeStreams.get(conversationId) || null;
  }

  /**
   * Get all active streaming sessions
   * @returns {Array} - Array of active streaming sessions
   */
  getActiveStreamingSessions() {
    return Array.from(this.activeStreams.values()).filter(session => session.isActive);
  }

  /**
   * Clean up inactive streaming sessions
   */
  cleanupInactiveSessions() {
    const now = Date.now();
    let cleanedCount = 0;

    for (const [conversationId, session] of this.activeStreams.entries()) {
      const inactiveTime = now - session.lastActivity.getTime();
      if (inactiveTime > this.streamTimeout) {
        this.activeStreams.delete(conversationId);
        cleanedCount++;
        console.log(`[AudioStreaming] Cleaned up inactive streaming session: ${conversationId}`);
      }
    }

    if (cleanedCount > 0) {
      console.log(`[AudioStreaming] Cleaned up ${cleanedCount} inactive streaming sessions`);
    }
  }

  /**
   * Get streaming service statistics
   * @returns {Object} - Streaming statistics
   */
  getStats() {
    const activeSessions = this.getActiveStreamingSessions();
    const totalBytes = activeSessions.reduce((sum, session) => sum + session.totalBytes, 0);
    const totalChunks = activeSessions.reduce((sum, session) => sum + session.chunkCount, 0);

    return {
      activeStreams: activeSessions.length,
      totalStreams: this.activeStreams.size,
      totalBytes: totalBytes,
      totalChunks: totalChunks,
      averageChunkSize: totalChunks > 0 ? totalBytes / totalChunks : 0,
      maxConcurrentStreams: this.maxConcurrentStreams,
      streamTimeout: this.streamTimeout,
      chunkSize: this.chunkSize
    };
  }

  /**
   * Destroy streaming service and cleanup resources
   */
  destroy() {
    this.activeStreams.clear();
    console.log('[AudioStreaming] Audio streaming service destroyed');
  }
}

module.exports = AudioStreamingService;
