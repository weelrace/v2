import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { HealthCheckService } from './HealthCheck';
import * as http from 'http';
import * as net from 'net';

/**
 * 🌐 HEALTH SERVER
 * 
 * Servidor HTTP simples para health checks
 * Usado por Docker e Kubernetes para monitoramento
 */
@injectable()
export class HealthServer {
  private server: http.Server | null = null;
  private port: number;
  private readonly preferredPorts = [3002, 3003, 3004, 3005, 3006, 8000, 8001, 8002];

  constructor(
    @inject(TYPES.HealthCheckService) private healthCheckService: HealthCheckService
  ) {
    this.port = parseInt(process.env.PORT || '3002', 10);
  }

  /**
   * 🔍 Verifica se uma porta está disponível
   */
  private async isPortAvailable(port: number): Promise<boolean> {
    return new Promise((resolve) => {
      const server = net.createServer();
      
      server.listen(port, () => {
        server.close(() => resolve(true));
      });
      
      server.on('error', () => {
        resolve(false);
      });
    });
  }

  /**
   * 🔍 Encontra uma porta disponível
   */
  private async findAvailablePort(): Promise<number> {
    // Primeiro, tenta a porta preferida do ambiente
    if (await this.isPortAvailable(this.port)) {
      return this.port;
    }

    console.log(`⚠️ [HealthServer] Porta ${this.port} está ocupada, procurando porta alternativa...`);

    // Procura nas portas preferidas
    for (const port of this.preferredPorts) {
      if (port !== this.port && await this.isPortAvailable(port)) {
        console.log(`✅ [HealthServer] Porta ${port} encontrada e disponível`);
        return port;
      }
    }

    // Se nenhuma porta preferida estiver disponível, tenta portas aleatórias
    for (let i = 0; i < 100; i++) {
      const randomPort = Math.floor(Math.random() * 10000) + 10000;
      if (await this.isPortAvailable(randomPort)) {
        console.log(`✅ [HealthServer] Porta aleatória ${randomPort} encontrada e disponível`);
        return randomPort;
      }
    }

    throw new Error('❌ [HealthServer] Nenhuma porta disponível encontrada');
  }

  /**
   * 🚀 Inicia o servidor de health check
   */
  async start(): Promise<void> {
    try {
      // Encontra uma porta disponível
      const availablePort = await this.findAvailablePort();
      this.port = availablePort;

      this.server = http.createServer(async (req, res) => {
        await this.handleRequest(req, res);
      });

      // Configura o servidor para escutar na porta disponível
      await new Promise<void>((resolve, reject) => {
        this.server!.listen(this.port, (error?: Error) => {
          if (error) {
            reject(error);
          } else {
            resolve();
          }
        });
      });

      console.log(`🌐 [HealthServer] Servidor iniciado na porta ${this.port}`);
      
      // Graceful shutdown
      process.on('SIGTERM', () => this.stop());
      process.on('SIGINT', () => this.stop());

    } catch (error) {
      console.error('❌ [HealthServer] Erro ao iniciar servidor:', error);
      throw error;
    }
  }

  /**
   * 🛑 Para o servidor
   */
  async stop(): Promise<void> {
    if (this.server) {
      return new Promise((resolve) => {
        this.server!.close(() => {
          console.log(`🛑 [HealthServer] Servidor parado (porta ${this.port})`);
          resolve();
        });
      });
    }
  }

  /**
   * 🔍 Obtém a porta atual do servidor
   */
  getPort(): number {
    return this.port;
  }

  /**
   * 📊 Obtém informações do servidor
   */
  getServerInfo(): { port: number; isRunning: boolean } {
    return {
      port: this.port,
      isRunning: this.server !== null
    };
  }

  /**
   * 🔄 Trata requisições HTTP
   */
  private async handleRequest(req: http.IncomingMessage, res: http.ServerResponse): Promise<void> {
    try {
      const url = req.url || '';
      const method = req.method || 'GET';

      // CORS headers
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

      if (method === 'OPTIONS') {
        res.writeHead(200);
        res.end();
        return;
      }

      // Rotas
      if (url === '/health' && method === 'GET') {
        await this.handleHealthCheck(res);
      } else if (url === '/metrics' && method === 'GET') {
        await this.handleMetrics(res);
      } else if (url === '/status' && method === 'GET') {
        await this.handleStatus(res);
      } else if (url === '/reset' && method === 'POST') {
        await this.handleReset(res);
      } else {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Not Found' }));
      }

    } catch (error) {
      console.error('❌ [HealthServer] Erro ao processar requisição:', error);
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Internal Server Error' }));
    }
  }

  /**
   * 🏥 Health check endpoint
   */
  private async handleHealthCheck(res: http.ServerResponse): Promise<void> {
    try {
      const health = await this.healthCheckService.checkHealth();
      
      const statusCode = health.status === 'healthy' ? 200 : 
                        health.status === 'degraded' ? 200 : 503;

      res.writeHead(statusCode, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(health));

    } catch (error) {
      console.error('❌ [HealthServer] Erro no health check:', error);
      res.writeHead(503, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ 
        status: 'unhealthy', 
        error: 'Health check failed' 
      }));
    }
  }

  /**
   * 📊 Metrics endpoint
   */
  private async handleMetrics(res: http.ServerResponse): Promise<void> {
    try {
      const metrics = await this.healthCheckService.getMetrics();
      
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(metrics));

    } catch (error) {
      console.error('❌ [HealthServer] Erro ao obter métricas:', error);
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Failed to get metrics' }));
    }
  }

  /**
   * 📈 Status endpoint
   */
  private async handleStatus(res: http.ServerResponse): Promise<void> {
    try {
      const health = await this.healthCheckService.checkHealth();
      const metrics = await this.healthCheckService.getMetrics();
      
      const status = {
        status: health.status,
        timestamp: health.timestamp,
        uptime: health.uptime,
        services: health.services,
        summary: {
          messagesProcessed: metrics.application.messagesProcessed,
          errors: metrics.application.errors,
          errorRate: metrics.application.errorRate,
          memoryUsage: Math.round(metrics.system.memory.heapUsed / 1024 / 1024) + 'MB'
        }
      };

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(status));

    } catch (error) {
      console.error('❌ [HealthServer] Erro ao obter status:', error);
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Failed to get status' }));
    }
  }

  /**
   * 🔄 Reset endpoint
   */
  private async handleReset(res: http.ServerResponse): Promise<void> {
    try {
      this.healthCheckService.resetStats();
      
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ message: 'Stats reset successfully' }));

    } catch (error) {
      console.error('❌ [HealthServer] Erro ao resetar estatísticas:', error);
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Failed to reset stats' }));
    }
  }
}
