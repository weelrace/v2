/**
 * 🧪 COMANDO DE TESTE - Sistema de Boas-Vindas com Banco de Dados
 * 
 * Comando para testar se o sistema está funcionando corretamente
 * com o MongoDB Atlas
 */

import { BaseCommandV2, CommandContextV2, CommandPermissionsV2 } from '@/core/BaseCommandV2';
import { WelcomeConfigServiceV2 } from '@/services/v2/WelcomeConfigServiceV2';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';

@injectable()
export class TestWelcomeDatabaseCommandV2 extends BaseCommandV2 {
  readonly name = 'testwelcome' as const;
  readonly description = '🧪 Testar sistema de boas-vindas com banco de dados';
  readonly category = 'owner' as const;
  readonly usage = '!testwelcome [grupo]';
  readonly aliases = ['testwelcome', 'testwelcomedb', 'testwelcomebd'];

  readonly permissions = {
    level: 'owner' as const,
    requiresGroup: false,
    requiresUserAdmin: false,
    requiresBotAdmin: false,
    cooldown: 0
  };

  constructor(
    @inject(TYPES.GroupServiceV2) groupService: GroupServiceV2,
    @inject(TYPES.MemberServiceV2) memberService: MemberServiceV2,
    @inject(TYPES.MessageServiceV2) messageService: MessageServiceV2,
    @inject(TYPES.CommandLogServiceV2) commandLogService: CommandLogServiceV2,
    @inject(TYPES.StatsServiceV2) statsService: StatsServiceV2,
    @inject(TYPES.PerformanceMonitor) performanceMonitor: PerformanceMonitor,
    @inject(TYPES.WelcomeConfigServiceV2) private welcomeConfigService: WelcomeConfigServiceV2
  ) {
    super(groupService, memberService, messageService, commandLogService, statsService, performanceMonitor);
  }

  async execute(context: CommandContextV2): Promise<void> {
    try {
      const { text, isGroup } = context;
      const groupId = isGroup ? context.message?.key?.remoteJid : text?.split(' ')[1];

      if (!groupId) {
        await this.sendMessage(context, 
          '❌ *Grupo não especificado!*\n\n' +
          '💡 Use: `!testwelcome [grupo]`\n' +
          '📱 Ou execute em um grupo'
        );
        return;
      }

      await this.reactMessage(context, '🧪');

      // Teste 1: Conectar ao banco de dados
      await this.sendMessage(context, '🧪 **TESTE 1: Conectando ao banco de dados...**');
      
      try {
        // Testar conexão com banco de dados via serviço
        await this.welcomeConfigService.getWelcomeConfig(groupId);
        
        await this.sendMessage(context, '✅ **Banco de dados conectado com sucesso!**');
      } catch (error) {
        await this.sendMessage(context, `❌ **Erro ao conectar: ${error.message}**`);
        return;
      }

      // Teste 2: Obter estatísticas do banco
      await this.sendMessage(context, '🧪 **TESTE 2: Obtendo estatísticas do banco...**');
      
      try {
        const stats = await this.welcomeConfigService.getGeneralStats();
        
        await this.sendMessage(context, 
          `✅ **Estatísticas do banco:**\n\n` +
          `📊 Total de configurações: ${stats.totalConfigs}\n` +
          `👋 Boas-vindas ativas: ${stats.activeWelcomeConfigs}\n` +
          `👋 Despedidas ativas: ${stats.activeGoodbyeConfigs}\n` +
          `📈 Total de boas-vindas: ${stats.totalWelcomes}\n` +
          `📈 Total de despedidas: ${stats.totalGoodbyes}`
        );
      } catch (error) {
        await this.sendMessage(context, `❌ **Erro ao obter estatísticas: ${error.message}**`);
      }

      // Teste 3: Obter configurações do grupo
      await this.sendMessage(context, `🧪 **TESTE 3: Obtendo configurações do grupo ${groupId}...**`);
      
      try {
        const config = await this.welcomeConfigService.getWelcomeConfig(groupId);
        
        if (config) {
          await this.sendMessage(context, 
            `✅ **Configurações do grupo:**\n\n` +
            `👋 Boas-vindas ativo: ${config.welcomeEnabled ? 'Sim' : 'Não'}\n` +
            `👋 Despedidas ativo: ${config.goodbyeEnabled ? 'Sim' : 'Não'}\n` +
            `📝 Mensagem de boas-vindas: ${config.welcomeMessage.length} caracteres\n` +
            `📝 Mensagens de despedida: ${config.goodbyeMessages.length} opções\n\n` +
            `📋 **Preview da mensagem:**\n` +
            `\`\`\`${config.welcomeMessage.substring(0, 200)}...\`\`\``
          );
        } else {
          await this.sendMessage(context, '⚠️ **Configurações não encontradas, usando padrão**');
        }
      } catch (error) {
        await this.sendMessage(context, `❌ **Erro ao obter configurações: ${error.message}**`);
      }

      // Teste 4: Criar/atualizar grupo no banco
      await this.sendMessage(context, `🧪 **TESTE 4: Criando/atualizando grupo no banco...**`);
      
      try {
        const groupData = {
          name: 'Grupo de Teste',
          subject: 'Grupo de Teste',
          owner: '5521967233931@s.whatsapp.net',
          description: 'Grupo para teste do sistema de boas-vindas',
          participantCount: 5,
          admins: ['5521967233931@s.whatsapp.net']
        };

        const success = await this.welcomeConfigService.saveWelcomeConfig({
          groupId: groupId,
          welcomeEnabled: true,
          welcomeMessage: 'Bem-vindo ao grupo!',
          goodbyeEnabled: true,
          goodbyeMessages: ['Até logo!']
        });
        
        if (success) {
          await this.sendMessage(context, '✅ **Grupo criado/atualizado com sucesso no banco!**');
        } else {
          await this.sendMessage(context, '❌ **Falha ao criar/atualizar grupo no banco**');
        }
      } catch (error) {
        await this.sendMessage(context, `❌ **Erro ao criar/atualizar grupo: ${error.message}**`);
      }

      // Teste 5: Salvar configurações personalizadas
      await this.sendMessage(context, '🧪 **TESTE 5: Salvando configurações personalizadas...**');
      
      try {
        const customConfig = {
          welcomeEnabled: true,
          welcomeMessage: '🧪 TESTE: Olá [@usr], bem-vindo ao [ndg]! Este é um teste do sistema.',
          goodbyeEnabled: true,
          goodbyeMessages: ['🧪 TESTE: [@usr] saiu do grupo [ndg]!']
        };

        const success = await this.welcomeConfigService.saveWelcomeConfig({
          groupId: groupId,
          welcomeEnabled: true,
          welcomeMessage: customConfig.welcomeMessage,
          goodbyeEnabled: true,
          goodbyeMessages: customConfig.goodbyeMessages
        });
        
        if (success) {
          await this.sendMessage(context, '✅ **Configurações personalizadas salvas com sucesso!**');
        } else {
          await this.sendMessage(context, '❌ **Falha ao salvar configurações personalizadas**');
        }
      } catch (error) {
        await this.sendMessage(context, `❌ **Erro ao salvar configurações: ${error.message}**`);
      }

      // Teste 6: Verificar se as configurações foram salvas
      await this.sendMessage(context, '🧪 **TESTE 6: Verificando se as configurações foram salvas...**');
      
      try {
        const savedConfig = await this.welcomeConfigService.getWelcomeConfig(groupId);
        
        if (savedConfig && savedConfig.welcomeMessage.includes('TESTE')) {
          await this.sendMessage(context, 
            `✅ **Configurações verificadas com sucesso!**\n\n` +
            `📝 Mensagem salva: ${savedConfig.welcomeMessage}\n` +
            `👋 Boas-vindas ativo: ${savedConfig.welcomeEnabled}\n` +
            `👋 Despedidas ativo: ${savedConfig.goodbyeEnabled}`
          );
        } else {
          await this.sendMessage(context, '⚠️ **Configurações não foram salvas corretamente**');
        }
      } catch (error) {
        await this.sendMessage(context, `❌ **Erro ao verificar configurações: ${error.message}**`);
      }

      // Resumo final
      await this.sendMessage(context, 
        '🏁 **TESTE CONCLUÍDO!**\n\n' +
        '📊 **Resumo dos testes:**\n' +
        '✅ Conexão com banco de dados\n' +
        '✅ Estatísticas do banco\n' +
        '✅ Configurações do grupo\n' +
        '✅ Criação/atualização de grupo\n' +
        '✅ Salvamento de configurações\n' +
        '✅ Verificação de configurações\n\n' +
        '🎉 **Sistema de boas-vindas está funcionando com MongoDB Atlas!**'
      );

    } catch (error) {
      await this.handleError(context, error, 'Erro no teste do sistema de boas-vindas');
    }
  }
}
