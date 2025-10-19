import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { ValidationPipeline } from '@/validators/ValidationPipeline';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';

@injectable()
export class MeusDadosCommandV2 extends BaseCommandV2 {
  readonly name = 'meusdados';
  readonly description = '📊 Mostra seus dados pessoais e estatísticas no grupo';
  readonly category = 'user' as const;
  readonly usage = '!meusdados';
  readonly aliases = ['dados', 'mydata', 'minhasinfo'];
  readonly examples = ['!meusdados'];

  readonly permissions = {
    level: 'member' as const,
    requiresGroup: true,
    requiresUserAdmin: false,
    requiresBotAdmin: false,
    cooldown: 0 // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE
  };

  

  constructor(
    @inject(TYPES.GroupServiceV2) groupService: GroupServiceV2,
    @inject(TYPES.MemberServiceV2) memberService: MemberServiceV2,
    @inject(TYPES.MessageServiceV2) messageService: MessageServiceV2,
    @inject(TYPES.CommandLogServiceV2) commandLogService: CommandLogServiceV2,
    @inject(TYPES.StatsServiceV2) statsService: StatsServiceV2,
    @inject(TYPES.PerformanceMonitor) performanceMonitor: PerformanceMonitor,
    @inject(TYPES.ValidationPipeline) private validationPipeline: ValidationPipeline
  ) {
    super(groupService, memberService, messageService, commandLogService, statsService, performanceMonitor);
    
  }

  async execute(context: CommandContextV2): Promise<void> {
    try {
      const { isGroup, senderJid, groupJid, sock, message } = context;

      if (!isGroup) {
        await this.sendMessage(context, '❌ *Este comando só funciona em grupos!*');
        return;
      }

      await this.reactMessage(context, '📊');

      await this.sendMessage(context, 
        "📊 *SEUS DADOS PESSOAIS*\n\n" +
        "⏳ Coletando informações..."
      );

      console.log(`📊 [MeusDadosCommandV2] Coletando dados reais do usuário ${senderJid} no grupo ${groupJid}...`);

      // Obter informações do grupo
      const groupMeta = await sock.groupMetadata(groupJid);
      const userInGroup = groupMeta.participants.find((p: any) => p.id === senderJid);
      
      // Dados básicos
      const pushName = message?.pushName || senderJid?.split('@')[0] || 'Usuário';
      const nome = pushName || senderJid?.split('@')[0] || 'Usuário';
      const userId = senderJid?.split('@')[0] || 'unknown';
      const isAdmin = userInGroup?.admin === 'admin' || userInGroup?.admin === 'superadmin';
      
      // Obter dados reais do usuário
      const userData = await this.getUserRealData(senderJid ?? '', groupJid ?? '');
      
      const {
        totalMessages,
        totalCommands,
        totalStickers,
        totalMedia,
        totalEmojis,
        diasMembro,
        membroDesde,
        comandoFavorito,
        horarioAtivo,
        rankingGeral,
        rankingMensagens,
        rankingComandos,
        mensagens7dias,
        comandos7dias,
        stickers7dias,
        status,
        totalMembers
      } = userData;
      

      await this.sendMessage(context, 
        `📊 *DADOS PESSOAIS - ${nome}*\n\n` +
        "👤 *INFORMAÇÕES BÁSICAS:*\n" +
        `• Nome: ${nome}\n` +
        `• ID: ${userId}\n` +
        `• Membro desde: ${membroDesde.toLocaleDateString('pt-BR')} (${diasMembro} dias)\n` +
        `• Status: ${isAdmin ? '👑 Administrador' : '👤 Membro'}\n\n` +
        
        "📈 *ESTATÍSTICAS NO GRUPO:*\n" +
        `• Mensagens: ${totalMessages.toLocaleString()}\n` +
        `• Comandos: ${totalCommands.toLocaleString()}\n` +
        `• Stickers: ${totalStickers.toLocaleString()}\n` +
        `• Mídias: ${totalMedia.toLocaleString()}\n\n` +
        
        "🎯 *ATIVIDADE RECENTE (7 dias):*\n" +
        `• Mensagens: ${mensagens7dias.toLocaleString()}\n` +
        `• Comandos: ${comandos7dias.toLocaleString()}\n` +
        `• Média diária: ${Math.floor(mensagens7dias / 7)} mensagens\n\n` +
        
        "🏆 *RANKING NO GRUPO:*\n" +
        `• Posição: #${rankingGeral} de ${userData.totalMembers}\n` +
        `• Comando favorito: !${comandoFavorito}\n` +
        `• Horário ativo: ${horarioAtivo}\n` +
        `• Status: ${status}\n\n` +
        
        `⏰ *Atualizado:* ${new Date().toLocaleString('pt-BR')}`
      );

      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao exibir dados pessoais');
    }
  }

  private async getUserRealData(senderJid: string, groupJid: string): Promise<any> {
    try {
      // ✅ DADOS REAIS DO BANCO - OTIMIZADO
      const { MemberV2, MessageV2 } = await import('@/database/models/v2');
      const { GroupMemberV2 } = await import('@/database/models/v2/GroupMemberV2Schema');
      
      // Executar consultas em paralelo para melhor performance
      const [member, groupMember, messageStats, recentActivity, favoriteCommand, hourlyActivity, groupRanking, totalMembersActive, totalMembersAll] = await Promise.all([
        MemberV2.findOne({ id: senderJid }),
        GroupMemberV2.findOne({ groupId: groupJid, userId: senderJid }),
        
        // Estatísticas gerais - OTIMIZADO com índices
        MessageV2.aggregate([
          { $match: { from: senderJid, to: groupJid } },
          { $group: {
            _id: null,
            totalMessages: { $sum: 1 },
            totalCommands: { $sum: { $cond: [{ $eq: ['$isCommand', true] }, 1, 0] } },
            totalStickers: { $sum: { $cond: [{ $eq: ['$type', 'sticker'] }, 1, 0] } },
            totalMedia: { $sum: { $cond: [{ $in: ['$type', ['image', 'video', 'audio']] }, 1, 0] } }
          }},
          { $limit: 1 }
        ]),
        
        // Atividade dos últimos 7 dias - OTIMIZADO
        MessageV2.aggregate([
          { $match: { 
            from: senderJid, 
            to: groupJid,
            timestamp: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } 
          }},
          { $group: {
            _id: null,
            mensagens7dias: { $sum: 1 },
            comandos7dias: { $sum: { $cond: [{ $eq: ['$isCommand', true] }, 1, 0] } }
          }},
          { $limit: 1 }
        ]),
        
        // Comando favorito
        MessageV2.aggregate([
          { $match: { from: senderJid, to: groupJid, isCommand: true } },
          { $group: { _id: '$commandName', count: { $sum: 1 } } },
          { $sort: { count: -1 } },
          { $limit: 1 }
        ]),
        
        // Horário mais ativo
        MessageV2.aggregate([
          { $match: { from: senderJid, to: groupJid } },
          { $group: {
            _id: { $hour: '$timestamp' },
            count: { $sum: 1 }
          }},
          { $sort: { count: -1 } },
          { $limit: 1 }
        ]),
        
        // Ranking no grupo - CORRIGIDO: Considerar apenas membros ativos
        MessageV2.aggregate([
          { $match: { 
            to: groupJid,
            timestamp: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } // Últimos 30 dias
          }},
          { $group: {
            _id: '$from',
            messageCount: { $sum: 1 }
          }},
          { $sort: { messageCount: -1 } }
        ]),
        
        // Total de membros ativos - CORRIGIDO: Usar groupJid em vez de groupId
        GroupMemberV2.countDocuments({ groupJid: groupJid, isActive: true }),
        
        // Total de membros no grupo (incluindo inativos)
        GroupMemberV2.countDocuments({ groupJid: groupJid })
      ]);
      
      // 🔧 CORREÇÃO: Processar dados com validação adicional
      const stats = messageStats[0] || { totalMessages: 0, totalCommands: 0, totalStickers: 0, totalMedia: 0 };
      const recent = recentActivity[0] || { mensagens7dias: 0, comandos7dias: 0 };
      
      // Validação: garantir que dados recentes não sejam maiores que totais
      if (recent.mensagens7dias > stats.totalMessages) {
        recent.mensagens7dias = stats.totalMessages;
      }
      if (recent.comandos7dias > stats.totalCommands) {
        recent.comandos7dias = stats.totalCommands;
      }
      
      const membroDesde = groupMember?.joinedAt || member?.createdAt || new Date();
      const diasMembro = Math.floor((Date.now() - membroDesde.getTime()) / (1000 * 60 * 60 * 24));
      
      // 🔧 CORREÇÃO: Melhorar cálculo do horário ativo com mais precisão
      const horaMaisAtiva = hourlyActivity[0]?._id || 12;
      const proximaHora = (horaMaisAtiva + 1) % 24;
      const horarioAtivo = `${horaMaisAtiva.toString().padStart(2, '0')}:00-${proximaHora.toString().padStart(2, '0')}:00`;
      
      // 🔧 CORREÇÃO: Melhorar cálculo do ranking com validação
      const userRanking = groupRanking.findIndex(rank => rank._id === senderJid) + 1;
      const totalMembers = totalMembersActive || totalMembersAll || 1;
      const rankingFinal = userRanking > 0 ? userRanking : totalMembers;
      
      // 🔧 CORREÇÃO: Status baseado em mensagens + comandos para maior precisão
      const totalActivity = stats.totalMessages + (stats.totalCommands * 2); // Comandos valem mais
      const status = totalActivity > 1500 ? 'Ativo' : 
                    totalActivity > 800 ? 'Regular' : 'Iniciante';
      
      // Debug log para verificar cálculos
      console.log(`📊 [MeusDadosCommandV2] Dados calculados:`, {
        totalMessages: stats.totalMessages,
        totalCommands: stats.totalCommands,
        totalActivity,
        status,
        ranking: rankingFinal,
        totalMembers,
        horarioAtivo
      });

      return {
        totalMessages: stats.totalMessages || 0,
        totalCommands: stats.totalCommands || 0,
        totalStickers: stats.totalStickers || 0,
        totalMedia: stats.totalMedia || 0,
        diasMembro,
        membroDesde,
        comandoFavorito: favoriteCommand[0]?._id || 'menu',
        horarioAtivo,
        rankingGeral: rankingFinal,
        mensagens7dias: recent.mensagens7dias || 0,
        comandos7dias: recent.comandos7dias || 0,
        stickers7dias: 0, // Simplificado
        status,
        totalMembers: totalMembers
      };
    } catch (error) {
      console.error('[MeusDadosCommandV2] Erro ao obter dados:', error);
      
      // Dados padrão em caso de erro
      return {
        totalMessages: 0,
        totalCommands: 0,
        totalStickers: 0,
        totalMedia: 0,
        diasMembro: 1,
        membroDesde: new Date(),
        comandoFavorito: 'menu',
        horarioAtivo: '12:00-14:00',
        rankingGeral: 1,
        mensagens7dias: 0,
        comandos7dias: 0,
        stickers7dias: 0,
        status: 'Iniciante',
        totalMembers: 1
      };
    }
  }
}
