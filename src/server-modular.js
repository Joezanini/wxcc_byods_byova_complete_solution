/**
 * Modular Server Entry Point
 * Orchestrates BYODS and BYoVA services with shared data access
 */

const ServiceOrchestrator = require('./ServiceOrchestrator');

async function main() {
  const orchestrator = new ServiceOrchestrator();

  try {
    console.log('🚀 Starting modular server...');

    // Initialize all services
    await orchestrator.initialize();

    // Start all services
    await orchestrator.start();

    console.log('✅ Modular server started successfully!');
    console.log('');
    console.log('📊 Service Status:');
    console.log('================');

    const status = orchestrator.getStatus();
    console.log(`BYODS Service: ${status.services.byods.isRunning ? '✅ Running' : '❌ Stopped'} (Port ${status.services.byods.port})`);
    console.log(`BYoVA Service: ${status.services.byova.isRunning ? '✅ Running' : '❌ Stopped'} (Port ${status.services.byova.port})`);
    console.log(`Shared Data: ${status.sharedData.isInitialized ? '✅ Ready' : '❌ Not Ready'}`);

    console.log('');
    console.log('🔗 Available Endpoints:');
    console.log('======================');
    console.log(`BYODS Service: http://localhost:${status.services.byods.port}`);
    console.log(`BYoVA gRPC: localhost:${status.services.byova.port}`);
    console.log(`Health Check: http://localhost:${status.services.byods.port}/health`);
    console.log(`Organizations: http://localhost:${status.services.byods.port}/api/orgs`);

    console.log('');
    console.log('🎯 Service Features:');
    console.log('===================');
    console.log('BYODS: OAuth 2.0, Webhooks, Data Sources, REST API');
    console.log('BYoVA: Voice Virtual Agent, Audio Streaming, Barge-in, Transcripts');
    console.log('Shared: Token Storage, Data Source Management, Configuration');

  } catch (error) {
    console.error('❌ Failed to start modular server:', error);
    process.exit(1);
  }
}

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Start the server
main();
