# WAV File Playback Guide for BYoVA Service

This guide explains how to use the WAV file playback functionality in the BYoVA (Bring Your Own Virtual Agent) service.

## 🎵 Overview

The WAV File Playback Service allows the BYoVA service to play local WAV files instead of processing incoming audio streams from the gRPC server. This is useful for:

- **Testing and Development**: Simulate audio responses without real audio input
- **Demo Purposes**: Play predefined audio files for demonstrations
- **Fallback Responses**: Provide default audio responses when needed
- **Audio Queue Management**: Queue multiple audio files for sequential playback

## 🏗️ Architecture

### Components

1. **WAVFilePlaybackService**: Core service for managing WAV file playback
2. **VoiceVirtualAgentService**: Integration layer that uses WAV playback
3. **gRPC Server Manager**: Exposes REST endpoints for WAV file management
4. **Audio Directory**: `/audio` folder containing WAV files

### File Structure

```
audio/
├── default_response.wav    # Default response audio
├── error.wav              # Error message audio
├── goodbye.wav            # Goodbye message audio
├── transferring.wav       # Transfer message audio
└── welcome.wav            # Welcome message audio
```

## 🚀 Getting Started

### Prerequisites

- BYoVA service running (modular server)
- WAV files in the `/audio` directory
- Node.js environment with required dependencies

### Starting the Service

```bash
# Start the modular server
npm run start:modular

# Or start in development mode
npm run dev:modular
```

## 📡 API Endpoints

### WAV File Management

#### Get Available WAV Files
```http
GET /api/grpc/wav/files
```

**Response:**
```json
{
  "success": true,
  "data": {
    "files": [
      {
        "name": "welcome.wav",
        "path": "/path/to/audio/welcome.wav",
        "size": 1253454,
        "modified": "2025-09-04T19:27:18.000Z"
      }
    ],
    "count": 5
  }
}
```

#### Get WAV File Metadata
```http
GET /api/grpc/wav/files/:fileName
```

**Response:**
```json
{
  "success": true,
  "data": {
    "name": "welcome.wav",
    "size": 1253454,
    "modified": "2025-09-04T19:27:18.000Z",
    "path": "/path/to/audio/welcome.wav"
  }
}
```

### WAV File Playback

#### Queue WAV File for Playback
```http
POST /api/grpc/wav/play/:conversationId/:fileName
Content-Type: application/json

{
  "volume": 1.0,
  "speed": 1.0,
  "loop": false
}
```

**Response:**
```json
{
  "success": true,
  "message": "WAV file queued for playback",
  "data": {
    "conversationId": "conv-123",
    "fileName": "welcome.wav",
    "options": {
      "volume": 1.0,
      "speed": 1.0,
      "loop": false
    }
  }
}
```

#### Play WAV File Immediately
```http
POST /api/grpc/wav/play-immediately/:conversationId/:fileName
Content-Type: application/json

{
  "volume": 1.0,
  "speed": 1.0
}
```

**Response:**
```json
{
  "success": true,
  "message": "WAV file playing immediately",
  "data": {
    "conversationId": "conv-123",
    "fileName": "welcome.wav",
    "options": {
      "volume": 1.0,
      "speed": 1.0
    }
  }
}
```

#### Stop WAV Playback
```http
POST /api/grpc/wav/stop/:conversationId
```

**Response:**
```json
{
  "success": true,
  "message": "WAV playback stopped",
  "data": {
    "conversationId": "conv-123"
  }
}
```

#### Get Playback Status
```http
GET /api/grpc/wav/status/:conversationId
```

**Response:**
```json
{
  "success": true,
  "data": {
    "conversationId": "conv-123",
    "isPlaying": true,
    "queueLength": 2,
    "currentFile": "welcome.wav",
    "availableFiles": 5
  }
}
```

#### Refresh WAV Files
```http
POST /api/grpc/wav/refresh
```

**Response:**
```json
{
  "success": true,
  "message": "WAV files refreshed successfully"
}
```

## 💻 Usage Examples

### JavaScript/Node.js

```javascript
const axios = require('axios');

const baseURL = 'http://localhost:3000';

// Get available WAV files
async function getWAVFiles() {
  const response = await axios.get(`${baseURL}/api/grpc/wav/files`);
  return response.data.data.files;
}

// Play a WAV file
async function playWAVFile(conversationId, fileName, options = {}) {
  const response = await axios.post(
    `${baseURL}/api/grpc/wav/play/${conversationId}/${fileName}`,
    options
  );
  return response.data;
}

// Stop playback
async function stopPlayback(conversationId) {
  const response = await axios.post(`${baseURL}/api/grpc/wav/stop/${conversationId}`);
  return response.data;
}

// Example usage
async function example() {
  const conversationId = 'demo-conversation';

  // Get available files
  const files = await getWAVFiles();
  console.log('Available files:', files.map(f => f.name));

  // Play welcome message
  await playWAVFile(conversationId, 'welcome.wav', { volume: 1.0 });

  // Queue multiple files
  await playWAVFile(conversationId, 'goodbye.wav', { volume: 0.8 });
  await playWAVFile(conversationId, 'error.wav', { volume: 0.9 });

  // Stop playback
  await stopPlayback(conversationId);
}
```

### cURL Examples

```bash
# Get available WAV files
curl -X GET http://localhost:3000/api/grpc/wav/files

# Get file metadata
curl -X GET http://localhost:3000/api/grpc/wav/files/welcome.wav

# Play a WAV file
curl -X POST http://localhost:3000/api/grpc/wav/play/demo-conv/welcome.wav \
  -H "Content-Type: application/json" \
  -d '{"volume": 1.0, "speed": 1.0}'

# Play immediately (clears queue)
curl -X POST http://localhost:3000/api/grpc/wav/play-immediately/demo-conv/error.wav \
  -H "Content-Type: application/json" \
  -d '{"volume": 1.0}'

# Get playback status
curl -X GET http://localhost:3000/api/grpc/wav/status/demo-conv

# Stop playback
curl -X POST http://localhost:3000/api/grpc/wav/stop/demo-conv

# Refresh WAV files
curl -X POST http://localhost:3000/api/grpc/wav/refresh
```

## 🔧 Configuration

### Environment Variables

```bash
# gRPC Configuration
GRPC_PORT=8086
GRPC_HOST=0.0.0.0

# Audio Processing Configuration
AUDIO_CHUNK_SIZE=1024
AUDIO_STREAM_TIMEOUT=30000
MAX_CONCURRENT_STREAMS=10
```

### Audio File Requirements

- **Format**: WAV files only
- **Location**: `/audio` directory in project root
- **Naming**: Use descriptive names (e.g., `welcome.wav`, `error.wav`)
- **Size**: No specific size limit, but consider performance for large files

## 🎛️ Playback Options

### Volume Control
- **Range**: 0.0 to 1.0
- **Default**: 1.0 (full volume)
- **Usage**: `{"volume": 0.8}` for 80% volume

### Speed Control
- **Range**: 0.1 to 2.0
- **Default**: 1.0 (normal speed)
- **Usage**: `{"speed": 1.2}` for 20% faster playback

### Loop Control
- **Type**: Boolean
- **Default**: false
- **Usage**: `{"loop": true}` to repeat the file

## 🔄 Playback Flow

1. **File Discovery**: Service scans `/audio` directory for WAV files
2. **Queue Management**: Files are queued for sequential playback
3. **Chunk Processing**: Audio files are read in 1KB chunks
4. **Callback System**: Real-time callbacks for audio data and completion
5. **State Management**: Tracks playback status per conversation

## 🧪 Testing

### Standalone Testing

```bash
# Test WAV service without full server
node test-wav-service-standalone.js
```

### Integration Testing

```bash
# Test with full modular server
node test-wav-playback.js
```

### Manual Testing

```bash
# Start server
npm run start:modular

# Test endpoints
curl http://localhost:3000/api/grpc/wav/files
curl -X POST http://localhost:3000/api/grpc/wav/play/test-conv/welcome.wav \
  -H "Content-Type: application/json" \
  -d '{"volume": 1.0}'
```

## 🐛 Troubleshooting

### Common Issues

1. **No WAV files found**
   - Check if `/audio` directory exists
   - Verify WAV files are in the correct location
   - Use refresh endpoint to rescan files

2. **Playback not working**
   - Check conversation ID is valid
   - Verify file exists and is readable
   - Check server logs for errors

3. **Audio quality issues**
   - Ensure WAV files are properly formatted
   - Check file size and encoding
   - Adjust chunk size if needed

### Debug Commands

```bash
# Check available files
curl http://localhost:3000/api/grpc/wav/files

# Check playback status
curl http://localhost:3000/api/grpc/wav/status/your-conversation-id

# Refresh files
curl -X POST http://localhost:3000/api/grpc/wav/refresh
```

## 📊 Monitoring

### Service Statistics

The WAV playback service provides statistics through the VoiceVA service:

```javascript
// Get service stats
const stats = voiceVAService.getStats();
console.log('WAV Playback Stats:', stats.wavPlayback);
```

### Health Monitoring

Monitor the service health through the gRPC health endpoints:

```bash
# Check gRPC health
curl http://localhost:3000/api/grpc/health

# Check VoiceVA stats
curl http://localhost:3000/api/grpc/voice-va/stats
```

## 🔒 Security Considerations

- **File Access**: Only WAV files in the `/audio` directory are accessible
- **Conversation Isolation**: Each conversation has its own playback queue
- **Resource Limits**: Chunk size and timeout limits prevent resource exhaustion
- **Input Validation**: File names and options are validated before processing

## 🚀 Performance Tips

1. **File Size**: Keep WAV files reasonably sized for better performance
2. **Chunk Size**: Default 1KB chunks provide good balance of performance and responsiveness
3. **Queue Management**: Clear queues when not needed to free memory
4. **File Refresh**: Only refresh when files are added/removed

## 📚 Related Documentation

- [BYoVA Implementation Guide](./BYOVA_IMPLEMENTATION_GUIDE.md)
- [API Documentation](./API_DOCUMENTATION.md)
- [Modular Services README](./src/README.md)

---

**Note**: This WAV playback functionality is designed for development and testing purposes. For production use, consider implementing proper audio streaming and real-time audio processing capabilities.
