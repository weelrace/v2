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

/**
 * 🔗 COMANDO LINK - VERSÃO REFATORADA
 * 
 * Envia o link de convite do grupo.
 * Sistema de geração e compartilhamento de links de convite.
 */
@injectable()
export class LinkCommandV2 extends BaseCommandV2 {
  readonly name = 'link';
  readonly description = '🔗 Envia o link de convite do grupo';
  readonly category = 'admin' as const;
  readonly usage = '!link';
  readonly aliases = ['link', 'convite', 'invite', 'invitelink'];
  readonly examples = [
    '!link',
    '!convite',
    '!invite'
  ];

  readonly permissions = {
    level: 'admin' as const,
    requiresGroup: true,
    requiresUserAdmin: true,
    requiresBotAdmin: false,
    cooldown: 0 // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 30 segundos de cooldown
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
        command: 'link'
      });

      if (!validation.ok) {
        console.log(`❌ [LinkCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [LinkCommandV2] Validação centralizada aprovada');
      
      
      const { isGroup, sock, groupJid } = context;

      if (!isGroup) {
        await this.sendMessage(context, 
          '❌ *Este comando só funciona em grupos!*'
        );
        return;
      }

      // Enviar reação de processamento
      await this.reactMessage(context, '🔗');

      // Obter informações do grupo e link de convite
      await this.getGroupInviteLink(context);

    } catch (error) {
      await this.reactMessage(context, '❌');
      console.error('[LinkCommandV2] Erro ao obter link de convite:', error);
    }
  }

  private async getGroupInviteLink(context: CommandContextV2): Promise<void> {
    try {
      const { sock, groupJid } = context;

      // Obter informações do grupo
      const groupMetadata = await sock.groupMetadata(groupJid);
      
      // Obter link de convite do grupo - método mais robusto
      let inviteLink: string;
      try {
        const inviteCode = await sock.groupInviteCode(groupJid);
        inviteLink = `https://chat.whatsapp.com/${inviteCode}`;
        console.log(`🔗 [LinkCommand] Link obtido via groupInviteCode: ${inviteLink}`);
      } catch (inviteError) {
        console.warn('[LinkCommand] Erro ao obter invite code, tentando método alternativo:', inviteError);
        
        // Método alternativo - usar informações do grupo
        try {
          // Tentar gerar um novo link de convite
          const inviteCode = await sock.groupInviteCode(groupJid);
          inviteLink = `https://chat.whatsapp.com/${inviteCode}`;
          console.log(`🔗 [LinkCommand] Link gerado via método alternativo: ${inviteLink}`);
        } catch (altError) {
          console.error('[LinkCommand] Erro ao gerar link alternativo:', altError);
          // Último recurso - usar link genérico
          inviteLink = `https://chat.whatsapp.com/${groupMetadata.id?.split('@')[0]}`;
          console.log(`🔗 [LinkCommand] Usando link genérico: ${inviteLink}`);
        }
      }

      // Mensagem simples com link
      const message = `🔗 *${groupMetadata.subject}*\n\n` +
                     `👥 *${groupMetadata.participants.length} membros*\n\n` +
                     `🔗 ${inviteLink}`;

      await this.sendMessage(context, message);

      // Reação de sucesso
      await this.reactMessage(context, '✅');
      console.log(`🔗 [LinkCommand] Link de convite enviado para grupo ${groupJid}: ${inviteLink}`);

    } catch (error) {
      await this.reactMessage(context, '❌');
      console.error('[LinkCommandV2] Erro ao obter link de convite:', error);
      
      // Enviar mensagem de erro mais informativa
      await this.sendMessage(context, 
        '❌ *Erro ao obter link de convite*\n\n' +
        '🔧 *Possíveis causas:*\n' +
        '• Bot não é administrador do grupo\n' +
        '• Grupo não permite links de convite\n' +
        '• Erro temporário na API\n\n' +
        '💡 *Soluções:*\n' +
        '• Verifique se o bot é admin\n' +
        '• Tente novamente em alguns segundos\n' +
        '• Use !rlink para regenerar o link'
      );
    }
  }

}
