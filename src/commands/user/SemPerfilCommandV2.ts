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

@injectable()
export class SemPerfilCommandV2 extends BaseCommandV2 {
  readonly name = 'semperfil';
  readonly description = '📋 Lista pessoas que não têm perfil, Instagram ou aniversário configurados';
  readonly category = 'user' as const;
  readonly usage = '!semperfil';
  readonly aliases = ['semperfil', 'faltamperfil', 'perfilfaltando'];
  readonly examples = ['!semperfil', '!faltamperfil', '!perfilfaltando'];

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

      console.log(`📋 [SemPerfilCommand] Comando executado por ${context.senderJid} no grupo ${groupJid}`);

      await this.reactMessage(context, '📋');

      await this.sendMessage(context, 
        "📋 *ANALISANDO PERFIS...*\n\n" +
        "⏳ Verificando perfis dos membros do grupo..."
      );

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
      const message = this.buildSemPerfilMessage(categorizedProfiles, participants.length);
      
      // Enviar mensagem
      await this.sendMessage(context, message);
      
      // Reagir com ✅
      await this.reactMessage(context, '✅');

      console.log(`📋 [SemPerfilCommand] Análise concluída para ${groupJid}`);

    } catch (error) {
      console.error('❌ [SemPerfilCommand] Erro ao analisar perfis:', error);
      await this.sendError(context, 'Erro interno ao analisar perfis. Tente novamente.');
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
   * 📝 Constrói mensagem de perfis faltando
   */
  private buildSemPerfilMessage(categorized: any, totalMembers: number): string {
    let message = `📋 *ANÁLISE DE PERFIS CONCLUÍDA*\n\n`;
    message += `📊 *DETALHES DA ANÁLISE:*\n`;
    message += `• Data: ${new Date().toLocaleString('pt-BR')}\n`;
    message += `• Grupo: Ativo\n`;
    message += `• Membros analisados: ${totalMembers}\n`;
    message += `• Perfis completos: ${categorized.complete.length}\n\n`;

    // Membros sem perfil
    if (categorized.none.length > 0) {
      message += `❌ *MEMBROS SEM PERFIL (${categorized.none.length}):*\n\n`;
      for (let i = 0; i < categorized.none.length; i++) {
        const member = categorized.none[i];
        message += `• ${i + 1}. ${member.name}\n`;
      }
      message += `\n`;
    }

    // Membros com perfil incompleto
    if (categorized.incomplete.length > 0) {
      message += `⚠️ *PERFIS INCOMPLETOS (${categorized.incomplete.length}):*\n\n`;
      for (let i = 0; i < categorized.incomplete.length; i++) {
        const member = categorized.incomplete[i];
        const hasText = member.data.raw?.caption && member.data.raw.caption.trim().length > 0;
        const hasImage = member.data.raw?.hasImage && member.data.profilePicUrl;
        
        let status = '';
        if (hasText && !hasImage) status = 'Só texto';
        else if (!hasText && hasImage) status = 'Só imagem';
        
        message += `• ${i + 1}. ${member.name}: ${status}\n`;
      }
      message += `\n`;
    }

    // Estatísticas
    const completePercent = Math.round((categorized.complete.length / totalMembers) * 100);
    const incompletePercent = Math.round((categorized.incomplete.length / totalMembers) * 100);
    const nonePercent = Math.round((categorized.none.length / totalMembers) * 100);

    message += `📈 *ESTATÍSTICAS GERAIS:*\n`;
    message += `• Perfis completos: ${categorized.complete.length} (${completePercent}%)\n`;
    message += `• Perfis incompletos: ${categorized.incomplete.length} (${incompletePercent}%)\n`;
    message += `• Sem perfil: ${categorized.none.length} (${nonePercent}%)\n\n`;

    // Dicas
    message += `💡 *DICAS PARA COMPLETAR PERFIS:*\n`;
    message += `• Use !perfil para configurar seu perfil\n`;
    message += `• Use !insta para configurar seu Instagram\n`;
    message += `• Use !niver para configurar seu aniversário\n`;
    message += `• Perfis completos são mais atrativos\n\n`;

    // Comandos relacionados
    message += `🔧 *COMANDOS RELACIONADOS:*\n`;
    message += `• !perfil - Configurar perfil\n`;
    message += `• !verperfil [@usuário] - Ver perfil específico\n`;
    message += `• !listarperfis - Listar todos os perfis\n`;
    message += `• !meusdados - Ver seus dados\n\n`;

    message += `📋 *Complete seu perfil para uma melhor experiência!*`;

    return message;
  }
}
