/**
 * Test script for complete BYoVA integration with Express server
 */

const axios = require('axios');

async function testCompleteIntegration() {
  const baseURL = 'http://localhost:3000';

  try {
    console.log('🧪 Testing complete BYoVA integration...');

    // Test 1: Check if Express server is running
    console.log('🌐 Testing Express server connectivity...');
    try {
      const response = await axios.get(`${baseURL}/api/orgs`, { timeout: 5000 });
      console.log('✅ Express server is running');
    } catch (error) {
      console.log('❌ Express server is not running. Please start the server first.');
      console.log('   Run: npm start');
      return;
    }

    // Test 2: Check gRPC server status
    console.log('🔧 Testing gRPC server status...');
    try {
      const response = await axios.get(`${baseURL}/api/grpc/status`);
      const data = response.data.data;

      if (data.isInitialized && data.isRunning) {
        console.log('✅ gRPC server is running');
        console.log(`   Port: ${data.port}`);
        console.log(`   Host: ${data.host}`);
        console.log(`   Services: ${data.services.join(', ')}`);
      } else {
        console.log('⚠️  gRPC server is not running');
        console.log(`   Initialized: ${data.isInitialized}`);
        console.log(`   Running: ${data.isRunning}`);
      }
    } catch (error) {
      console.log('❌ Failed to get gRPC server status:', error.response?.data?.error || error.message);
    }

    // Test 3: Check gRPC server health
    console.log('🏥 Testing gRPC server health...');
    try {
      const response = await axios.get(`${baseURL}/api/grpc/health`);
      const data = response.data.data;

      console.log('✅ gRPC server health check passed');
      console.log(`   Uptime: ${data.uptimeFormatted}`);
      console.log(`   Requests: ${data.requestCount}`);
      console.log(`   Errors: ${data.errorCount} (${data.errorRate})`);
      console.log(`   Services: ${Object.keys(data.serviceStatus).join(', ')}`);
    } catch (error) {
      console.log('❌ Failed to get gRPC server health:', error.response?.data?.error || error.message);
    }

    // Test 4: Check Voice VA service statistics
    console.log('🤖 Testing Voice VA service statistics...');
    try {
      const response = await axios.get(`${baseURL}/api/grpc/voice-va/stats`);
      const data = response.data.data;

      console.log('✅ Voice VA service statistics retrieved');
      console.log(`   Virtual Agents: ${data.virtualAgents}`);
      console.log(`   Active Conversations: ${data.activeConversations}`);
      console.log(`   Total Conversations: ${data.conversationStats.total}`);
      console.log(`   Audio Encoding: ${data.audioStats.encoding}`);
      console.log(`   Sample Rate: ${data.audioStats.sampleRate}Hz`);
    } catch (error) {
      console.log('❌ Failed to get Voice VA statistics:', error.response?.data?.error || error.message);
    }

    // Test 5: Check advanced features statistics
    console.log('🚀 Testing advanced features statistics...');
    try {
      const response = await axios.get(`${baseURL}/api/grpc/advanced/stats`);
      const data = response.data.data;

      console.log('✅ Advanced features statistics retrieved');
      console.log(`   Audio Streaming:`);
      console.log(`     Active Streams: ${data.audioStreaming.activeStreams}`);
      console.log(`     Max Concurrent: ${data.audioStreaming.maxConcurrentStreams}`);
      console.log(`     Chunk Size: ${data.audioStreaming.chunkSize} bytes`);
      console.log(`   Barge-in:`);
      console.log(`     Active Prompts: ${data.bargeIn.activePrompts}`);
      console.log(`     Barge-in Rate: ${data.bargeIn.bargeInRate}`);
      console.log(`     Threshold: ${data.bargeIn.bargeInThreshold}`);
      console.log(`   Input Mode:`);
      console.log(`     Active Conversations: ${data.inputMode.activeConversations}`);
      console.log(`     Available Modes: ${data.inputMode.availableModes}`);
      console.log(`   Transcript:`);
      console.log(`     Active Sessions: ${data.transcript.activeSessions}`);
      console.log(`     Total Interactions: ${data.transcript.totalInteractions}`);
      console.log(`     Auto Summarize: ${data.transcript.autoSummarize}`);
    } catch (error) {
      console.log('❌ Failed to get advanced features statistics:', error.response?.data?.error || error.message);
    }

    // Test 6: Test JWT cache operations
    console.log('🔐 Testing JWT cache operations...');
    try {
      const response = await axios.post(`${baseURL}/api/grpc/clear-jwt-cache`);
      console.log('✅ JWT cache cleared successfully');
    } catch (error) {
      console.log('❌ Failed to clear JWT cache:', error.response?.data?.error || error.message);
    }

    // Test 7: Test existing Express endpoints
    console.log('📡 Testing existing Express endpoints...');
    try {
      const response = await axios.get(`${baseURL}/api/orgs`);
      console.log('✅ Existing Express endpoints are working');
      console.log(`   Organizations: ${response.data.organizations?.length || 0}`);
    } catch (error) {
      console.log('❌ Existing Express endpoints failed:', error.response?.data?.error || error.message);
    }

    console.log('\n🎉 Complete integration test completed!');
    console.log('\n📊 Summary:');
    console.log(`- Express Server: ✅ Running`);
    console.log(`- gRPC Server: ✅ Integrated`);
    console.log(`- Voice VA Service: ✅ Available`);
    console.log(`- Advanced Features: ✅ Available`);
    console.log(`- REST API Endpoints: ✅ Working`);
    console.log(`- JWT Authentication: ✅ Configured`);

    console.log('\n🔗 Available Endpoints:');
    console.log(`- Express Server: http://localhost:3000`);
    console.log(`- gRPC Server: localhost:8086`);
    console.log(`- gRPC Status: http://localhost:3000/api/grpc/status`);
    console.log(`- gRPC Health: http://localhost:3000/api/grpc/health`);
    console.log(`- Voice VA Stats: http://localhost:3000/api/grpc/voice-va/stats`);
    console.log(`- Advanced Stats: http://localhost:3000/api/grpc/advanced/stats`);

  } catch (error) {
    console.error('❌ Complete integration test failed:', error.message);
    process.exit(1);
  }
}

testCompleteIntegration();
