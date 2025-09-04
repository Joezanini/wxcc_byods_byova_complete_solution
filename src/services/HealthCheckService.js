/**
 * Health Check Service for gRPC
 * Implements health monitoring for BYoVA services
 */

const grpc = require('@grpc/grpc-js');

class HealthCheckService {
  constructor() {
    this.serviceStatus = {
      'VoiceVirtualAgent': 'SERVING',
      'Health': 'SERVING'
    };
    this.startTime = new Date();
    this.requestCount = 0;
    this.errorCount = 0;
  }

  /**
   * Handle health check request
   * @param {Object} call - gRPC call object
   * @param {Function} callback - gRPC callback
   */
  check(call, callback) {
    try {
      this.requestCount++;

      const serviceName = call.request.service || 'VoiceVirtualAgent';
      const status = this.serviceStatus[serviceName] || 'UNKNOWN';

      const response = {
        status: this.mapStatusToEnum(status)
      };

      console.log(`[Health Check] Service: ${serviceName}, Status: ${status}`);
      callback(null, response);
    } catch (error) {
      this.errorCount++;
      console.error('[Health Check] Error:', error);
      callback({
        code: grpc.status.INTERNAL,
        message: 'Health check failed'
      });
    }
  }

  /**
   * Handle health watch request (server streaming)
   * @param {Object} call - gRPC call object
   */
  watch(call) {
    try {
      const serviceName = call.request.service || 'VoiceVirtualAgent';
      console.log(`[Health Watch] Starting health monitoring for service: ${serviceName}`);

      // Send initial status
      const initialResponse = {
        status: this.mapStatusToEnum(this.serviceStatus[serviceName] || 'UNKNOWN')
      };
      call.write(initialResponse);

      // Set up periodic health updates
      const interval = setInterval(() => {
        try {
          const status = this.serviceStatus[serviceName] || 'UNKNOWN';
          const response = {
            status: this.mapStatusToEnum(status)
          };

          call.write(response);
        } catch (error) {
          console.error('[Health Watch] Error sending update:', error);
          clearInterval(interval);
          call.end();
        }
      }, 5000); // Send update every 5 seconds

      // Handle client disconnect
      call.on('cancelled', () => {
        console.log(`[Health Watch] Client disconnected for service: ${serviceName}`);
        clearInterval(interval);
      });

      // Handle call end
      call.on('end', () => {
        console.log(`[Health Watch] Call ended for service: ${serviceName}`);
        clearInterval(interval);
        call.end();
      });

    } catch (error) {
      console.error('[Health Watch] Error:', error);
      call.emit('error', {
        code: grpc.status.INTERNAL,
        message: 'Health watch failed'
      });
    }
  }

  /**
   * Map status string to gRPC enum
   * @param {string} status - Status string
   * @returns {number} - gRPC enum value
   */
  mapStatusToEnum(status) {
    switch (status) {
      case 'SERVING':
        return 1; // SERVING
      case 'NOT_SERVING':
        return 2; // NOT_SERVING
      default:
        return 0; // UNKNOWN
    }
  }

  /**
   * Update service status
   * @param {string} serviceName - Name of the service
   * @param {string} status - New status ('SERVING', 'NOT_SERVING', 'UNKNOWN')
   */
  updateServiceStatus(serviceName, status) {
    if (['SERVING', 'NOT_SERVING', 'UNKNOWN'].includes(status)) {
      this.serviceStatus[serviceName] = status;
      console.log(`[Health Check] Service ${serviceName} status updated to: ${status}`);
    } else {
      console.error(`[Health Check] Invalid status: ${status}`);
    }
  }

  /**
   * Get service status
   * @param {string} serviceName - Name of the service
   * @returns {string} - Current status
   */
  getServiceStatus(serviceName) {
    return this.serviceStatus[serviceName] || 'UNKNOWN';
  }

  /**
   * Get health statistics
   * @returns {Object} - Health statistics
   */
  getHealthStats() {
    const uptime = Date.now() - this.startTime.getTime();

    return {
      uptime: uptime,
      uptimeFormatted: this.formatUptime(uptime),
      requestCount: this.requestCount,
      errorCount: this.errorCount,
      errorRate: this.requestCount > 0 ? (this.errorCount / this.requestCount * 100).toFixed(2) + '%' : '0%',
      serviceStatus: { ...this.serviceStatus },
      startTime: this.startTime.toISOString()
    };
  }

  /**
   * Format uptime in human readable format
   * @param {number} uptime - Uptime in milliseconds
   * @returns {string} - Formatted uptime
   */
  formatUptime(uptime) {
    const seconds = Math.floor(uptime / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) {
      return `${days}d ${hours % 24}h ${minutes % 60}m ${seconds % 60}s`;
    } else if (hours > 0) {
      return `${hours}h ${minutes % 60}m ${seconds % 60}s`;
    } else if (minutes > 0) {
      return `${minutes}m ${seconds % 60}s`;
    } else {
      return `${seconds}s`;
    }
  }

  /**
   * Mark service as healthy
   * @param {string} serviceName - Name of the service
   */
  markHealthy(serviceName) {
    this.updateServiceStatus(serviceName, 'SERVING');
  }

  /**
   * Mark service as unhealthy
   * @param {string} serviceName - Name of the service
   */
  markUnhealthy(serviceName) {
    this.updateServiceStatus(serviceName, 'NOT_SERVING');
  }

  /**
   * Reset health statistics
   */
  resetStats() {
    this.requestCount = 0;
    this.errorCount = 0;
    this.startTime = new Date();
    console.log('[Health Check] Statistics reset');
  }
}

module.exports = HealthCheckService;
