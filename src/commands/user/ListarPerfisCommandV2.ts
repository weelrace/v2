import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { ValidationPipeline } from '@/validators/ValidationPipeline';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';

/**
 * 📋 COMANDO LISTAR PERFIS - VERSÃO REFATORADA
 * 
 * Lista todos os perfis do grupo com informações básicas.
 * Mostra quem tem perfil completo, incompleto ou sem perfil.
 */
@injectable()
export class ListarPerfisCommandV2 extends BaseCommandV2 {
  readonly name = 'listarperfis';
  readonly description = 'Lista todos os perfis do grupo';
  readonly category = 'user' as const;
  readonly usage = '!listarperfis';
  readonly aliases = ['perfis', 'listaperfis', 'perfisgrupo'];
  readonly examples = [
    '!listarperfis - Lista todos os perfis do grupo',
    '!perfis - Alias para listar perfis'
  ];

  readonly permissions = {
    level: 'member' as const,
    requiresGroup: true,
    requiresUserAdmin: false,
    requiresBotAdmin: false,
    cooldown: 0
  };

  private validationPipeline!: ValidationPipeline;

  constructor(
    @inject(TYPES.GroupServiceV2) groupService: any,
    @inject(TYPES.MemberServiceV2) memberService: any,
    @inject(TYPES.MessageServiceV2) messageService: any,
    @inject(TYPES.CommandLogServiceV2) commandLogService: any,
    @inject(TYPES.StatsServiceV2) statsService: any,
    @inject(TYPES.PerformanceMonitor) performanceMonitor: any,
    @inject(TYPES.MemberServiceV2) private memberServiceV2: MemberServiceV2,
    @inject(TYPES.ValidationPipeline) validationPipeline: ValidationPipeline
  ) {
    super(groupService, memberService, messageService, commandLogService, statsService, performanceMonitor);
    this.validationPipeline = validationPipeline;
  }

  async execute(context: CommandContextV2): Promise<void> {
    try {
      const { isGroup, groupJid, sock } = context;

      if (!isGroup) {
        await this.sendMessage(context, '❌ *Este comando só funciona em grupos!*');
        return;
      }

      console.log(`📋 [ListarPerfisCommand] Comando executado por ${context.senderJid} no grupo ${groupJid}`);

      await this.reactMessage(context, '📋');

      // Obter participantes do grupo
      const groupMeta = await sock.groupMetadata(groupJid);
      const participants = groupMeta.participants.filter((p: any) => p.admin !== 'superadmin');
      
      if (participants.length === 0) {
        await this.sendMessage(context, '❌ *Nenhum participante encontrado no grupo!*');
        return;
      }

      // Buscar dados dos membros
      const memberData = await this.getMembersData(participants);
      
      // Categorizar perfis
      const categorizedProfiles = this.categorizeProfiles(memberData);
      
      // Construir mensagem
      const message = this.buildProfilesMessage(categorizedProfiles, participants.length);
      
      // Enviar mensagem
      await this.sendMessage(context, message);
      
      // Reagir com ✅
      await this.reactMessage(context, '✅');

      console.log(`📋 [ListarPerfisCommand] Perfis listados para ${groupJid}`);

    } catch (error) {
      console.error('❌ [ListarPerfisCommand] Erro ao listar perfis:', error);
      await this.sendError(context, 'Erro interno ao listar perfis. Tente novamente.');
    }
  }

  /**
   * 🔍 Busca dados dos membros
   */
  private async getMembersData(participants: any[]): Promise<any[]> {
    const memberData = [];
    
    for (const participant of participants) {
      try {
        const data = await this.memberServiceV2.getMember(participant.id);
        memberData.push({
          id: participant.id,
          name: participant.name || participant.id.split('@')[0],
          data: data
        });
      } catch (error) {
        console.error(`Erro ao buscar dados do membro ${participant.id}:`, error);
        memberData.push({
          id: participant.id,
          name: participant.name || participant.id.split('@')[0],
          data: null
        });
      }
    }
    
    return memberData;
  }

  /**
   * 📊 Categoriza perfis
   */
  private categorizeProfiles(memberData: any[]): {
    complete: any[];
    incomplete: any[];
    none: any[];
  } {
    const complete: any[] = [];
    const incomplete: any[] = [];
    const none: any[] = [];

    for (const member of memberData) {
      if (!member.data) {
        none.push(member);
        continue;
      }

      const hasText = member.data.raw?.caption && member.data.raw.caption.trim().length > 0;
      const hasImage = member.data.raw?.hasImage && member.data.profilePicUrl;

      if (hasText && hasImage) {
        complete.push(member);
      } else if (hasText || hasImage) {
        incomplete.push(member);
      } else {
        none.push(member);
      }
    }

    return { complete, incomplete, none };
  }

  /**
   * 📝 Constrói mensagem dos perfis
   */
  private buildProfilesMessage(categorized: any, totalMembers: number): string {
    let message = `📋 *PERFIS DO GRUPO*\n\n`;
    message += `👥 **TOTAL DE MEMBROS:** ${totalMembers}\n\n`;

    // Perfis completos
    if (categorized.complete.length > 0) {
      message += `✅ **PERFIS COMPLETOS (${categorized.complete.length}):**\n`;
      for (const member of categorized.complete) {
        const name = member.name;
        const text = member.data.raw?.caption || 'Sem descrição';
        const textPreview = text.length > 30 ? text.substring(0, 30) + '...' : text;
        message += `• ${name}: "${textPreview}"\n`;
      }
      message += `\n`;
    }

    // Perfis incompletos
    if (categorized.incomplete.length > 0) {
      message += `⚠️ **PERFIS INCOMPLETOS (${categorized.incomplete.length}):**\n`;
      for (const member of categorized.incomplete) {
        const name = member.name;
        const hasText = member.data.raw?.caption && member.data.raw.caption.trim().length > 0;
        const hasImage = member.data.raw?.hasImage && member.data.profilePicUrl;
        
        let status = '';
        if (hasText && !hasImage) status = 'Só texto';
        else if (!hasText && hasImage) status = 'Só imagem';
        
        message += `• ${name}: ${status}\n`;
      }
      message += `\n`;
    }

    // Sem perfil
    if (categorized.none.length > 0) {
      message += `❌ **SEM PERFIL (${categorized.none.length}):**\n`;
      for (const member of categorized.none) {
        message += `• ${member.name}\n`;
      }
      message += `\n`;
    }

    // Estatísticas
    const completePercent = Math.round((categorized.complete.length / totalMembers) * 100);
    const incompletePercent = Math.round((categorized.incomplete.length / totalMembers) * 100);
    const nonePercent = Math.round((categorized.none.length / totalMembers) * 100);

    message += `📊 **ESTATÍSTICAS:**\n`;
    message += `• Completos: ${completePercent}%\n`;
    message += `• Incompletos: ${incompletePercent}%\n`;
    message += `• Sem perfil: ${nonePercent}%\n\n`;

    // Comandos relacionados
    message += `💡 **COMANDOS RELACIONADOS:**\n`;
    message += `• !perfil - Criar/atualizar seu perfil\n`;
    message += `• !verperfil [@usuário] - Ver perfil específico\n`;
    message += `• !semperfil - Ver quem não tem perfil\n`;

    return message;
  }
}
