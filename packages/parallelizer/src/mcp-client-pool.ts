import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { SSEClientTransport } from '@modelcontextprotocol/sdk/client/sse.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { logger } from './logger.js';

export interface MCPServerConfig {
  name: string;
  type: 'sse' | 'stdio';
  url?: string; // For SSE
  command?: string; // For stdio
  args?: string[]; // For stdio
  cwd?: string; // For stdio
  capabilities?: Record<string, any>;
  maxConnections?: number;
  connectionTimeout?: number;
  healthCheckInterval?: number;
}

interface PooledClient {
  client: Client;
  server: MCPServerConfig;
  inUse: boolean;
  lastUsed: Date;
  lastHealthCheck: Date;
  healthy: boolean;
}

export class MCPClientPool {
  private servers: Map<string, MCPServerConfig> = new Map();
  private clients: Map<string, PooledClient[]> = new Map();
  private healthCheckIntervals: Map<string, NodeJS.Timeout> = new Map();

  constructor(servers: MCPServerConfig[]) {
    for (const server of servers) {
      this.addServer(server);
    }
  }

  addServer(config: MCPServerConfig): void {
    this.servers.set(config.name, config);
    this.clients.set(config.name, []);
    
    // Start health checks if configured
    if (config.healthCheckInterval) {
      this.startHealthChecks(config.name);
    }
  }

  async getClient(serverName: string): Promise<Client> {
    const config = this.servers.get(serverName);
    if (!config) {
      throw new Error(`Unknown MCP server: ${serverName}`);
    }

    // Try to find an available client
    const clients = this.clients.get(serverName) || [];
    let pooledClient = clients.find(c => !c.inUse && c.healthy);

    if (!pooledClient) {
      // Create a new client if under the limit
      const maxConn = config.maxConnections || 10;
      if (clients.length < maxConn) {
        pooledClient = await this.createClient(config);
        clients.push(pooledClient);
      } else {
        // Wait for an available client
        pooledClient = await this.waitForAvailableClient(serverName, config.connectionTimeout || 30000);
      }
    }

    pooledClient.inUse = true;
    pooledClient.lastUsed = new Date();
    
    // Return a wrapped client that releases on close
    return this.wrapClient(pooledClient);
  }

  private async createClient(config: MCPServerConfig): Promise<PooledClient> {
    logger.info({ server: config.name }, 'Creating new MCP client');
    
    let transport;
    if (config.type === 'sse' && config.url) {
      transport = new SSEClientTransport(new URL(config.url));
    } else if (config.type === 'stdio' && config.command) {
      transport = new StdioClientTransport({
        command: config.command,
        args: config.args || [],
        cwd: config.cwd,
      });
    } else {
      throw new Error(`Invalid server configuration for ${config.name}`);
    }

    const client = new Client(
      {
        name: 'agent-orchestrator',
        version: '0.1.0',
      },
      {
        capabilities: config.capabilities || {},
      }
    );

    await client.connect(transport);
    
    return {
      client,
      server: config,
      inUse: false,
      lastUsed: new Date(),
      lastHealthCheck: new Date(),
      healthy: true,
    };
  }

  private wrapClient(pooledClient: PooledClient): Client {
    const originalClient = pooledClient.client;
    
    // Create a proxy that intercepts the close method
    return new Proxy(originalClient, {
      get(target, prop) {
        if (prop === 'close') {
          return async () => {
            // Release the client back to the pool instead of closing
            pooledClient.inUse = false;
            pooledClient.lastUsed = new Date();
            logger.debug({ server: pooledClient.server.name }, 'Released client back to pool');
          };
        }
        return target[prop as keyof Client];
      },
    }) as Client;
  }

  private async waitForAvailableClient(
    serverName: string,
    timeout: number
  ): Promise<PooledClient> {
    const startTime = Date.now();
    
    while (Date.now() - startTime < timeout) {
      const clients = this.clients.get(serverName) || [];
      const available = clients.find(c => !c.inUse && c.healthy);
      
      if (available) {
        return available;
      }
      
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    
    throw new Error(`Timeout waiting for available client for ${serverName}`);
  }

  private startHealthChecks(serverName: string): void {
    const config = this.servers.get(serverName);
    if (!config || !config.healthCheckInterval) return;

    const interval = setInterval(async () => {
      const clients = this.clients.get(serverName) || [];
      
      for (const pooledClient of clients) {
        if (pooledClient.inUse) continue;
        
        try {
          // Simple health check - list tools
          await pooledClient.client.listTools();
          pooledClient.healthy = true;
          pooledClient.lastHealthCheck = new Date();
        } catch (error) {
          logger.warn({ server: serverName, error }, 'Health check failed');
          pooledClient.healthy = false;
          
          // Try to reconnect
          try {
            await this.reconnectClient(pooledClient);
          } catch (reconnectError) {
            logger.error({ server: serverName, error: reconnectError }, 'Reconnection failed');
          }
        }
      }
    }, config.healthCheckInterval);

    this.healthCheckIntervals.set(serverName, interval);
  }

  private async reconnectClient(pooledClient: PooledClient): Promise<void> {
    const config = pooledClient.server;
    
    try {
      // Close the old client
      await pooledClient.client.close();
    } catch (error) {
      // Ignore close errors
    }

    // Create a new client
    const newPooled = await this.createClient(config);
    pooledClient.client = newPooled.client;
    pooledClient.healthy = true;
    pooledClient.lastHealthCheck = new Date();
  }

  async closeAll(): Promise<void> {
    // Stop all health checks
    for (const interval of this.healthCheckIntervals.values()) {
      clearInterval(interval);
    }
    this.healthCheckIntervals.clear();

    // Close all clients
    for (const clients of this.clients.values()) {
      for (const pooledClient of clients) {
        try {
          await pooledClient.client.close();
        } catch (error) {
          logger.error({ error }, 'Error closing client');
        }
      }
    }
    
    this.clients.clear();
  }

  getStats(): Record<string, any> {
    const stats: Record<string, any> = {};
    
    for (const [serverName, clients] of this.clients.entries()) {
      const total = clients.length;
      const inUse = clients.filter(c => c.inUse).length;
      const healthy = clients.filter(c => c.healthy).length;
      
      stats[serverName] = {
        total,
        inUse,
        available: total - inUse,
        healthy,
        unhealthy: total - healthy,
      };
    }
    
    return stats;
  }
}
