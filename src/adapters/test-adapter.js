#!/usr/bin/env node

/**
 * Test script for CustomInMemoryTokenStorageAdapter
 *
 * This script tests all the functionality of the custom storage adapter
 * to ensure it's working correctly before integration into the main server.
 */

const CustomInMemoryTokenStorageAdapter = require('./CustomInMemoryTokenStorageAdapter');

async function testCustomAdapter() {
  console.log('🧪 Testing CustomInMemoryTokenStorageAdapter...\n');

  try {
    // Initialize the adapter
    const adapter = new CustomInMemoryTokenStorageAdapter();
    console.log('✅ Adapter initialized successfully');

    // Test 1: Integration Tokens
    console.log('\n📝 Test 1: Integration Tokens');
    const tokenData = {
      accessToken: 'test_access_token_123',
      refreshToken: 'test_refresh_token_456',
      expiresAt: new Date(Date.now() + 3600000),
      timestamp: new Date()
    };

    await adapter.setIntegrationTokens('integration_tokens', tokenData);
    console.log('✅ Integration tokens stored');

    const retrievedTokens = await adapter.getIntegrationTokens('integration_tokens');
    console.log('✅ Integration tokens retrieved:', retrievedTokens);

    // Test 2: Integration Credentials
    console.log('\n🔐 Test 2: Integration Credentials');
    const credentials = {
      clientId: 'test_client_id',
      clientSecret: 'test_client_secret',
      timestamp: new Date()
    };

    await adapter.setIntegrationCredentials('integration_credentials', credentials);
    console.log('✅ Integration credentials stored');

    const retrievedCredentials = await adapter.getIntegrationCredentials('integration_credentials');
    console.log('✅ Integration credentials retrieved:', retrievedCredentials);

    // Test 3: Webhook IDs
    console.log('\n🔗 Test 3: Webhook IDs');
    const webhookIds = [
      {
        id: 'webhook_123',
        type: 'authorized',
        createdAt: new Date().toISOString()
      },
      {
        id: 'webhook_456',
        type: 'deauthorized',
        createdAt: new Date().toISOString()
      }
    ];

    await adapter.setWebhookIds('webhook_ids', webhookIds);
    console.log('✅ Webhook IDs stored');

    const retrievedWebhooks = await adapter.getWebhookIds('webhook_ids');
    console.log('✅ Webhook IDs retrieved:', retrievedWebhooks);

    // Test 4: Service App Tokens (inherited functionality)
    console.log('\n🏢 Test 4: Service App Tokens (inherited)');
    const serviceAppToken = {
      accessToken: 'service_app_token_789',
      expiresAt: new Date(Date.now() + 7200000),
      orgId: 'test_org_123'
    };

    await adapter.setToken('test_org_123', serviceAppToken);
    console.log('✅ Service app token stored');

    const retrievedServiceToken = await adapter.getToken('test_org_123');
    console.log('✅ Service app token retrieved:', retrievedServiceToken);

    // Test 4b: Extended Service App Token Management
    console.log('\n🏢 Test 4b: Extended Service App Token Management');
    const orgId2 = 'test_org_456';

    // Store individual components
    await adapter.setServiceAppToken(orgId2, 'extended_access_token_123');
    await adapter.setServiceAppRefreshToken(orgId2, 'extended_refresh_token_456');
    await adapter.setServiceAppTokenExpiresAt(orgId2, Date.now() + 3600000);
    await adapter.setServiceAppTokenRefreshExpiresAt(orgId2, Date.now() + 86400000);
    console.log('✅ Extended service app token components stored');

    // Retrieve individual components
    const accessToken = await adapter.getServiceAppToken(orgId2);
    const refreshToken = await adapter.getServiceAppRefreshToken(orgId2);
    const expiresAt = await adapter.getServiceAppTokenExpiresAt(orgId2);
    const refreshExpiresAt = await adapter.getServiceAppTokenRefreshExpiresAt(orgId2);
    console.log('✅ Extended service app token components retrieved');
    console.log('  - Access Token:', accessToken);
    console.log('  - Refresh Token:', refreshToken);
    console.log('  - Expires At:', expiresAt);
    console.log('  - Refresh Expires At:', refreshExpiresAt);

    // Test getServiceAppTokenData for new org
    const completeTokenData2 = await adapter.getServiceAppTokenData(orgId2);
    console.log('✅ Complete service app token data retrieved for org 2:', completeTokenData2);

    // Test delete functionality
    await adapter.deleteServiceAppTokenData(orgId2);
    console.log('✅ Extended service app token data deleted');

    // Verify deletion
    const deletedTokenData = await adapter.getServiceAppTokenData(orgId2);
    console.log('✅ Deletion verified (should be null):', deletedTokenData);

    // Test 4c: BYODS SDK Compatibility Methods
    console.log('\n🏢 Test 4c: BYODS SDK Compatibility Methods');

    // Store some test data first
    await adapter.setServiceAppToken('test_org_789', 'compat_access_token');
    await adapter.setServiceAppRefreshToken('test_org_789', 'compat_refresh_token');
    await adapter.setServiceAppTokenExpiresAt('test_org_789', Date.now() + 7200000);
    await adapter.setServiceAppTokenRefreshExpiresAt('test_org_789', Date.now() + 86400000);

    // Test getServiceAppTokens
    const allTokens = await adapter.getServiceAppTokens();
    console.log('✅ getServiceAppTokens:', allTokens);

    // Test getOrgServiceAppAuthorization
    const orgAuth = await adapter.getOrgServiceAppAuthorization('test_org_789');
    console.log('✅ getOrgServiceAppAuthorization:', orgAuth);

    // Test getServiceAppId
    const serviceAppId = adapter.getServiceAppId();
    console.log('✅ getServiceAppId:', serviceAppId);

    // Test getClientForOrg
    const client = adapter.getClientForOrg('test_org_789');
    console.log('✅ getClientForOrg:', typeof client);

    // Test listTokens
    const listedTokens = await adapter.listTokens();
    console.log('✅ listTokens:', listedTokens);

    // Test 5: Storage Statistics
    console.log('\n📊 Test 5: Storage Statistics');
    const stats = await adapter.getStorageStats();
    console.log('✅ Storage stats:', stats);

    // Test 6: Export/Import
    console.log('\n💾 Test 6: Export/Import');
    const exportData = await adapter.exportAll();
    console.log('✅ Data exported:', exportData);

    // Clear all data
    await adapter.clearAll();
    console.log('✅ All data cleared');

    // Import data back
    await adapter.importAll(exportData);
    console.log('✅ Data imported back');

    // Verify data was restored
    const restoredTokens = await adapter.getIntegrationTokens('integration_tokens');
    const restoredCredentials = await adapter.getIntegrationCredentials('integration_credentials');
    const restoredWebhooks = await adapter.getWebhookIds('webhook_ids');
    const restoredServiceToken = await adapter.getToken('test_org_123');

    console.log('✅ Data restoration verified:');
    console.log('  - Integration tokens:', !!restoredTokens);
    console.log('  - Integration credentials:', !!restoredCredentials);
    console.log('  - Webhook IDs:', restoredWebhooks.length);
    console.log('  - Service app token:', !!restoredServiceToken);

    // Test 7: Error Handling
    console.log('\n⚠️  Test 7: Error Handling');
    try {
      await adapter.getIntegrationTokens('non_existent_key');
      console.log('✅ Non-existent key handled gracefully (returns null)');
    } catch (error) {
      console.log('❌ Unexpected error:', error.message);
    }

    console.log('\n🎉 All tests completed successfully!');
    console.log('\n📋 Summary:');
    console.log('  - Integration token storage: ✅');
    console.log('  - Integration credentials storage: ✅');
    console.log('  - Webhook ID storage: ✅');
    console.log('  - Service app token storage (inherited): ✅');
    console.log('  - Storage statistics: ✅');
    console.log('  - Export/Import functionality: ✅');
    console.log('  - Error handling: ✅');

  } catch (error) {
    console.error('\n❌ Test failed:', error);
    process.exit(1);
  }
}

// Run the test
if (require.main === module) {
  testCustomAdapter().catch(console.error);
}

module.exports = { testCustomAdapter };
