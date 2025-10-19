import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { inject, injectable } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
import { ValidationPipeline } from '@/validators/ValidationPipeline';

/**
 * 📊 COMANDO PERFIL STATS - VERSÃO REFATORADA
 * 
 * Mostra estatísticas detalhadas do perfil do usuário.
 * Sistema de análise de dados e métricas do perfil.
 */
@injectable()
export class PerfilStatsCommandV2 extends BaseCommandV2 {
  readonly name = 'perfilstats';
  readonly description = 'Mostra estatísticas detalhadas do seu perfil';
  readonly category = 'misc' as const;
  readonly usage = '!perfilstats';
  readonly aliases = ['perfilstat', 'statsperfil', 'mystats'];
  readonly examples = [
    '!perfilstats',
    '!mystats'
  ];

  readonly permissions = {
    level: 'member' as const,
    requiresGroup: false,
    requiresUserAdmin: false,
    requiresBotAdmin: false,
    cooldown: 0 // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 1 minuto de cooldown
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

  private validationPipeline: ValidationPipeline;


  async execute(context: CommandContextV2): Promise<void> {
    try {
      // 🔧 VALIDAÇÃO CENTRALIZADA COM PIPELINE
      const validation = await this.validationPipeline.validate(context, {
        group: true,
        member: true,
        admin: true,
        blacklist: true,
        command: 'perfilstatscommandv2'
      });

      if (!validation.ok) {
        console.log(`❌ [PerfilStatsCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [PerfilStatsCommandV2] Validação centralizada aprovada');
      // Enviar reação de processamento
      await this.reactMessage(context, '📊');

      // Simular análise de perfil
      await this.sendMessage(context, 
        "📊 *ANALISANDO PERFIL...*\n\n" +
        "⏳ Coletando dados e estatísticas..."
      );

      // Simular processamento
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Obter dados reais de estatísticas
      const stats = await this.getRealProfileStats(context);

      // Enviar estatísticas
      await this.sendMessage(context, 
        "📊 *ESTATÍSTICAS DO PERFIL*\n\n" +
        `👤 *Nome:* ${stats.name}\n` +
        `📅 *Membro desde:* ${stats.memberSince}\n` +
        `💬 *Mensagens enviadas:* ${stats.messagesSent}\n` +
        `🎯 *Comandos usados:* ${stats.commandsUsed}\n` +
        `⭐ *Nível de atividade:* ${stats.activityLevel}\n` +
        `🏆 *Ranking:* ${stats.ranking}\n` +
        `📈 *Progresso:* ${stats.progress}\n\n` +
        `🎮 *Estatísticas de Jogos:*\n` +
        `• Roleta Russa: ${stats.games.roletarussa}\n` +
        `• Pedra, Papel, Tesoura: ${stats.games.ppp}\n` +
        `• A Verdade ou Desafio: ${stats.games.avd}\n\n` +
        `💡 *Dica:* Continue usando o bot para aumentar suas estatísticas!`
      );

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao gerar estatísticas do perfil');
    }
  }

  private async getRealProfileStats(context: CommandContextV2): Promise<any> {
    try {
      const { senderJid, groupJid, message } = context;
      
      // Obter nome do usuário
      const pushName = message?.pushName || senderJid?.split('@')[0] || 'Usuário';
      const name = pushName || senderJid?.split('@')[0] || 'Usuário';
      
      // ✅ IMPLEMENTAÇÃO REAL COM DADOS DO BANCO
      const { MemberV2, MessageV2 } = await import('@/database/models/v2');
      const { GroupMemberV2 } = await import('@/database/models/v2/GroupMemberV2Schema');
      
      // Buscar dados reais do usuário
      const member = await MemberV2.findOne({ id: senderJid });
      const groupMember = await GroupMemberV2.findOne({ 
        groupId: groupJid, 
        userId: senderJid 
      });
      
      // Buscar estatísticas reais de mensagens
      const messageStats = await MessageV2.aggregate([
        { $match: { from: senderJid, groupId: groupJid } },
        { $group: {
          _id: null,
          totalMessages: { $sum: 1 },
          totalCommands: { $sum: { $cond: [{ $eq: ['$isCommand', true] }, 1, 0] } },
          totalStickers: { $sum: { $cond: [{ $eq: ['$type', 'sticker'] }, 1, 0] } },
          totalMedia: { $sum: { $cond: [{ $in: ['$type', ['image', 'video', 'audio']] }, 1, 0] } }
        }}
      ]);
      
      // Buscar atividade dos últimos 7 dias
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      const recentActivity = await MessageV2.aggregate([
        { $match: { 
          from: senderJid, 
          groupId: groupJid, 
          timestamp: { $gte: sevenDaysAgo } 
        }},
        { $group: {
          _id: null,
          messages7dias: { $sum: 1 },
          commands7dias: { $sum: { $cond: [{ $eq: ['$isCommand', true] }, 1, 0] } }
        }}
      ]);
      
      // Processar dados reais
      const stats = messageStats[0] || { totalMessages: 0, totalCommands: 0, totalStickers: 0, totalMedia: 0 };
      const recent = recentActivity[0] || { messages7dias: 0, commands7dias: 0 };
      
      const messagesSent = stats.totalMessages || 0;
      const commandsUsed = stats.totalCommands || 0;
      
      // Determinar nível de atividade baseado nas estatísticas reais
      let activityLevel = 'Baixo';
      let ranking = 'Novato';
      let progress = '25%';
      
      if (messagesSent > 5000) {
        activityLevel = 'Muito Alto';
        ranking = 'Expert';
        progress = '100%';
      } else if (messagesSent > 3000) {
        activityLevel = 'Alto';
        ranking = 'Avançado';
        progress = '75%';
      } else if (messagesSent > 1500) {
        activityLevel = 'Médio';
        ranking = 'Intermediário';
        progress = '50%';
      }
      
      // Calcular data de membro desde (dados reais)
      const memberSince = groupMember?.joinedAt || member?.createdAt || new Date();
      const daysSinceJoin = Math.floor((Date.now() - memberSince.getTime()) / (1000 * 60 * 60 * 24));
      
      // Buscar estatísticas reais de jogos
      const gameStats = await MessageV2.aggregate([
        { $match: { from: senderJid, groupId: groupJid, isCommand: true } },
        { $group: {
          _id: '$commandName',
          count: { $sum: 1 }
        }},
        { $match: { _id: { $in: ['roletarussa', 'ppp', 'avd'] } }}
      ]);
      
      const games = {
        roletarussa: gameStats.find(g => g._id === 'roletarussa')?.count || 0,
        ppp: gameStats.find(g => g._id === 'ppp')?.count || 0,
        avd: gameStats.find(g => g._id === 'avd')?.count || 0
      };

      return {
        name,
        memberSince: memberSince.toLocaleDateString('pt-BR'),
        messagesSent,
        commandsUsed,
        activityLevel,
        ranking,
        progress,
        games
      };
    } catch (error) {
      console.error('[PerfilStatsCommandV2] Erro ao obter estatísticas reais:', error);
      
      // Fallback para dados padrão
      return {
        name: 'Usuário',
        memberSince: new Date().toLocaleDateString('pt-BR'),
        messagesSent: 0,
        commandsUsed: 0,
        activityLevel: 'Baixo',
        ranking: 'Novato',
        progress: '0%',
        games: {
          roletarussa: 0,
          ppp: 0,
          avd: 0
        }
      };
    }
  }

  private getRandomDate(): string {
    const start = new Date(2024, 0, 1);
    const end = new Date();
    const randomDate = new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
    return randomDate.toLocaleDateString('pt-BR');
  }
}
