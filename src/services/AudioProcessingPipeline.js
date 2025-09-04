/**
 * Audio Processing Pipeline for BYoVA
 * Handles audio input/output processing, format conversion, and streaming
 */

class AudioProcessingPipeline {
  constructor(config) {
    this.encoding = config.encoding || 'MULAW';
    this.sampleRate = config.sampleRate || 8000;
    this.bufferSize = config.bufferSize || 8192;
    this.saveAudio = config.saveAudio || false;
    this.audioPath = config.audioPath || './audio/va';

    // Audio format mappings
    this.encodingMap = {
      'LINEAR16_FORMAT': 'LINEAR16',
      'MULAW_FORMAT': 'MULAW',
      'ALAW_FORMAT': 'ALAW',
      'UNSPECIFIED_FORMAT': 'MULAW'
    };
  }

  /**
   * Process incoming audio data
   * @param {Buffer} audioData - Raw audio data
   * @param {string} encoding - Audio encoding format
   * @param {number} sampleRate - Sample rate in Hz
   * @returns {Object} - Processed audio information
   */
  processAudio(audioData, encoding, sampleRate) {
    try {
      const normalizedEncoding = this.encodingMap[encoding] || 'MULAW';
      const normalizedSampleRate = sampleRate || this.sampleRate;

      // Validate audio data
      if (!audioData || audioData.length === 0) {
        throw new Error('Empty audio data received');
      }

      // Basic audio validation
      const audioInfo = {
        data: audioData,
        encoding: normalizedEncoding,
        sampleRate: normalizedSampleRate,
        duration: this.calculateDuration(audioData, normalizedSampleRate, normalizedEncoding),
        size: audioData.length,
        isValid: true,
        timestamp: new Date()
      };

      // Save audio if configured
      if (this.saveAudio) {
        this.saveAudioToFile(audioData, normalizedEncoding, normalizedSampleRate);
      }

      console.log(`[AudioProcessing] Processed audio: ${audioData.length} bytes, ${normalizedEncoding}, ${normalizedSampleRate}Hz`);
      return audioInfo;
    } catch (error) {
      console.error('[AudioProcessing] Error processing audio:', error);
      return {
        data: audioData,
        encoding: encoding,
        sampleRate: sampleRate,
        duration: 0,
        size: audioData ? audioData.length : 0,
        isValid: false,
        error: error.message,
        timestamp: new Date()
      };
    }
  }

  /**
   * Calculate audio duration
   * @param {Buffer} audioData - Audio data
   * @param {number} sampleRate - Sample rate
   * @param {string} encoding - Audio encoding
   * @returns {number} - Duration in milliseconds
   */
  calculateDuration(audioData, sampleRate, encoding) {
    try {
      let bytesPerSample = 1; // Default for MULAW/ALAW

      if (encoding === 'LINEAR16') {
        bytesPerSample = 2;
      }

      const totalSamples = audioData.length / bytesPerSample;
      const durationSeconds = totalSamples / sampleRate;
      return Math.round(durationSeconds * 1000);
    } catch (error) {
      console.error('[AudioProcessing] Error calculating duration:', error);
      return 0;
    }
  }

  /**
   * Detect speech activity in audio
   * @param {Buffer} audioData - Audio data
   * @param {string} encoding - Audio encoding
   * @returns {Object} - Speech detection result
   */
  detectSpeech(audioData, encoding) {
    try {
      // Simple energy-based speech detection
      const energy = this.calculateEnergy(audioData, encoding);
      const threshold = this.getSpeechThreshold(encoding);

      const hasSpeech = energy > threshold;

      return {
        hasSpeech: hasSpeech,
        energy: energy,
        threshold: threshold,
        confidence: Math.min(energy / threshold, 1.0)
      };
    } catch (error) {
      console.error('[AudioProcessing] Error detecting speech:', error);
      return {
        hasSpeech: false,
        energy: 0,
        threshold: 0,
        confidence: 0,
        error: error.message
      };
    }
  }

  /**
   * Calculate audio energy
   * @param {Buffer} audioData - Audio data
   * @param {string} encoding - Audio encoding
   * @returns {number} - Audio energy value
   */
  calculateEnergy(audioData, encoding) {
    try {
      let sum = 0;
      let samples = 0;

      if (encoding === 'LINEAR16') {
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
      console.error('[AudioProcessing] Error calculating energy:', error);
      return 0;
    }
  }

  /**
   * Get speech detection threshold for encoding
   * @param {string} encoding - Audio encoding
   * @returns {number} - Threshold value
   */
  getSpeechThreshold(encoding) {
    const thresholds = {
      'LINEAR16': 1000,
      'MULAW': 50,
      'ALAW': 50
    };
    return thresholds[encoding] || 50;
  }

  /**
   * Process DTMF input
   * @param {Array} dtmfEvents - DTMF events array
   * @returns {Object} - Processed DTMF information
   */
  processDTMFInput(dtmfEvents) {
    try {
      if (!dtmfEvents || dtmfEvents.length === 0) {
        return {
          sequence: '',
          digits: [],
          isValid: false,
          error: 'No DTMF events provided'
        };
      }

      const digits = dtmfEvents.map(event => this.dtmfEventToDigit(event));
      const sequence = digits.join('');

      return {
        sequence: sequence,
        digits: digits,
        isValid: true,
        length: digits.length,
        timestamp: new Date()
      };
    } catch (error) {
      console.error('[AudioProcessing] Error processing DTMF:', error);
      return {
        sequence: '',
        digits: [],
        isValid: false,
        error: error.message
      };
    }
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
   * Generate response audio from text
   * @param {string} text - Text to convert to speech
   * @param {string} voice - Voice configuration
   * @param {string} encoding - Output encoding
   * @returns {Object} - Generated audio data
   */
  generateResponseAudio(text, voice, encoding) {
    try {
      // Placeholder for TTS implementation
      // In a real implementation, this would integrate with a TTS service
      const audioData = this.generateSilence(1000); // 1 second of silence as placeholder

      return {
        data: audioData,
        encoding: encoding || this.encoding,
        sampleRate: this.sampleRate,
        duration: 1000,
        text: text,
        voice: voice,
        isValid: true,
        timestamp: new Date()
      };
    } catch (error) {
      console.error('[AudioProcessing] Error generating response audio:', error);
      return {
        data: Buffer.alloc(0),
        encoding: encoding || this.encoding,
        sampleRate: this.sampleRate,
        duration: 0,
        text: text,
        voice: voice,
        isValid: false,
        error: error.message,
        timestamp: new Date()
      };
    }
  }

  /**
   * Generate silence audio
   * @param {number} durationMs - Duration in milliseconds
   * @returns {Buffer} - Silence audio data
   */
  generateSilence(durationMs) {
    const samples = Math.floor((durationMs / 1000) * this.sampleRate);
    const buffer = Buffer.alloc(samples);

    // Fill with silence (0 for MULAW/ALAW, 0 for LINEAR16)
    buffer.fill(0);

    return buffer;
  }

  /**
   * Stream audio chunks
   * @param {Buffer} audioData - Audio data to stream
   * @param {string} responseType - Response type (FINAL, PARTIAL, CHUNK)
   * @param {number} chunkSize - Chunk size in bytes
   * @returns {Array} - Array of audio chunks
   */
  streamAudio(audioData, responseType, chunkSize = 1024) {
    try {
      const chunks = [];
      let offset = 0;

      while (offset < audioData.length) {
        const end = Math.min(offset + chunkSize, audioData.length);
        const chunk = audioData.slice(offset, end);

        chunks.push({
          data: chunk,
          offset: offset,
          size: chunk.length,
          isLast: end === audioData.length,
          responseType: responseType
        });

        offset = end;
      }

      console.log(`[AudioProcessing] Created ${chunks.length} audio chunks for streaming`);
      return chunks;
    } catch (error) {
      console.error('[AudioProcessing] Error streaming audio:', error);
      return [];
    }
  }

  /**
   * Save audio to file
   * @param {Buffer} audioData - Audio data
   * @param {string} encoding - Audio encoding
   * @param {number} sampleRate - Sample rate
   */
  saveAudioToFile(audioData, encoding, sampleRate) {
    try {
      const fs = require('fs');
      const path = require('path');

      // Ensure audio directory exists
      if (!fs.existsSync(this.audioPath)) {
        fs.mkdirSync(this.audioPath, { recursive: true });
      }

      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const filename = `audio_${timestamp}_${encoding}_${sampleRate}Hz.raw`;
      const filepath = path.join(this.audioPath, filename);

      fs.writeFileSync(filepath, audioData);
      console.log(`[AudioProcessing] Saved audio to: ${filepath}`);
    } catch (error) {
      console.error('[AudioProcessing] Error saving audio:', error);
    }
  }

  /**
   * Get audio processing statistics
   * @returns {Object} - Processing statistics
   */
  getStats() {
    return {
      encoding: this.encoding,
      sampleRate: this.sampleRate,
      bufferSize: this.bufferSize,
      saveAudio: this.saveAudio,
      audioPath: this.audioPath
    };
  }
}

module.exports = AudioProcessingPipeline;
