/**
 * 🧪 TEST WELCOME COMMAND V2
 * 
 * Comando para testar o sistema de boas-vindas
 */

import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { ValidationPipeline } from '@/validators/ValidationPipeline';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { UnifiedWelcomeServiceV2 } from '@/services/v2/UnifiedWelcomeServiceV2';
import { GroupV2, IGroupV2 } from '@/database/models/v2';

@injectable()
export class TestWelcomeCommandV2 extends BaseCommandV2 {
  readonly name = 'testwelcome' as const;
  readonly description = 'Testa o sistema de boas-vindas';
  readonly category = 'admin' as const;
  readonly usage = '!testwelcome [status|config|simulate]';
  readonly aliases = ['testarboasvindas', 'testwelcome'];
  readonly examples = [
    '!testwelcome status',
    '!testwelcome config',
    '!testwelcome simulate'
  ];

  readonly permissions = {
    level: 'admin' as const,
    requiresGroup: true,
    requiresUserAdmin: true,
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
    @inject(TYPES.UnifiedWelcomeServiceV2) private welcomeService: UnifiedWelcomeServiceV2,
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
        command: 'testwelcome'
      });

      if (!validation.ok) {
        console.log(`❌ [TestWelcomeCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [TestWelcomeCommandV2] Validação centralizada aprovada');
      
      
      const { text, isGroup } = context;

      if (!isGroup) {
        await this.sendMessage(context, '❌ *Este comando só funciona em grupos!*');
        return;
      }

      const groupId = context.message?.key?.remoteJid;
      if (!groupId) {
        await this.sendMessage(context, '❌ *Não foi possível identificar o grupo.*');
        return;
      }

      const commandText = text?.replace('!testwelcome', '').trim() || 'status';
      await this.reactMessage(context, '🧪');

      switch (commandText) {
        case 'status':
          await this.showStatus(context, groupId);
          break;
        case 'config':
          await this.showConfig(context, groupId);
          break;
        case 'simulate':
          await this.simulateWelcome(context, groupId);
          break;
        default:
          await this.showHelp(context);
      }

    } catch (error) {
      await this.handleError(context, error, 'Erro ao testar sistema de boas-vindas');
    }
  }

  private async showStatus(context: CommandContextV2, groupId: string): Promise<void> {
    try {
      // ✅ USAR SERVIÇO UNIFICADO em vez de WelcomeConfig antigo
      const settings = await this.welcomeService.getGroupSettings(groupId);
      
      let statusMessage = '🧪 *TESTE DO SISTEMA DE BOAS-VINDAS*\n\n';
      
      if (!settings || !settings.welcomeEnabled) {
        statusMessage += '❌ *Status:* Não configurado ou inativo\n';
        statusMessage += '💡 *Para ativar:* !bemvindo on\n';
        statusMessage += '📝 *Para configurar:* !bemvindo [mensagem]\n\n';
      } else {
        statusMessage += `✅ *Status:* ${settings.welcomeEnabled ? 'Ativo' : 'Inativo'}\n`;
        statusMessage += `📝 *Mensagem:* ${settings.welcomeMessage}\n`;
        statusMessage += `🔄 *Atualizado em:* ${settings.lastUpdated.toLocaleString('pt-BR')}\n\n`;
      }

      statusMessage += '🔧 *Comandos de teste:*\n';
      statusMessage += '• !testwelcome status - Mostra status atual\n';
      statusMessage += '• !testwelcome config - Mostra configuração detalhada\n';
      statusMessage += '• !testwelcome simulate - Simula entrada de membro\n';

      await this.sendMessage(context, statusMessage);
      
    } catch (error) {
      console.error('Erro ao mostrar status:', error);
      await this.sendMessage(context, '❌ *Erro ao obter status do sistema de boas-vindas*');
    }
  }

  private async showConfig(context: CommandContextV2, groupId: string): Promise<void> {
    try {
      const welcomeConfig = await GroupV2.findOne({ groupId });
      
      let configMessage = '🔧 *CONFIGURAÇÃO DETALHADA*\n\n';
      
      if (!welcomeConfig) {
        configMessage += '❌ *Nenhuma configuração encontrada*\n\n';
        configMessage += '💡 *Para criar configuração:*\n';
        configMessage += '1. !bemvindo on (ativa o sistema)\n';
        configMessage += '2. !bemvindo [sua mensagem] (configura mensagem)\n\n';
        configMessage += '📝 *Exemplo:*\n';
        configMessage += '!bemvindo Olá [@usr], bem-vindo ao [grupo]! 🎉\n\n';
        configMessage += '🏷️ *Tags disponíveis:*\n';
        configMessage += '• [@usr] - Nome do usuário\n';
        configMessage += '• [grupo] - Nome do grupo\n';
        configMessage += '• [ndg] - Nome do grupo\n';
        configMessage += '• [membros] - Quantidade de membros\n';
      } else {
        configMessage += `📊 *Configuração ID:* ${welcomeConfig._id}\n`;
        configMessage += `🆔 *Grupo ID:* ${welcomeConfig.groupId}\n`;
        configMessage += `✅ *Status:* ${welcomeConfig.settings?.welcomeEnabled ? 'Ativo' : 'Inativo'}\n`;
        configMessage += `📝 *Mensagem:* ${welcomeConfig.messages?.welcome?.message || 'Não configurada'}\n`;
        configMessage += `📅 *Criado em:* ${welcomeConfig.createdAt.toLocaleString('pt-BR')}\n`;
        configMessage += `🔄 *Atualizado em:* ${welcomeConfig.updatedAt.toLocaleString('pt-BR')}\n\n`;
        
        configMessage += '🏷️ *Tags na mensagem:*\n';
        const tags = this.extractTags(welcomeConfig.messages?.welcome?.message || '');
        if (tags.length > 0) {
          tags.forEach(tag => {
            configMessage += `• ${tag}\n`;
          });
        } else {
          configMessage += '• Nenhuma tag encontrada\n';
        }
      }

      await this.sendMessage(context, configMessage);
      
    } catch (error) {
      console.error('Erro ao mostrar configuração:', error);
      await this.sendMessage(context, '❌ *Erro ao obter configuração do sistema de boas-vindas*');
    }
  }

  private async simulateWelcome(context: CommandContextV2, groupId: string): Promise<void> {
    try {
      const welcomeConfig = await GroupV2.findOne({ groupId });
      
      if (!welcomeConfig || !welcomeConfig.settings?.welcomeEnabled) {
        await this.sendMessage(context, 
          '❌ *Sistema de boas-vindas não configurado ou inativo*\n\n' +
          '💡 *Para ativar:* !bemvindo on\n' +
          '📝 *Para configurar:* !bemvindo [mensagem]'
        );
        return;
      }

      // Simular entrada real de membro
      const testParticipantId = context.message?.key?.participant || context.userId;
      console.log(`👋 [TestWelcomeCommandV2] Simulando entrada real de membro: ${testParticipantId}`);
      
      await this.sendMessage(context, 
        '🧪 *SIMULANDO ENTRADA DE MEMBRO*\n\n' +
        `👤 *Usuário simulado:* ${testParticipantId}\n` +
        `📝 *Mensagem que seria enviada:*\n${welcomeConfig.messages?.welcome?.message || 'Não configurada'}\n\n` +
        '⚠️ *Nota:* Esta é apenas uma simulação. A mensagem real só será enviada quando alguém realmente entrar no grupo.'
      );
      
    } catch (error) {
      console.error('Erro ao simular boas-vindas:', error);
      await this.sendMessage(context, '❌ *Erro ao simular sistema de boas-vindas*');
    }
  }

  private async showHelp(context: CommandContextV2): Promise<void> {
    await this.sendMessage(context,
      '🧪 *COMANDO DE TESTE - BOAS-VINDAS*\n\n' +
      '📋 *Uso:* !testwelcome [comando]\n\n' +
      '🔧 *Comandos disponíveis:*\n' +
      '• `status` - Mostra status atual do sistema\n' +
      '• `config` - Mostra configuração detalhada\n' +
      '• `simulate` - Simula entrada de membro\n\n' +
      '💡 *Exemplos:*\n' +
      '• !testwelcome status\n' +
      '• !testwelcome config\n' +
      '• !testwelcome simulate\n\n' +
      '🎯 *Objetivo:* Testar e diagnosticar o sistema de boas-vindas'
    );
  }

  private extractTags(message: string): string[] {
    const tagRegex = /\[([^\]]+)\]/g;
    const tags: string[] = [];
    let match;
    
    while ((match = tagRegex.exec(message)) !== null) {
      tags.push(match[1]);
    }
    
    return [...new Set(tags)]; // Remove duplicatas
  }
}
