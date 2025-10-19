import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { ValidationPipeline } from '@/validators/ValidationPipeline';
import axios from 'axios';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';

/**
 * 📊 COMANDO STATUS - VERSÃO REFATORADA
 * 
 * Verifica o status do sistema e das chaves do Gemini.
 * Sistema completo de monitoramento e diagnóstico.
 */
@injectable()
export class StatusCommandV2 extends BaseCommandV2 {
  readonly name = 'status';
  readonly description = 'Verifica o status do sistema e das chaves do Gemini';
  readonly category = 'admin' as const;
  readonly usage = '!status';
  readonly aliases = ['stats', 'sistema', 'health'];
  readonly examples = [
    '!status',
    '!stats',
    '!sistema'
  ];

  readonly permissions = {
    level: 'admin' as const,
    requiresGroup: false, // Funciona tanto em grupo quanto privado
    requiresUserAdmin: false,
    requiresBotAdmin: false,
    cooldown: 0 // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 10 segundos de cooldown
  };
  constructor(
    @inject(TYPES.GroupServiceV2) groupService: GroupServiceV2,
    @inject(TYPES.MemberServiceV2) memberService: MemberServiceV2,
    @inject(TYPES.MessageServiceV2) messageService: MessageServiceV2,
    @inject(TYPES.CommandLogServiceV2) commandLogService: CommandLogServiceV2,
    @inject(TYPES.StatsServiceV2) statsService: StatsServiceV2,
    @inject(TYPES.PerformanceMonitor) performanceMonitor: PerformanceMonitor,
    @inject(TYPES.ValidationPipeline) validationPipeline: ValidationPipeline
  ) {
    super(groupService, memberService, messageService, commandLogService, statsService, performanceMonitor);
    this.validationPipeline = validationPipeline;
  }

  private validationPipeline!: ValidationPipeline;


  async execute(context: CommandContextV2): Promise<void> {
    try {
      // 🔧 VALIDAÇÃO CENTRALIZADA COM PIPELINE
      const validation = await this.validationPipeline.validate(context, {
        group: true,
        member: true,
        admin: true,
        blacklist: true,
        command: 'status'
      });

      if (!validation.ok) {
        console.log(`❌ [StatusCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [StatusCommandV2] Validação centralizada aprovada');
      
      
      // Reação de carregamento
      await this.sendReaction(context, '🔍');

      // Verificar chaves do Gemini
      const geminiStatus = await this.checkGeminiKeys();
      
      // Verificar sistema
      const systemStatus = this.getSystemStatus();

      // Montar relatório
      const report = this.buildStatusReport(geminiStatus, systemStatus);

      await this.sendMessage(context, report);

      // Reação de sucesso
      await this.sendReaction(context, '✅');

      console.log(`📊 [StatusCommand] Status verificado por ${context.senderJid}`);

    } catch (error) {
      console.error('❌ [StatusCommand] Erro:', error);
      
      // Reação de erro
      await this.sendReaction(context, '❌');
      await this.sendError(context, 'Erro ao verificar status do sistema!');
    }
  }

  /**
   * 🔑 Verifica status das chaves do Gemini
   */
  private async checkGeminiKeys(): Promise<{
    total: number;
    working: number;
    rateLimited: number;
    errors: number;
    details: Array<{key: string, status: string, error?: string}>;
  }> {
    const keys: string[] = [];
    let i = 1;
    
    // Coletar todas as chaves
    while (process.env[`GEMINI_API_KEY_${i}`]) {
      keys.push(process.env[`GEMINI_API_KEY_${i}`] as string);
      i++;
    }
    
    if (keys.length === 0 && process.env.GEMINI_API_KEY) {
      keys.push(process.env.GEMINI_API_KEY);
    }

    const details: Array<{key: string, status: string, error?: string}> = [];
    let working = 0;
    let rateLimited = 0;
    let errors = 0;

    // Testar cada chave
    for (let i = 0; i < keys.length; i++) {
      const key = keys[i];
      const keyId = `Chave ${i + 1}`;
      
      try {
        const response = await axios.post(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${key}`,
          {
            contents: [{
              role: 'user',
              parts: [{ text: 'Teste de conectividade' }]
            }],
            generationConfig: {
              temperature: 0.1,
              maxOutputTokens: 10
            }
          },
          {
            timeout: 10000,
            headers: {
              'Content-Type': 'application/json'
            }
          }
        );

        if (response.status === 200) {
          details.push({ key: keyId, status: '✅ Funcionando' });
          working++;
        } else {
          details.push({ key: keyId, status: '⚠️ Resposta inesperada', error: `Status: ${response.status}` });
          errors++;
        }

      } catch (error: any) {
        if (error.response?.status === 429) {
          details.push({ key: keyId, status: '🚫 Rate Limited' });
          rateLimited++;
        } else if (error.response?.status === 403) {
          details.push({ key: keyId, status: '🔒 Quota Excedida' });
          rateLimited++;
        } else {
          details.push({ 
            key: keyId, 
            status: '❌ Erro', 
            error: error.message || 'Erro desconhecido' 
          });
          errors++;
        }
      }

      // Pequena pausa entre testes
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    return {
      total: keys.length,
      working,
      rateLimited,
      errors,
      details
    };
  }

  /**
   * 💻 Obtém status do sistema
   */
  private getSystemStatus(): {
    uptime: string;
    memory: string;
    nodeVersion: string;
    platform: string;
  } {
    const uptime = process.uptime();
    const hours = Math.floor(uptime / 3600);
    const minutes = Math.floor((uptime % 3600) / 60);
    
    const memoryUsage = process.memoryUsage();
    const memoryMB = Math.round(memoryUsage.heapUsed / 1024 / 1024);

    return {
      uptime: `${hours}h ${minutes}m`,
      memory: `${memoryMB}MB`,
      nodeVersion: process.version,
      platform: process.platform
    };
  }

  /**
   * 📋 Constrói relatório de status
   */
  private buildStatusReport(
    geminiStatus: any,
    systemStatus: any
  ): string {
    const healthScore = this.calculateHealthScore(geminiStatus);
    const healthEmoji = healthScore >= 80 ? '🟢' : healthScore >= 60 ? '🟡' : '🔴';
    
    let report = `📊 *STATUS DO SISTEMA* ${healthEmoji}\n\n`;
    
    // Status geral
    report += `🎯 *Status Geral:* ${healthScore >= 80 ? 'Excelente' : healthScore >= 60 ? 'Bom' : 'Crítico'}\n`;
    report += `📈 *Pontuação:* ${healthScore}/100\n\n`;
    
    // Sistema
    report += `💻 *SISTEMA:*\n`;
    report += `⏱️ Uptime: ${systemStatus.uptime}\n`;
    report += `🧠 Memória: ${systemStatus.memory}\n`;
    report += `🔧 Node.js: ${systemStatus.nodeVersion}\n`;
    report += `🖥️ Plataforma: ${systemStatus.platform}\n\n`;
    
    // Gemini
    report += `💁‍♀️ *GEMINI AI:*\n`;
    report += `🔑 Total de chaves: ${geminiStatus.total}\n`;
    report += `✅ Funcionando: ${geminiStatus.working}\n`;
    report += `🚫 Rate Limited: ${geminiStatus.rateLimited}\n`;
    report += `❌ Com erro: ${geminiStatus.errors}\n\n`;
    
    // Detalhes das chaves
    if (geminiStatus.details.length > 0) {
      report += `📋 *DETALHES DAS CHAVES:*\n`;
      geminiStatus.details.forEach((detail: any) => {
        report += `${detail.status} ${detail.key}`;
        if (detail.error) {
          report += ` (${detail.error})`;
        }
        report += `\n`;
      });
      report += `\n`;
    }
    
    // Recomendações
    report += `💡 *RECOMENDAÇÕES:*\n`;
    if (geminiStatus.working === 0) {
      report += `🚨 CRÍTICO: Nenhuma chave funcionando!\n`;
      report += `• Adicione mais chaves do Gemini\n`;
      report += `• Verifique as configurações\n`;
    } else if (geminiStatus.working < 3) {
      report += `⚠️ Baixa redundância: Apenas ${geminiStatus.working} chave(s) funcionando\n`;
      report += `• Considere adicionar mais chaves\n`;
    } else {
      report += `✅ Sistema estável com ${geminiStatus.working} chaves funcionando\n`;
    }
    
    if (geminiStatus.rateLimited > 0) {
      report += `• ${geminiStatus.rateLimited} chave(s) em rate limit - aguarde cooldown\n`;
    }
    
    report += `\n🔄 *Última verificação:* ${new Date().toLocaleString('pt-BR')}`;
    
    return report;
  }

  /**
   * 📈 Calcula pontuação de saúde do sistema
   */
  private calculateHealthScore(geminiStatus: any): number {
    if (geminiStatus.total === 0) return 0;
    
    const workingRatio = geminiStatus.working / geminiStatus.total;
    const rateLimitRatio = geminiStatus.rateLimited / geminiStatus.total;
    
    let score = workingRatio * 100;
    
    // Penalizar por rate limits
    score -= rateLimitRatio * 30;
    
    // Bonus por ter muitas chaves
    if (geminiStatus.total >= 5) score += 10;
    else if (geminiStatus.total >= 3) score += 5;
    
    return Math.max(0, Math.min(100, Math.round(score)));
  }
}
