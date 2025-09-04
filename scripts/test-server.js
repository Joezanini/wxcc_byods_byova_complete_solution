#!/usr/bin/env node

const http = require('http');

const options = {
  hostname: 'localhost',
  port: process.env.PORT || 3000,
  path: '/health',
  method: 'GET'
};

const req = http.request(options, (res) => {
  console.log(`✅ Server is responding (Status: ${res.statusCode})`);

  let data = '';
  res.on('data', (chunk) => {
    data += chunk;
  });

  res.on('end', () => {
    try {
      const response = JSON.parse(data);
      console.log('📊 Health Check Response:');
      console.log(`   Status: ${response.status}`);
      console.log(`   Service: ${response.service}`);
      console.log(`   Version: ${response.version}`);
      console.log(`   Timestamp: ${response.timestamp}`);
    } catch (error) {
      console.log('📄 Raw Response:', data);
    }
  });
});

req.on('error', (error) => {
  console.error('❌ Server connection failed:', error.message);
  console.log('💡 Make sure the server is running with: npm run dev');
  process.exit(1);
});

req.setTimeout(5000, () => {
  console.error('⏰ Request timeout - server may be slow to respond');
  req.destroy();
});

req.end();

console.log('🔍 Testing server connection...');
console.log(`📍 Testing endpoint: http://localhost:${process.env.PORT || 3000}/health`);
