#!/usr/bin/env node

const ngrok = require('ngrok');
const fs = require('fs');
const path = require('path');

async function startNgrok() {
  try {
    console.log('🚀 Starting ngrok tunnel...');

    // Start ngrok tunnel
    const url = await ngrok.connect({
      addr: process.env.PORT || 3000,
      authtoken: process.env.NGROK_AUTH_TOKEN, // Optional: Add your ngrok auth token
      region: 'us' // or 'eu', 'au', 'ap', 'sa', 'jp', 'in'
    });

    console.log(`✅ ngrok tunnel started successfully!`);
    console.log(`🌐 Public URL: ${url}`);
    console.log(`🔗 Webhook URL: ${url}/webhook`);
    console.log(`📱 OAuth Redirect: ${url}/redirect`);

    // Update .env file with the new webhook URL
    const envPath = path.join(process.cwd(), '.env');
    let envContent = '';

    try {
      envContent = fs.readFileSync(envPath, 'utf8');
    } catch (error) {
      // .env file doesn't exist, create it
      envContent = '';
    }

    // Update or add WEBHOOK_TARGET_URL
    if (envContent.includes('WEBHOOK_TARGET_URL=')) {
      envContent = envContent.replace(
        /WEBHOOK_TARGET_URL=.*/,
        `WEBHOOK_TARGET_URL=${url}/webhook`
      );
    } else {
      envContent += `\nWEBHOOK_TARGET_URL=${url}/webhook\n`;
    }

    // Update or add REDIRECT_URI
    if (envContent.includes('REDIRECT_URI=')) {
      envContent = envContent.replace(
        /REDIRECT_URI=.*/,
        `REDIRECT_URI=${url}/redirect`
      );
    } else {
      envContent += `REDIRECT_URI=${url}/redirect\n`;
    }

    fs.writeFileSync(envPath, envContent);
    console.log(`📝 Updated .env file with new URLs`);

    console.log('\n📋 Next steps:');
    console.log('1. Update your Webex app configuration with these URLs');
    console.log('2. Start the server with: npm run dev');
    console.log('3. Test the webhook endpoint');

    // Keep the process running
    process.on('SIGINT', async () => {
      console.log('\n🛑 Shutting down ngrok...');
      await ngrok.kill();
      process.exit(0);
    });

  } catch (error) {
    console.error('❌ Failed to start ngrok:', error.message);
    process.exit(1);
  }
}

// Check if ngrok is installed
try {
  require.resolve('ngrok');
} catch (error) {
  console.error('❌ ngrok package not found. Please install it first:');
  console.error('   npm install ngrok');
  process.exit(1);
}

startNgrok();
