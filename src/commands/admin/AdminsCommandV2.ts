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
 * 👑 COMANDO ADMINS - VERSÃO REFATORADA
 * 
 * Lista os administradores do grupo com opção de mensagem personalizada.
 * Sistema de marcação de administradores com menções.
 */
@injectable()
export class AdminsCommandV2 extends BaseCommandV2 {
  readonly name = 'admins';
  readonly description = 'Lista os administradores do grupo';
  readonly category = 'admin' as const;
  readonly usage = '!admins [mensagem]';
  readonly aliases = ['adms', 'marcaradmins', 'administradores'];
  readonly examples = [
    '!admins',
    '!admins Reunião às 20h',
    '!adms Precisamos conversar'
  ];

  readonly permissions = {
    level: 'admin' as const,
    requiresGroup: true,
    requiresUserAdmin: true,
    requiresBotAdmin: true,
    cooldown: 0 // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 30 segundos de cooldown para evitar spam
  };

  private validationPipeline!: ValidationPipeline;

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

  async execute(context: CommandContextV2): Promise<void> {
    try {
      // 🔧 VALIDAÇÃO CENTRALIZADA COM PIPELINE
      const validation = await this.validationPipeline.validate(context, {
        group: true,
        member: true,
        admin: true,
        blacklist: true,
        command: 'admins'
      });

      if (!validation.ok) {
        console.log(`❌ [AdminsCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [AdminsCommandV2] Validação centralizada aprovada');
      
      
      // Verificar se é grupo
      if (!context.isGroup) {
        await this.sendError(context, '❌ Este comando só funciona em grupos!');
        return;
      }

      // Obter lista de administradores
      const groupMetadata = await context.sock.groupMetadata(context.chatId);
      const admins = groupMetadata.participants.filter((p: any) => p.admin).map((p: any) => p.id);
      
      if (admins.length === 0) {
        await this.sendError(context, 'Nenhum administrador encontrado no grupo.');
        return;
      }

      // Obter mensagem personalizada
      const customMessage = (context.args || []).join(' ');

      // Se há mensagem personalizada, marcar todos os admins
      if (customMessage.trim()) {
        let msg = `👑 *Administradores do grupo:*\n\n`;
        admins.forEach((jid: any, i: any) => {
          const numero = jid.split('@')[0];
          msg += `${i + 1}. @${numero}\n`;
        });
        
        msg += `\n📊 *Total:* ${admins.length} administrador(es)\n\n`;
        msg += `💬 *Mensagem:* ${customMessage}`;
        
        await this.sendMessage(context, `💁‍♀️❕ ${msg}`);
        return;
      }

      // Listagem simples - sempre marcar todos os admins
      let msg = `👑 *Administradores do grupo:*\n\n`;
      admins.forEach((jid: any, i: any) => {
        const numero = jid.split('@')[0];
        msg += `${i + 1}. @${numero}\n`;
      });
      
      msg += `\n📊 *Total:* ${admins.length} administrador(es)`;
      
      // Sempre marcar todos os administradores
      await this.sendMessage(context, msg);

      console.log(`👑 [AdminsCommand] Lista de administradores exibida para ${context.senderJid} - ${admins.length} admins encontrados`);

    } catch (error) {
      console.error('❌ [AdminsCommand] Erro ao listar administradores:', error);
      await this.sendError(context, 'Erro ao listar administradores. Tente novamente!');
    }
  }
}
