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
 * 🧪 COMANDO TESTE PERFIL - VERSÃO REFATORADA
 * 
 * Comando para testar o sistema de perfil e reações.
 */
@injectable()
export class TestPerfilCommandV2 extends BaseCommandV2 {
  readonly name = 'testeperfil';
  readonly description = 'Testa o sistema de perfil e reações';
  readonly category = 'utils' as const;
  readonly usage = '!testeperfil';
  readonly aliases = ['testprofile', 'testperfil'];
  readonly examples = ['!testeperfil'];

  readonly permissions = {
    level: 'member' as const,
    requiresGroup: false,
    requiresUserAdmin: false,
    requiresBotAdmin: false,
    cooldown: 0
  };

  

  constructor(
    @inject(TYPES.GroupServiceV2) groupService: any,
    @inject(TYPES.MemberServiceV2) memberService: any,
    @inject(TYPES.MessageServiceV2) messageService: any,
    @inject(TYPES.CommandLogServiceV2) commandLogService: any,
    @inject(TYPES.StatsServiceV2) statsService: any,
    @inject(TYPES.PerformanceMonitor) performanceMonitor: any,
    @inject(TYPES.MemberServiceV2) private memberServiceV2: MemberServiceV2,
    @inject(TYPES.ValidationPipeline) private validationPipeline: ValidationPipeline
  ) {
    super(groupService, memberService, messageService, commandLogService, statsService, performanceMonitor);
    
  }

  async execute(context: CommandContextV2): Promise<void> {
    try {
      console.log(`🧪 [TestPerfilCommand] Comando executado por ${context.senderJid}`);

      // Verificar se o usuário tem perfil
      const memberData = await this.memberServiceV2.getMember(context.senderJid || '');
      
      if (!memberData) {
        await this.sendMessage(context, '❌ Usuário não encontrado no sistema.');
        return;
      }

      let response = `🧪 *TESTE DO SISTEMA DE PERFIL*\n\n`;
      response += `👤 *Usuário:* ${memberData.pushName || 'Desconhecido'}\n`;
      response += `🆔 *ID:* ${memberData.id}\n`;
      response += `📅 *Criado:* ${memberData.createdAt ? new Date(memberData.createdAt).toLocaleDateString('pt-BR') : 'Desconhecido'}\n\n`;

      if (memberData.raw?.profile?.bio) {
        response += `📝 *Perfil:*\n${memberData.raw.profile.bio}\n\n`;
      } else {
        response += `📝 *Perfil:* Não criado ainda\n\n`;
      }

      if (memberData.profilePicUrl) {
        response += `📷 *Foto:* Sim\n\n`;
      } else {
        response += `📷 *Foto:* Não\n\n`;
      }

      response += `🎯 *Para testar reações:*\n`;
      response += `1. Crie um perfil com \`!perfil <texto>\`\n`;
      response += `2. Peça para alguém reagir com ❓ na sua mensagem\n`;
      response += `3. O perfil será enviado no privado para quem reagiu\n\n`;
      response += `✅ Sistema funcionando!`;

      await this.sendMessage(context, response);
      await this.reactMessage(context, '✅');

    } catch (error) {
      console.error('❌ [TestPerfilCommand] Erro ao executar teste:', error);
      await this.sendMessage(context, '❌ Erro ao executar teste de perfil.');
    }
  }
}
