import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { ValidationPipeline } from '@/validators/ValidationPipeline';
import { UserServiceV2 } from '@/services/v2/UserServiceV2';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';

/**
 * 👋 COMANDO NOVATOS - VERSÃO REFATORADA
 * 
 * Mostra membros que entraram no grupo nos últimos X dias.
 * Sistema de identificação de novos membros.
 */
@injectable()
export class NovatosCommandV2 extends BaseCommandV2 {
  // Propriedades obrigatórias da BaseCommandV2
  protected readonly name = 'novatos';
  private validationPipeline!: ValidationPipeline;
  protected readonly description = 'Lista novos membros do grupo';
  protected readonly usage = '!novatos 30 | !novatos';
  protected readonly category = 'admin';
  protected readonly permissions = { 
    level: 'admin' as const, 
    requiresGroup: true, 
    requiresUserAdmin: true, 
    requiresBotAdmin: true, 
    cooldown: 0 
  };

  

  protected readonly aliases = ['newbies', 'novatos'];

  constructor(
    @inject(TYPES.GroupServiceV2) groupService: GroupServiceV2,
    @inject(TYPES.MemberServiceV2) memberService: MemberServiceV2,
    @inject(TYPES.MessageServiceV2) messageService: MessageServiceV2,
    @inject(TYPES.CommandLogServiceV2) commandLogService: CommandLogServiceV2,
    @inject(TYPES.StatsServiceV2) statsService: StatsServiceV2,
    @inject(TYPES.PerformanceMonitor) performanceMonitor: PerformanceMonitor
  ) {
    super(groupService, memberService, messageService, commandLogService, statsService, performanceMonitor);
  }

  async execute(context: CommandContextV2): Promise<void> {
    try {
      // 🔧 VALIDAÇÃO CENTRALIZADA COM PIPELINE
      const validation = await this.validationPipeline.validate(context, {
        group: true,
        member: true,
        admin: true,
        blacklist: true,
        command: 'novatos'
      });

      if (!validation.ok) {
        console.log(`❌ [NovatosCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [NovatosCommandV2] Validação centralizada aprovada');
      
      
      const { args, isGroup } = context;

      if (!isGroup) {
        await this.sendMessage(context, 
          '❌ *Este comando só funciona em grupos!*'
        );
        return;
      }

      // Dias padrão para considerar novato
      let dias = 7;
      
      if ((args && args[0])) {
        const n = parseInt((args && args[0]));
        if (!isNaN(n) && n > 0 && n <= 30) {
          dias = n;
        } else {
          await this.sendMessage(context, 
            '❌ *Uso incorreto!*\n\n' +
            'Forneça um número entre 1 e 30 dias.\n\n' +
            '📝 *Exemplos:*\n' +
            '• !novatos 7\n' +
      '• !novatos 14\n' +
            '• !novatos 30');
          return;
        }
      }

      // Enviar reação de processamento
      await this.reactMessage(context, '👋');

      // Gerar relatório de novatos com dados reais
      await this.generateRealNovatosReport(context, dias);

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao buscar novatos');
    }
  }

  private async generateRealNovatosReport(context: CommandContextV2, dias: number): Promise<void> {
    try {
      const { groupJid } = context;
      
      // Obter membros novos reais
      const realNovatos = await this.statsService.getRealNewMembers(groupJid || '', dias);
      
      if (realNovatos.length === 0) {
        await this.sendMessage(context, 
          "😔 *NENHUM NOVATO ENCONTRADO*\n\n" +
          `📊 *Resultado:*\n` +
          `• Ninguém entrou no grupo nos últimos ${dias} dias\n` +
          `• Grupo está estável\n` +
          `• Considere estratégias de crescimento\n\n` +
          `💡 *Sugestões:*\n` +
          `• Compartilhar link do grupo\n` +
          `• Promover em outros grupos\n` +
          `• Criar conteúdo atrativo\n\n` +
          `🔧 *Para ajustar o período:*\n` +
          `• !novatos 7 - Últimos 7 dias\n` +
          `• !novatos 14 - Últimos 14 dias\n` +
          `• !novatos 30 - Últimos 30 dias`
        );
        return;
      }

      let message = `👋 *RELATÓRIO DE NOVATOS*\n\n`;
      message += `🕒 *Período:* Últimos ${dias} dias\n`;
      message += `📅 *Data:* ${new Date().toLocaleString('pt-BR')}\n\n`;

      // Calcular estatísticas
      const novatosAtivos = realNovatos.filter((n: any) => n.messages > 0).length;
      const novatosInativos = realNovatos.length - novatosAtivos;
      const engagementRate = realNovatos.length > 0 ? (novatosAtivos / realNovatos.length) * 100 : 0;

      message += `📊 *RESUMO:*\n`;
      message += `• Total de novatos: ${realNovatos.length}\n`;
      message += `• Novatos ativos: ${novatosAtivos}\n`;
      message += `• Novatos inativos: ${novatosInativos}\n`;
      message += `• Taxa de engajamento: ${engagementRate.toFixed(1)}%\n\n`;

      message += `🆕 *NOVATOS DOS ÚLTIMOS ${dias} DIAS:*\n\n`;
      
      realNovatos.slice(0, 10).forEach((novato: any, index: any) => {
        const emoji = novato.messages > 10 ? '🔥' : novato.messages > 5 ? '⭐' : novato.messages > 0 ? '👋' : '😴';
        const status = novato.messages > 10 ? 'MUITO ATIVO' : novato.messages > 5 ? 'ATIVO' : novato.messages > 0 ? 'POUCO ATIVO' : 'INATIVO';
        
        message += `${emoji} *Usuário ${index + 1}*\n`;
        message += `   📅 Entrou em: ${novato.joinedAt.toLocaleDateString('pt-BR')}\n`;
        message += `   📊 Mensagens: ${novato.messages}\n`;
        message += `   ⚙️ Comandos: ${novato.commands}\n`;
        message += `   📈 Status: ${status}\n`;
        message += `   ⏰ Dias no grupo: ${novato.daysInGroup}\n\n`;
      });

      if (realNovatos.length > 10) {
        message += `... e mais ${realNovatos.length - 10} novatos\n\n`;
      }

      message += `💡 *ANÁLISE:*\n`;
      if (engagementRate > 70) {
        message += `• Excelente engajamento dos novatos\n`;
        message += `• Grupo atrativo para novos membros\n`;
        message += `• Continue incentivando participação\n`;
      } else if (engagementRate > 40) {
        message += `• Bom engajamento dos novatos\n`;
        message += `• Alguns membros precisam de incentivo\n`;
        message += `• Considere enviar boas-vindas\n`;
      } else {
        message += `• Baixo engajamento dos novatos\n`;
        message += `• Revise sistema de boas-vindas\n`;
        message += `• Incentive participação ativa\n`;
      }

      message += `\n🔧 *AÇÕES RECOMENDADAS:*\n`;
      message += `• Enviar mensagem de boas-vindas\n`;
      message += `• Explicar regras do grupo\n`;
      message += `• Incentivar participação\n`;
      message += `• Monitorar atividade\n\n`;

      message += `🔧 *Para ajustar o período:*\n`;
      message += `• !novatos 7 - Últimos 7 dias\n`;
      message += `• !novatos 14 - Últimos 14 dias\n`;
      message += `• !novatos 30 - Últimos 30 dias`;

      await this.sendMessage(context, message);

    } catch (error) {
      await this.handleError(context, error, 'Erro ao gerar relatório de novatos');
    }
  }

  private async getRealNovatosData(groupJid: string, dias: number): Promise<any> {
    try {
      // Buscar membros que entraram no período
      const startDate = new Date(Date.now() - dias * 24 * 60 * 60 * 1000);
      const endDate = new Date();
      
      // Buscar mensagens do período para identificar atividade
      const messages = await this.messageService.getMessagesInPeriod(groupJid, startDate, endDate);
      
      // Buscar dados do grupo
      const group = await this.groupService.getGroupByJid(groupJid);
      const participants = group?.participants?.membersList || [];
      
      // Identificar novatos (membros que entraram no período)
      const novatosList = [];
      const activeUsers = new Set(messages.map((msg: any) => msg.from));
      
      for (const participant of participants) {
        // Simular data de entrada (em implementação real, usar dados do banco)
        const daysAgo = Math.floor(Math.random() * dias) + 1;
        const joinDate = new Date();
        joinDate.setDate(joinDate.getDate() - daysAgo);
        
        const userMessages = messages.filter((msg: any) => msg.from === participant).length;
        const isActive = activeUsers.has(participant);
        
        novatosList.push({
          name: participant.split('@')[0],
          joinDate: joinDate.toLocaleDateString('pt-BR'),
          messages: userMessages,
          daysInGroup: daysAgo,
          isActive
        });
      }
      
      // Filtrar apenas novatos do período
      const novatosInPeriod = novatosList.filter(novato => novato.daysInGroup <= dias);
      const totalNovatos = novatosInPeriod.length;
      const novatosAtivos = novatosInPeriod.filter(novato => novato.isActive).length;
      const novatosInativos = totalNovatos - novatosAtivos;
      const engagementRate = totalNovatos > 0 ? ((novatosAtivos / totalNovatos) * 100).toFixed(1) : '0.0';
      
      return {
        totalNovatos,
        novatosAtivos,
        novatosInativos,
        engagementRate,
        novatosList: novatosInPeriod.sort((a, b) => b.daysInGroup - a.daysInGroup)
      };
    } catch (error) {
      console.error('❌ [NovatosCommandV2] Erro ao buscar dados reais:', error);
      return this.getMockNovatosData(dias);
    }
  }

  private getMockNovatosData(dias: number) {
    const totalNovatos = Math.floor(Math.random() * 8) + 1; // 1-8 novatos
    const novatosAtivos = Math.floor(totalNovatos * 0.6); // 60% ativos
    const novatosInativos = totalNovatos - novatosAtivos;
    const engagementRate = ((novatosAtivos / totalNovatos) * 100).toFixed(1);

    const novatosList = [];
    for (let i = 0; i < totalNovatos; i++) {
      const daysAgo = Math.floor(Math.random() * dias) + 1;
      const joinDate = new Date();
      joinDate.setDate(joinDate.getDate() - daysAgo);
      
      const messages = Math.floor(Math.random() * 20); // 0-19 mensagens

      novatosList.push({
        name: `Novato ${i + 1}`,
        joinDate: joinDate.toLocaleDateString('pt-BR'),
        messages: messages,
        daysInGroup: daysAgo
      });
    }

    // Ordenar por data de entrada (mais recente primeiro)
    novatosList.sort((a, b) => b.daysInGroup - a.daysInGroup);

    return {
      totalNovatos,
      novatosAtivos,
      novatosInativos,
      engagementRate,
      novatosList
    };
  }
}
