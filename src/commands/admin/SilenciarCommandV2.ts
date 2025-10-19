import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { ValidationPipeline } from '@/validators/ValidationPipeline';
import { AdminUtils } from '@/utils/AdminUtils';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';

/**
 * 🔇 COMANDO SILENCIAR - VERSÃO REFATORADA
 * 
 * Fecha o grupo com funcionalidades inteligentes.
 * Sistema de controle de acesso e silenciamento.
 */
@injectable()
export class SilenciarCommandV2 extends BaseCommandV2 {
  readonly name = 'silenciar';
  readonly description = 'Silencia o grupo com funcionalidades inteligentes. Apenas administradores podem enviar mensagens quando o grupo está silenciado.';
  readonly category = 'admin' as const;
  readonly usage = '!silenciar [motivo] | !silenciar temporario [tempo] | !silenciar manutencao';
  readonly aliases = ['fechar', 'silencio', 'fechargrupo', 'lock'];
  readonly examples = [
    '!silenciar',
    '!silenciar Manutenção do sistema',
    '!silenciar temporario 30',
    '!silenciar manutencao'
  ];

  readonly permissions = {
    level: 'admin' as const,
    requiresGroup: true,
    requiresUserAdmin: true,
    requiresBotAdmin: true, // Bot precisa ser admin para executar a ação
    cooldown: 0 // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE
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
        command: 'silenciar'
      });

      if (!validation.ok) {
        console.log(`❌ [SilenciarCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [SilenciarCommandV2] Validação centralizada aprovada');
      
      
      const { isGroup, sock, groupJid, senderJid } = context;

      if (!isGroup) {
        await this.sendMessage(context, '❌ Este comando só pode ser usado em grupos.');
        return;
      }

      // As verificações de admin já são feitas pelo sistema de permissões
      // Não precisamos verificar novamente aqui

      // Enviar reação de processamento
      await this.reactMessage(context, '🔇');

      // Executar ação real: fechar grupo via API do WhatsApp
      // Usando a implementação correta baseada no código fornecido
      await this.handleGroupToggle(context.sock, context.groupJid || context.chatId || '', context.senderJid || '', true);
      
      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      console.error('Erro no comando fechar:', error);
      await this.reactMessage(context, '❌');
      await this.sendMessage(context, '❌ Erro ao fechar o grupo. Verifique se sou administrador.');
    }
  }

  /**
   * Função auxiliar para alterar configurações do grupo
   * Baseada na implementação fornecida pelo usuário
   */
  private async handleGroupToggle(sock: any, jid: string, requester: string, close: boolean): Promise<void> {
    try {
      const meta = await sock.groupMetadata(jid);
      const isAdmin = meta.participants.some(
        (p: any) => p.id === requester && (p.admin === 'admin' || p.admin === 'superadmin')
      );

      if (!isAdmin) {
        await sock.sendMessage(jid, { text: '❌ Só administradores podem usar este comando.' });
        return;
      }

      // Usar a API correta do Baileys para alterar configurações do grupo
      // Esta é a implementação correta baseada na versão atual
      await sock.groupSettingUpdate(jid, close ? 'announcement' : 'not_announcement');
      
      // Usar apenas reações, sem mensagens
      // Reação será enviada pelo método principal
    } catch (err) {
      await sock.sendMessage(jid, { text: 'Erro: preciso ser administrador do grupo!' });
    }
  }

}
