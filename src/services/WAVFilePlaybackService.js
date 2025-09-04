/**
 * WAV File Playback Service for BYoVA
 * Handles playback of local WAV files instead of processing incoming audio streams
 */

const fs = require('fs');
const path = require('path');
const { promisify } = require('util');

class WAVFilePlaybackService {
  constructor() {
    this.audioDirectory = path.join(process.cwd(), 'audio');
    this.availableFiles = new Map();
    this.playbackQueue = new Map(); // conversationId -> queue of files
    this.isPlaying = new Map(); // conversationId -> boolean
    this.playbackCallbacks = new Map(); // conversationId -> callback functions

    this.initializeAudioFiles();
  }

  /**
   * Initialize available audio files
   */
  initializeAudioFiles() {
    try {
      if (!fs.existsSync(this.audioDirectory)) {
        console.log('[WAVFilePlayback] Audio directory not found, creating...');
        fs.mkdirSync(this.audioDirectory, { recursive: true });
        return;
      }

      const files = fs.readdirSync(this.audioDirectory);
      const wavFiles = files.filter(file => file.toLowerCase().endsWith('.wav'));

      wavFiles.forEach(file => {
        const filePath = path.join(this.audioDirectory, file);
        const stats = fs.statSync(filePath);

        this.availableFiles.set(file, {
          name: file,
          path: filePath,
          size: stats.size,
          modified: stats.mtime
        });
      });

      console.log(`[WAVFilePlayback] Initialized with ${this.availableFiles.size} WAV files:`,
        Array.from(this.availableFiles.keys()));
    } catch (error) {
      console.error('[WAVFilePlayback] Error initializing audio files:', error);
    }
  }

  /**
   * Get list of available audio files
   * @returns {Array} List of available WAV files
   */
  getAvailableFiles() {
    return Array.from(this.availableFiles.values());
  }

  /**
   * Get audio file by name
   * @param {string} fileName - Name of the audio file
   * @returns {Object|null} Audio file info or null if not found
   */
  getAudioFile(fileName) {
    return this.availableFiles.get(fileName) || null;
  }

  /**
   * Read WAV file and return audio data
   * @param {string} fileName - Name of the audio file
   * @returns {Promise<Buffer>} Audio data as buffer
   */
  async readAudioFile(fileName) {
    try {
      const audioFile = this.getAudioFile(fileName);
      if (!audioFile) {
        throw new Error(`Audio file not found: ${fileName}`);
      }

      const audioData = await promisify(fs.readFile)(audioFile.path);
      console.log(`[WAVFilePlayback] Read audio file: ${fileName} (${audioData.length} bytes)`);

      return audioData;
    } catch (error) {
      console.error(`[WAVFilePlayback] Error reading audio file ${fileName}:`, error);
      throw error;
    }
  }

  /**
   * Queue audio file for playback
   * @param {string} conversationId - Conversation ID
   * @param {string} fileName - Name of the audio file to play
   * @param {Object} options - Playback options
   */
  queueAudioFile(conversationId, fileName, options = {}) {
    try {
      if (!this.playbackQueue.has(conversationId)) {
        this.playbackQueue.set(conversationId, []);
      }

      const audioFile = this.getAudioFile(fileName);
      if (!audioFile) {
        console.warn(`[WAVFilePlayback] Audio file not found: ${fileName}`);
        return false;
      }

      const playbackItem = {
        fileName,
        audioFile,
        options: {
          volume: options.volume || 1.0,
          speed: options.speed || 1.0,
          loop: options.loop || false,
          ...options
        },
        timestamp: Date.now()
      };

      this.playbackQueue.get(conversationId).push(playbackItem);
      console.log(`[WAVFilePlayback] Queued audio file: ${fileName} for conversation: ${conversationId}`);

      // Start playback if not already playing
      if (!this.isPlaying.get(conversationId)) {
        this.processPlaybackQueue(conversationId);
      }

      return true;
    } catch (error) {
      console.error(`[WAVFilePlayback] Error queuing audio file:`, error);
      return false;
    }
  }

  /**
   * Process playback queue for a conversation
   * @param {string} conversationId - Conversation ID
   */
  async processPlaybackQueue(conversationId) {
    try {
      const queue = this.playbackQueue.get(conversationId);
      if (!queue || queue.length === 0) {
        this.isPlaying.set(conversationId, false);
        return;
      }

      this.isPlaying.set(conversationId, true);
      const playbackItem = queue.shift();

      console.log(`[WAVFilePlayback] Playing: ${playbackItem.fileName} for conversation: ${conversationId}`);

      // Simulate audio playback by reading the file and calling callbacks
      const audioData = await this.readAudioFile(playbackItem.fileName);

      // Simulate streaming the audio data in chunks
      const chunkSize = 1024; // 1KB chunks
      const totalChunks = Math.ceil(audioData.length / chunkSize);

      for (let i = 0; i < totalChunks; i++) {
        const start = i * chunkSize;
        const end = Math.min(start + chunkSize, audioData.length);
        const chunk = audioData.slice(start, end);

        // Call audio data callback if registered
        const callbacks = this.playbackCallbacks.get(conversationId);
        if (callbacks && callbacks.onAudioData) {
          callbacks.onAudioData(chunk, {
            chunkIndex: i,
            totalChunks,
            fileName: playbackItem.fileName,
            progress: (i + 1) / totalChunks
          });
        }

        // Simulate real-time playback delay
        await this.delay(50); // 50ms delay between chunks
      }

      // Call completion callback
      const callbacks = this.playbackCallbacks.get(conversationId);
      if (callbacks && callbacks.onPlaybackComplete) {
        callbacks.onPlaybackComplete(playbackItem.fileName, {
          totalChunks,
          duration: totalChunks * 50 // Estimated duration in ms
        });
      }

      // Process next item in queue
      setTimeout(() => {
        this.processPlaybackQueue(conversationId);
      }, 100);

    } catch (error) {
      console.error(`[WAVFilePlayback] Error processing playback queue:`, error);
      this.isPlaying.set(conversationId, false);
    }
  }

  /**
   * Register callbacks for audio playback events
   * @param {string} conversationId - Conversation ID
   * @param {Object} callbacks - Callback functions
   */
  registerCallbacks(conversationId, callbacks) {
    this.playbackCallbacks.set(conversationId, callbacks);
    console.log(`[WAVFilePlayback] Registered callbacks for conversation: ${conversationId}`);
  }

  /**
   * Clear playback queue for a conversation
   * @param {string} conversationId - Conversation ID
   */
  clearQueue(conversationId) {
    if (this.playbackQueue.has(conversationId)) {
      this.playbackQueue.get(conversationId).length = 0;
    }
    this.isPlaying.set(conversationId, false);
    console.log(`[WAVFilePlayback] Cleared queue for conversation: ${conversationId}`);
  }

  /**
   * Stop playback for a conversation
   * @param {string} conversationId - Conversation ID
   */
  stopPlayback(conversationId) {
    this.clearQueue(conversationId);
    console.log(`[WAVFilePlayback] Stopped playback for conversation: ${conversationId}`);
  }

  /**
   * Get playback status for a conversation
   * @param {string} conversationId - Conversation ID
   * @returns {Object} Playback status
   */
  getPlaybackStatus(conversationId) {
    const queue = this.playbackQueue.get(conversationId) || [];
    const isPlaying = this.isPlaying.get(conversationId) || false;

    return {
      conversationId,
      isPlaying,
      queueLength: queue.length,
      currentFile: queue.length > 0 ? queue[0].fileName : null,
      availableFiles: this.availableFiles.size
    };
  }

  /**
   * Get all playback statuses
   * @returns {Object} All playback statuses
   */
  getAllPlaybackStatuses() {
    const statuses = {};

    for (const conversationId of this.playbackQueue.keys()) {
      statuses[conversationId] = this.getPlaybackStatus(conversationId);
    }

    return {
      totalConversations: this.playbackQueue.size,
      totalAvailableFiles: this.availableFiles.size,
      conversations: statuses
    };
  }

  /**
   * Play a specific audio file immediately (clears queue)
   * @param {string} conversationId - Conversation ID
   * @param {string} fileName - Name of the audio file
   * @param {Object} options - Playback options
   */
  async playImmediately(conversationId, fileName, options = {}) {
    this.clearQueue(conversationId);
    return this.queueAudioFile(conversationId, fileName, options);
  }

  /**
   * Get audio file metadata
   * @param {string} fileName - Name of the audio file
   * @returns {Object|null} Audio file metadata
   */
  getAudioFileMetadata(fileName) {
    const audioFile = this.getAudioFile(fileName);
    if (!audioFile) {
      return null;
    }

    return {
      name: audioFile.name,
      size: audioFile.size,
      modified: audioFile.modified,
      path: audioFile.path
    };
  }

  /**
   * Refresh available audio files
   */
  refreshAudioFiles() {
    this.availableFiles.clear();
    this.initializeAudioFiles();
    console.log('[WAVFilePlayback] Refreshed available audio files');
  }

  /**
   * Utility method to delay execution
   * @param {number} ms - Milliseconds to delay
   */
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Cleanup resources for a conversation
   * @param {string} conversationId - Conversation ID
   */
  cleanup(conversationId) {
    this.clearQueue(conversationId);
    this.playbackCallbacks.delete(conversationId);
    console.log(`[WAVFilePlayback] Cleaned up resources for conversation: ${conversationId}`);
  }

  /**
   * Get service statistics
   * @returns {Object} Service statistics
   */
  getStats() {
    return {
      availableFiles: this.availableFiles.size,
      activeConversations: this.playbackQueue.size,
      totalCallbacks: this.playbackCallbacks.size,
      audioDirectory: this.audioDirectory,
      files: Array.from(this.availableFiles.keys())
    };
  }
}

module.exports = WAVFilePlaybackService;
