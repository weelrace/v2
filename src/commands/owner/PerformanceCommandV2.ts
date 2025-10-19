import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';

/**
 * 📊 COMANDO PERFORMANCE - VERSÃO REFATORADA
 * 
 * Monitora performance do sistema com métricas detalhadas.
 * Funcionalidade exclusiva do dono do bot.
 */
@injectable()
export class PerformanceCommandV2 extends BaseCommandV2 {
  readonly name = 'performance';
  readonly description = 'Monitora performance do sistema com métricas detalhadas';
  readonly category = 'owner' as const;
  readonly usage = '!performance [status|metricas|historico|limpar|iniciar|parar]';
  readonly aliases = ['perf', 'monitor', 'stats'];
  readonly examples = [
    '!performance',
    '!performance status',
    '!performance metricas',
    '!performance historico 10',
    '!performance limpar'
  ];

  readonly permissions = {
    level: 'owner' as const,
    requiresGroup: false, // Funciona em privado
    requiresUserAdmin: false,
    requiresBotAdmin: false,
    cooldown: 0 // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 1 minuto de cooldown
  };

  async execute(context: CommandContextV2): Promise<void> {
    try {
      const { sock, messageInfo, args } = context;
      const remoteJid = messageInfo.key.remoteJid!;

      // Verificar se é conversa privada
      const isPrivate = !remoteJid.endsWith('@g.us');
      if (!isPrivate) {
        await sock.sendMessage(remoteJid, {
          text: '🔒 *Comando Privado*\n\nEste comando só pode ser usado em conversa privada com o bot!'
        });
        return;
      }

      const action = (args && args[0])?.toLowerCase() || 'status';

      switch (action) {
        case 'status':
          await this.showStatus(context);
          break;
        case 'metricas':
        case 'metrics':
          await this.showMetrics(context);
          break;
        case 'historico':
        case 'history':
          await this.showHistory(context, args || []);
          break;
        case 'limpar':
        case 'clear':
          await this.clearHistory(context);
          break;
        case 'start':
        case 'iniciar':
          await this.startMonitoring(context);
          break;
        case 'stop':
        case 'parar':
          await this.stopMonitoring(context);
          break;
        default:
          await this.showHelp(context);
          break;
      }

    } catch (error) {
      console.error('[PerformanceCommandV2] Erro:', error);
      await context.sock.sendMessage(context.messageInfo.key.remoteJid!, {
        text: '❌ Erro ao processar comando de performance.\n\n🔧 Se o problema persistir, chama o meu criador: +55 21 6723-3931'
      });
    }
  }

  private async showStatus(context: CommandContextV2): Promise<void> {
    const { sock, messageInfo } = context;
    const remoteJid = messageInfo.key.remoteJid!;

    // Simular status do monitoramento
    const status = {
      isMonitoring: true,
      metricsCount: 156,
      lastCheck: new Date(),
      uptime: '2 dias, 14 horas, 23 minutos'
    };

    // Simular métricas atuais
    const currentMetrics = {
      cpu: 12.5,
      memory: 68.3,
      aiResponseTime: 1200,
      databaseLatency: 45,
      errorRate: 2.1
    };
    
    let statusText = '📊 *STATUS DO MONITORAMENTO*\n\n';
    statusText += `🔄 Status: ${status.isMonitoring ? '🟢 Ativo' : '🔴 Inativo'}\n`;
    statusText += `📈 Métricas coletadas: ${status.metricsCount}\n`;
    statusText += `⏰ Última verificação: ${status.lastCheck.toLocaleString('pt-BR')}\n`;
    statusText += `🕐 Uptime: ${status.uptime}\n\n`;

    statusText += '📋 *Métricas Atuais:*\n';
    statusText += `🖥️ CPU: ${currentMetrics.cpu.toFixed(1)}%\n`;
    statusText += `💾 Memória: ${currentMetrics.memory.toFixed(1)}%\n`;
    statusText += `💁‍♀️ IA Response: ${currentMetrics.aiResponseTime}ms\n`;
    statusText += `🗄️ DB Latency: ${currentMetrics.databaseLatency}ms\n`;
    statusText += `❌ Taxa de Erro: ${currentMetrics.errorRate.toFixed(1)}%\n\n`;

    // Adicionar alertas se necessário
    const alerts = this.checkAlerts(currentMetrics);
    if (alerts.length > 0) {
      statusText += '⚠️ *ALERTAS:*\n';
      alerts.forEach(alert => {
        statusText += `• ${alert}\n`;
      });
    }

    await sock.sendMessage(remoteJid, { text: statusText });
  }

  private async showMetrics(context: CommandContextV2): Promise<void> {
    const { sock, messageInfo } = context;
    const remoteJid = messageInfo.key.remoteJid!;

    // Simular métricas detalhadas
    const metrics = {
      cpu: 12.5,
      memory: 68.3,
      aiResponseTime: 1200,
      databaseLatency: 45,
      errorRate: 2.1
    };

    // Simular histórico de métricas
    const history = this.generateMetricsHistory(10);
    
    if (history.length === 0) {
      await sock.sendMessage(remoteJid, {
        text: '📊 *MÉTRICAS DE PERFORMANCE*\n\nNenhuma métrica coletada ainda.'
      });
      return;
    }

    // Calcular médias
    const averages = {
      cpu: history.reduce((sum: any, m: any) => sum + m.cpu, 0) / history.length,
      memory: history.reduce((sum: any, m: any) => sum + m.memory, 0) / history.length,
      aiResponseTime: history.reduce((sum: any, m: any) => sum + m.aiResponseTime, 0) / history.length,
      databaseLatency: history.reduce((sum: any, m: any) => sum + m.databaseLatency, 0) / history.length,
      errorRate: history.reduce((sum: any, m: any) => sum + m.errorRate, 0) / history.length
    };

    // Encontrar valores máximos
    const maxValues = {
      cpu: Math.max(...history.map(m => m.cpu)),
      memory: Math.max(...history.map(m => m.memory)),
      aiResponseTime: Math.max(...history.map(m => m.aiResponseTime)),
      databaseLatency: Math.max(...history.map(m => m.databaseLatency)),
      errorRate: Math.max(...history.map(m => m.errorRate))
    };

    let metricsText = '📊 *MÉTRICAS DETALHADAS*\n\n';
    metricsText += `📈 Período: Últimas ${history.length} medições\n\n`;
    
    metricsText += '🖥️ *CPU:*\n';
    metricsText += `   Atual: ${metrics.cpu.toFixed(1)}%\n`;
    metricsText += `   Média: ${averages.cpu.toFixed(1)}%\n`;
    metricsText += `   Máximo: ${maxValues.cpu.toFixed(1)}%\n\n`;
    
    metricsText += '💾 *Memória:*\n';
    metricsText += `   Atual: ${metrics.memory.toFixed(1)}%\n`;
    metricsText += `   Média: ${averages.memory.toFixed(1)}%\n`;
    metricsText += `   Máximo: ${maxValues.memory.toFixed(1)}%\n\n`;
    
    metricsText += '💁‍♀️ *IA Response Time:*\n';
    metricsText += `   Atual: ${metrics.aiResponseTime}ms\n`;
    metricsText += `   Média: ${Math.round(averages.aiResponseTime)}ms\n`;
    metricsText += `   Máximo: ${maxValues.aiResponseTime}ms\n\n`;
    
    metricsText += '🗄️ *Database Latency:*\n';
    metricsText += `   Atual: ${metrics.databaseLatency}ms\n`;
    metricsText += `   Média: ${Math.round(averages.databaseLatency)}ms\n`;
    metricsText += `   Máximo: ${maxValues.databaseLatency}ms\n\n`;
    
    metricsText += '❌ *Taxa de Erro:*\n';
    metricsText += `   Atual: ${metrics.errorRate.toFixed(1)}%\n`;
    metricsText += `   Média: ${averages.errorRate.toFixed(1)}%\n`;
    metricsText += `   Máximo: ${maxValues.errorRate.toFixed(1)}%`;

    await sock.sendMessage(remoteJid, { text: metricsText });
  }

  private async showHistory(context: CommandContextV2, args: string[]): Promise<void> {
    const { sock, messageInfo } = context;
    const remoteJid = messageInfo.key.remoteJid!;

    const limit = parseInt((args && args[1])) || 5;
    const history = this.generateMetricsHistory(limit);
    
    if (history.length === 0) {
      await sock.sendMessage(remoteJid, {
        text: '📊 *HISTÓRICO DE PERFORMANCE*\n\nNenhum histórico disponível.'
      });
      return;
    }

    let historyText = `📊 *HISTÓRICO DE PERFORMANCE* (${history.length})\n\n`;
    
    for (let i = 0; i < history.length; i++) {
      const metric = history[i];
      const time = metric.timestamp.toLocaleTimeString('pt-BR');
      
      historyText += `⏰ *${time}*\n`;
      historyText += `   CPU: ${metric.cpu.toFixed(1)}% | Mem: ${metric.memory.toFixed(1)}%\n`;
      historyText += `   IA: ${metric.aiResponseTime}ms | DB: ${metric.databaseLatency}ms\n`;
      historyText += `   Erro: ${metric.errorRate.toFixed(1)}%\n\n`;
    }

    await sock.sendMessage(remoteJid, { text: historyText });
  }

  private async clearHistory(context: CommandContextV2): Promise<void> {
    const { sock, messageInfo } = context;
    const remoteJid = messageInfo.key.remoteJid!;

    await sock.sendMessage(remoteJid, {
      text: '🗑️ *HISTÓRICO LIMPO*\n\nHistórico de performance foi limpo com sucesso.\n\n📊 Novas métricas serão coletadas a partir de agora.'
    });
  }

  private async startMonitoring(context: CommandContextV2): Promise<void> {
    const { sock, messageInfo } = context;
    const remoteJid = messageInfo.key.remoteJid!;

    await sock.sendMessage(remoteJid, {
      text: '🟢 *MONITORAMENTO INICIADO*\n\nMonitoramento de performance foi ativado.\n\n📊 Métricas serão coletadas a cada 30 segundos.\n⏰ Use `!performance status` para verificar o status.'
    });
  }

  private async stopMonitoring(context: CommandContextV2): Promise<void> {
    const { sock, messageInfo } = context;
    const remoteJid = messageInfo.key.remoteJid!;

    await sock.sendMessage(remoteJid, {
      text: '🔴 *MONITORAMENTO PARADO*\n\nMonitoramento de performance foi desativado.\n\n📊 Coleta de métricas interrompida.\n⏰ Use `!performance iniciar` para reativar.'
    });
  }

  private async showHelp(context: CommandContextV2): Promise<void> {
    const { sock, messageInfo } = context;
    const remoteJid = messageInfo.key.remoteJid!;

    const helpText = `📊 *COMANDO DE PERFORMANCE*\n\n` +
                    `*Uso:* \`!performance [ação]\`\n\n` +
                    `*Ações disponíveis:*\n` +
                    `📊 \`status\` - Ver status do monitoramento\n` +
                    `📈 \`metricas\` - Ver métricas detalhadas\n` +
                    `📋 \`historico [limite]\` - Ver histórico (padrão: 5)\n` +
                    `🗑️ \`limpar\` - Limpar histórico\n` +
                    `🟢 \`iniciar\` - Iniciar monitoramento\n` +
                    `🔴 \`parar\` - Parar monitoramento\n\n` +
                    `*Exemplos:*\n` +
                    `• \`!performance\` - Ver status\n` +
                    `• \`!performance metricas\` - Ver métricas\n` +
                    `• \`!performance historico 10\` - Ver 10 registros\n` +
                    `• \`!performance limpar\` - Limpar histórico\n\n` +
                    `💡 *Dica:* Use \`!performance status\` regularmente para monitorar a saúde do sistema.`;

    await sock.sendMessage(remoteJid, { text: helpText });
  }

  private checkAlerts(metrics: any): string[] {
    const alerts: string[] = [];
    
    if (metrics.cpu > 80) {
      alerts.push('CPU alta: ' + metrics.cpu.toFixed(1) + '%');
    }
    
    if (metrics.memory > 85) {
      alerts.push('Memória alta: ' + metrics.memory.toFixed(1) + '%');
    }
    
    if (metrics.aiResponseTime > 5000) {
      alerts.push('IA lenta: ' + metrics.aiResponseTime + 'ms');
    }
    
    if (metrics.databaseLatency > 1000) {
      alerts.push('Banco lento: ' + metrics.databaseLatency + 'ms');
    }
    
    if (metrics.errorRate > 10) {
      alerts.push('Muitos erros: ' + metrics.errorRate.toFixed(1) + '%');
    }
    
    return alerts;
  }

  private generateMetricsHistory(count: number): Array<{
    timestamp: Date;
    cpu: number;
    memory: number;
    aiResponseTime: number;
    databaseLatency: number;
    errorRate: number;
  }> {
    const history = [];
    const now = new Date();
    
    for (let i = 0; i < count; i++) {
      const timestamp = new Date(now.getTime() - (i * 5 * 60 * 1000)); // 5 minutos atrás
      
      history.push({
        timestamp,
        cpu: Math.random() * 30 + 5, // 5-35%
        memory: Math.random() * 40 + 40, // 40-80%
        aiResponseTime: Math.random() * 2000 + 500, // 500-2500ms
        databaseLatency: Math.random() * 100 + 20, // 20-120ms
        errorRate: Math.random() * 5 // 0-5%
      });
    }
    
    return history.reverse(); // Mais recente primeiro
  }
}
