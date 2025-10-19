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
 * 🔒 COMANDO DESATIVAR - VERSÃO REFATORADA
 * 
 * Desativa comandos para membros normais.
 * Apenas administradores podem usar comandos desativados.
 */
@injectable()
export class DesativarCommandV2 extends BaseCommandV2 {
  readonly name = 'desativar';
  readonly description = '🔒 Desativa comandos para membros normais';
  readonly category = 'admin' as const;
  readonly usage = '!desativar [on/off] [comando]';
  readonly aliases = ['disable', 'desabilitar'];
  readonly examples = [
    '!desativar',
    '!desativar on',
    '!desativar off',
    '!desativar on s',
    '!desativar off play'
  ];

  readonly permissions = {
    level: 'admin' as const,
    requiresGroup: true,
    requiresUserAdmin: true,
    requiresBotAdmin: false,
    cooldown: 0 // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 2 segundos de cooldown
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
      // 🔧 VALIDAÇÃO CENTRALIZADA COM PIPELINE
      const validation = await this.validationPipeline.validate(context, {
        group: true,
        member: true,
        admin: true,
        blacklist: true,
        command: 'desativar'
      });

      if (!validation.ok) {
        console.log(`❌ [DesativarCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [DesativarCommandV2] Validação centralizada aprovada');
      
      
      const { args, isGroup } = context;

      if (!isGroup) {
        await this.sendMessage(context, 
          '❌ *Este comando só funciona em grupos!*'
        );
        return;
      }

      // Verificar argumentos
      if (!args || args.length === 0) {
        await this.showStatus(context);
        return;
      }

      const action = (args && args[0]).toLowerCase();
      const command = (args && args[1]);

      switch (action) {
        case 'on':
          if (command) {
            await this.restrictSpecificCommand(context, command);
          } else {
            await this.activateGlobalRestriction(context);
          }
          break;

        case 'off':
          if (command) {
            await this.unrestrictSpecificCommand(context, command);
          } else {
            await this.deactivateGlobalRestriction(context);
          }
          break;

        case 'status':
          await this.showStatus(context);
          break;

        case 'help':
          await this.showHelp(context);
          break;

        default:
          await this.showHelp(context);
          break;
      }

    } catch (error) {
      await this.handleError(context, error, 'Erro ao processar comando desativar');
    }
  }

  /**
   * ➕ Adiciona usuário à blacklist
   */
  private async restrictSpecificCommand(context: CommandContextV2, command: string): Promise<void> {
    try {
      const { groupJid } = context;
      
      // Implementar controle real de comandos desabilitados
      const success = await this.activateCommandRestriction(context, command);
        
      if (success) {
        await this.reactMessage(context, '✅');
        console.log(`🔒 [DesativarCommand] Comando !${command} restrito no grupo ${groupJid}`);
      } else {
        await this.reactMessage(context, '❌');
        console.error(`❌ [DesativarCommand] Erro ao restringir comando !${command} no grupo ${groupJid}`);
      }

    } catch (error) {
      await this.reactMessage(context, '❌');
      console.error('[DesativarCommandV2] Erro ao restringir comando:', error);
    }
  }

  /**
   * ➖ Remove usuário da blacklist
   */
  private async unrestrictSpecificCommand(context: CommandContextV2, command: string): Promise<void> {
    try {
      const { groupJid } = context;
      
      // Implementar controle real de comandos desabilitados
      const success = await this.deactivateCommandRestriction(context, command);
        
      if (success) {
        await this.reactMessage(context, '✅');
        console.log(`🔓 [DesativarCommand] Comando !${command} liberado no grupo ${groupJid}`);
      } else {
        await this.reactMessage(context, '❌');
        console.error(`❌ [DesativarCommand] Erro ao liberar comando !${command} no grupo ${groupJid}`);
      }

    } catch (error) {
      await this.reactMessage(context, '❌');
      console.error('[DesativarCommandV2] Erro ao liberar comando:', error);
    }
  }

  /**
   * 🔒 Ativa restrição global
   */
  private async activateGlobalRestriction(context: CommandContextV2): Promise<void> {
    try {
      const { groupJid } = context;
      
      console.log(`🔒 [DesativarCommandV2] Ativando restrição global no grupo ${groupJid}...`);
      
      // Atualizar configurações reais do grupo
      const success = await this.groupService.updateGroupSettings(groupJid!, {
        globalRestriction: true,
        restrictedBy: context.userId,
        restrictedAt: new Date()
      });
      
      if (success) {
        await this.reactMessage(context, '✅');
        await this.sendMessage(context, 
          '🔒 *RESTRIÇÃO GLOBAL ATIVADA!*\n\n' +
          '👥 *Membros comuns:* Comandos bloqueados\n' +
          '👑 *Admins:* Sempre podem usar comandos\n' +
          '⚠️ *Atenção:* Todos os comandos estão restritos para membros normais\n\n' +
          '💡 *Para desativar:*\n' +
          '• !desativar off'
        );
        console.log(`🔒 [DesativarCommand] Restrição global ativada no grupo ${groupJid}`);
      } else {
        await this.reactMessage(context, '❌');
        await this.sendMessage(context, '❌ *Erro ao ativar restrição global!* Tente novamente.');
        console.error(`❌ [DesativarCommand] Erro ao ativar restrição global no grupo ${groupJid}`);
      }

    } catch (error) {
      await this.reactMessage(context, '❌');
      console.error('[DesativarCommandV2] Erro ao ativar restrição global:', error);
    }
  }

  /**
   * 🔓 Desativa restrição global
   */
  private async deactivateGlobalRestriction(context: CommandContextV2): Promise<void> {
    try {
      const { groupJid } = context;
      
      console.log(`🔓 [DesativarCommandV2] Desativando restrição global no grupo ${groupJid}...`);
      
      // Atualizar configurações reais do grupo
      const success = await this.groupService.updateGroupSettings(groupJid!, {
        globalRestriction: false,
        restrictedBy: null,
        restrictedAt: null
      });
      
      if (success) {
        await this.reactMessage(context, '✅');
        await this.sendMessage(context, 
          '🔓 *RESTRIÇÃO GLOBAL DESATIVADA!*\n\n' +
          '👥 *Membros comuns:* Comandos liberados\n' +
          '👑 *Admins:* Sempre podem usar comandos\n' +
          '🎉 *Todos podem usar comandos novamente!*\n\n' +
          '💡 *Para reativar:*\n' +
          '• !desativar on'
        );
        console.log(`🔓 [DesativarCommand] Restrição global desativada no grupo ${groupJid}`);
      } else {
        await this.reactMessage(context, '❌');
        await this.sendMessage(context, '❌ *Erro ao desativar restrição global!* Tente novamente.');
        console.error(`❌ [DesativarCommand] Erro ao desativar restrição global no grupo ${groupJid}`);
      }

    } catch (error) {
      await this.reactMessage(context, '❌');
      console.error('[DesativarCommandV2] Erro ao desativar restrição global:', error);
    }
  }

  /**
   * 📊 Mostra status das restrições
   */
  private async showStatus(context: CommandContextV2): Promise<void> {
    try {
      const { groupJid } = context;
      
      // Buscar status real do grupo
      const group = await this.groupService.getGroupByJid(groupJid!);
      const isGlobalDisabled = group?.settings?.globalRestriction || false;
      const disabledCommands = group?.settings?.disabledCommands || [];
      
      const status = isGlobalDisabled ? '🔒 Ativo' : '🔓 Inativo';
      const access = isGlobalDisabled ? 'Apenas administradores' : 'Todos os membros';
      
      let message = `🔒 *STATUS DAS RESTRIÇÕES*\n\n`;
      message += `• Status global: ${status}\n`;
      message += `• Acesso: ${access}\n\n`;
      
      if (disabledCommands.length > 0) {
        message += `• Comandos restritos: ${disabledCommands.length}\n`;
        message += `• Lista: ${disabledCommands.join(', ')}\n\n`;
      } else {
        message += `• Comandos restritos: Nenhum\n\n`;
      }
      
      message += `🔧 *Comandos disponíveis:*\n`;
      message += `• !desativar on - Ativa restrição global\n`;
      message += `• !desativar off - Desativa restrição global\n`;
      message += `• !desativar on <comando> - Restringe comando específico\n`;
      message += `• !desativar off <comando> - Libera comando específico\n`;
      message += `• !desativar status - Mostra status atual\n`;
      message += `• !desativar help - Mostra ajuda completa`;
      
      await this.sendMessage(context, message);

    } catch (error) {
      await this.handleError(context, error, 'Erro ao mostrar status das restrições');
    }
  }

  /**
   * 📖 Mostra ajuda do comando
   */
  private async showHelp(context: CommandContextV2): Promise<void> {
    try {
      const helpMessage = `🔒 *COMANDO DESATIVAR*\n\n` +
        `*Descrição:* Desativa comandos para membros normais\n` +
        `*Uso:* !desativar [on/off] [comando]\n\n` +
        `*Exemplos:*\n` +
        `• !desativar - Mostra status atual\n` +
        `• !desativar on - Ativa restrição global\n` +
        `• !desativar off - Desativa restrição global\n` +
        `• !desativar on s - Restringe comando !s\n` +
        `• !desativar off play - Libera comando !play\n\n` +
        `*Nota:* Apenas administradores podem usar este comando.`;

      await this.sendMessage(context, helpMessage);

    } catch (error) {
      await this.handleError(context, error, 'Erro ao mostrar ajuda');
    }
  }

  /**
   * 🔒 Ativa restrição real de comando
   */
  private async activateCommandRestriction(context: CommandContextV2, commandName: string): Promise<boolean> {
    try {
      const { groupJid } = context;
      
      // Buscar configurações atuais do grupo
      const group = await this.groupService.getGroupByJid(groupJid!);
      const currentDisabledCommands = group?.settings?.disabledCommands || [];
      
      // Verificar se o comando já está desabilitado
      if (currentDisabledCommands.includes(commandName)) {
        console.log(`⚠️ [DesativarCommandV2] Comando ${commandName} já está desabilitado`);
        return false;
      }
      
      // Adicionar comando à lista de desabilitados
      const updatedDisabledCommands = [...currentDisabledCommands, commandName];
      
      // Atualizar configurações do grupo
      const success = await this.groupService.updateGroupSettings(groupJid!, {
        disabledCommands: updatedDisabledCommands,
        updatedBy: context.userId,
        updatedAt: new Date()
      });
      
      if (success) {
        console.log(`✅ [DesativarCommandV2] Comando ${commandName} desabilitado com sucesso`);
        return true;
      } else {
        console.error(`❌ [DesativarCommandV2] Falha ao desabilitar comando ${commandName}`);
        return false;
      }
    } catch (error) {
      console.error(`❌ [DesativarCommandV2] Erro ao ativar restrição:`, error);
      return false;
    }
  }

  /**
   * 🔓 Desativa restrição real de comando
   */
  private async deactivateCommandRestriction(context: CommandContextV2, commandName: string): Promise<boolean> {
    try {
      const { groupJid } = context;
      
      // Buscar configurações atuais do grupo
      const group = await this.groupService.getGroupByJid(groupJid!);
      const currentDisabledCommands = group?.settings?.disabledCommands || [];
      
      // Verificar se o comando está desabilitado
      if (!currentDisabledCommands.includes(commandName)) {
        console.log(`⚠️ [DesativarCommandV2] Comando ${commandName} não está desabilitado`);
        return false;
      }
      
      // Remover comando da lista de desabilitados
      const updatedDisabledCommands = currentDisabledCommands.filter((cmd: string) => cmd !== commandName);
      
      // Atualizar configurações do grupo
      const success = await this.groupService.updateGroupSettings(groupJid!, {
        disabledCommands: updatedDisabledCommands,
        updatedBy: context.userId,
        updatedAt: new Date()
      });
      
      if (success) {
        console.log(`✅ [DesativarCommandV2] Comando ${commandName} habilitado com sucesso`);
        return true;
      } else {
        console.error(`❌ [DesativarCommandV2] Falha ao habilitar comando ${commandName}`);
        return false;
      }
    } catch (error) {
      console.error(`❌ [DesativarCommandV2] Erro ao desativar restrição:`, error);
      return false;
    }
  }
}