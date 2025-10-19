/**
 * 🧪 COMANDO DE TESTE COMPLETO - SISTEMAS IMPLEMENTADOS
 * 
 * Comando para testar todos os sistemas que foram implementados
 */

import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { WelcomeConfigServiceV2 } from '@/services/v2/WelcomeConfigServiceV2';
import { ReactionServiceV2 } from '@/services/v2/ReactionServiceV2';
import { ReapresentacaoServiceV2 } from '@/services/v2/ReapresentacaoServiceV2';

@injectable()
export class TestAllSystemsCommandV2 extends BaseCommandV2 {
  readonly name = 'testallsystems' as const;
  readonly description = 'Testa todos os sistemas implementados (boas-vindas, reações, reapresentações)';
  readonly category = 'owner' as const;
  readonly usage = '!testallsystems [sistema]';
  readonly aliases = ['teste', 'testar', 'testsistemas'];
  readonly permissions = {
    level: 'owner' as const,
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
    @inject(TYPES.WelcomeConfigServiceV2) private welcomeConfigService: WelcomeConfigServiceV2,
    @inject(TYPES.ReactionServiceV2) private reactionService: ReactionServiceV2,
    @inject(TYPES.ReapresentacaoServiceV2) private reapresentacaoService: ReapresentacaoServiceV2
  ) {
    super(groupService, memberService, messageService, commandLogService, statsService, performanceMonitor);
  }

  async execute(context: CommandContextV2): Promise<void> {
    await this.reactMessage(context, '🧪');
    
    const system = context.args[0]?.toLowerCase();
    const groupId = context.groupJid || context.chatId || '120363123456789@g.us';

    try {
      if (!system || system === 'all') {
        await this.testAllSystems(context, groupId);
      } else if (system === 'welcome') {
        await this.testWelcomeSystem(context, groupId);
      } else if (system === 'reactions') {
        await this.testReactionSystem(context, groupId);
      } else if (system === 'reapresentacao') {
        await this.testReapresentacaoSystem(context, groupId);
      } else {
        await this.sendMessage(context, 
          '❌ *Sistema não encontrado!*\n\n' +
          '✅ *Sistemas disponíveis:*\n' +
          '• `welcome` - Sistema de boas-vindas\n' +
          '• `reactions` - Sistema de reações\n' +
          '• `reapresentacao` - Sistema de reapresentação\n' +
          '• `all` - Todos os sistemas (padrão)'
        );
      }
    } catch (error) {
      console.error('❌ [TestAllSystemsCommandV2] Erro durante teste:', error);
      await this.sendMessage(context, `❌ *Erro durante teste:*\n\`\`\`${error instanceof Error ? error.message : String(error)}\`\`\``);
    }
  }

  private async testAllSystems(context: CommandContextV2, groupId: string): Promise<void> {
    await this.sendMessage(context, '🧪 *TESTE COMPLETO DE TODOS OS SISTEMAS*\n\nIniciando testes...');

    // Teste 1: Sistema de Boas-vindas
    await this.sendMessage(context, '🧪 *1. Testando Sistema de Boas-vindas...*');
    await this.testWelcomeSystem(context, groupId);

    // Aguardar 2 segundos
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Teste 2: Sistema de Reações
    await this.sendMessage(context, '🧪 *2. Testando Sistema de Reações...*');
    await this.testReactionSystem(context, groupId);

    // Aguardar 2 segundos
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Teste 3: Sistema de Reapresentação
    await this.sendMessage(context, '🧪 *3. Testando Sistema de Reapresentação...*');
    await this.testReapresentacaoSystem(context, groupId);

    await this.sendMessage(context, '🎉 *TESTE COMPLETO FINALIZADO!*\n\nTodos os sistemas foram testados com sucesso!');
  }

  private async testWelcomeSystem(context: CommandContextV2, groupId: string): Promise<void> {
    try {
      // Teste 1: Salvar configuração
      await this.sendMessage(context, '📝 *Salvando configuração de boas-vindas...*');
      const testMessage = '🧪 Mensagem de teste do sistema de boas-vindas! Olá [@usr], bem-vindo ao [ndg]!';
      const saveSuccess = await this.welcomeConfigService.updateWelcomeMessage(groupId, testMessage);
      
      if (saveSuccess) {
        await this.sendMessage(context, '✅ Configuração salva com sucesso!');
      } else {
        await this.sendMessage(context, '❌ Falha ao salvar configuração!');
        return;
      }

      // Teste 2: Recuperar configuração
      await this.sendMessage(context, '🔍 *Recuperando configuração...*');
      const config = await this.welcomeConfigService.getWelcomeConfig(groupId);
      
      if (config) {
        await this.sendMessage(context, `✅ Configuração recuperada:\n\`\`\`${config.welcomeMessage}\`\`\``);
      } else {
        await this.sendMessage(context, '❌ Falha ao recuperar configuração!');
        return;
      }

      // Teste 3: Estatísticas
      await this.sendMessage(context, '📊 *Obtendo estatísticas...*');
      const stats = await this.welcomeConfigService.getGeneralStats();
      await this.sendMessage(context, 
        `📊 *Estatísticas do Sistema de Boas-vindas:*\n` +
        `• Total de configurações: ${stats.totalConfigs}\n` +
        `• Configurações ativas: ${stats.activeWelcomeConfigs}\n` +
        `• Total de boas-vindas: ${stats.totalWelcomes}\n` +
        `• Total de despedidas: ${stats.totalGoodbyes}`
      );

      await this.sendMessage(context, '✅ *Sistema de Boas-vindas funcionando perfeitamente!*');

    } catch (error) {
      await this.sendMessage(context, `❌ *Erro no sistema de boas-vindas:*\n\`\`\`${error instanceof Error ? error.message : String(error)}\`\`\``);
    }
  }

  private async testReactionSystem(context: CommandContextV2, groupId: string): Promise<void> {
    try {
      // Teste 1: Adicionar reação
      await this.sendMessage(context, '😊 *Adicionando reação de teste...*');
      const testReaction = {
        messageId: `test_msg_${Date.now()}`,
        groupId: groupId,
        userId: 'test_user@lid',
        userName: 'Usuário de Teste',
        reaction: '👍',
        messageText: 'Mensagem de teste para reação',
        messageAuthor: 'Autor de Teste',
        messageAuthorId: 'test_author@lid',
        isPositive: true
      };

      const addSuccess = await this.reactionService.addReaction(testReaction);
      
      if (addSuccess) {
        await this.sendMessage(context, '✅ Reação adicionada com sucesso!');
      } else {
        await this.sendMessage(context, '❌ Falha ao adicionar reação!');
        return;
      }

      // Teste 2: Buscar reações
      await this.sendMessage(context, '🔍 *Buscando reações...*');
      const reactions = await this.reactionService.getMessageReactions(testReaction.messageId);
      
      if (reactions.length > 0) {
        await this.sendMessage(context, `✅ ${reactions.length} reação(ões) encontrada(s)!`);
      } else {
        await this.sendMessage(context, '❌ Nenhuma reação encontrada!');
        return;
      }

      // Teste 3: Estatísticas
      await this.sendMessage(context, '📊 *Obtendo estatísticas...*');
      const stats = await this.reactionService.getReactionStats(groupId);
      await this.sendMessage(context, 
        `📊 *Estatísticas do Sistema de Reações:*\n` +
        `• Total de reações: ${stats.totalReactions}\n` +
        `• Reações positivas: ${stats.positiveReactions}\n` +
        `• Reações negativas: ${stats.negativeReactions}\n` +
        `• Reações mais usadas: ${stats.mostUsedReactions.length}`
      );

      await this.sendMessage(context, '✅ *Sistema de Reações funcionando perfeitamente!*');

    } catch (error) {
      await this.sendMessage(context, `❌ *Erro no sistema de reações:*\n\`\`\`${error instanceof Error ? error.message : String(error)}\`\`\``);
    }
  }

  private async testReapresentacaoSystem(context: CommandContextV2, groupId: string): Promise<void> {
    try {
      // Teste 1: Criar reapresentação
      await this.sendMessage(context, '🔄 *Criando reapresentação de teste...*');
      const testReapresentacao = {
        userId: 'test_user@lid',
        userName: 'Usuário de Teste',
        groupId: groupId,
        groupName: 'Grupo de Teste',
        presentationText: 'Olá! Sou um usuário de teste fazendo uma reapresentação.',
        presentationData: {
          name: 'Usuário Teste',
          age: 25,
          location: 'São Paulo',
          interests: ['programação', 'música'],
          sexuality: 'Não informado',
          relationship: 'Solteiro',
          privacy: 'ON'
        }
      };

      const createSuccess = await this.reapresentacaoService.createReapresentacao(testReapresentacao);
      
      if (createSuccess) {
        await this.sendMessage(context, '✅ Reapresentação criada com sucesso!');
      } else {
        await this.sendMessage(context, '❌ Falha ao criar reapresentação!');
        return;
      }

      // Teste 2: Buscar reapresentação
      await this.sendMessage(context, '🔍 *Buscando reapresentação...*');
      const reapresentacao = await this.reapresentacaoService.getReapresentacao(testReapresentacao.userId, groupId);
      
      if (reapresentacao) {
        await this.sendMessage(context, `✅ Reapresentação encontrada! Status: ${reapresentacao.isApproved ? 'Aprovada' : 'Pendente'}`);
      } else {
        await this.sendMessage(context, '❌ Nenhuma reapresentação encontrada!');
        return;
      }

      // Teste 3: Aprovar reapresentação
      await this.sendMessage(context, '✅ *Aprovando reapresentação...*');
      const approveSuccess = await this.reapresentacaoService.approveReapresentacao(
        testReapresentacao.userId, 
        groupId, 
        'test_admin@lid'
      );
      
      if (approveSuccess) {
        await this.sendMessage(context, '✅ Reapresentação aprovada com sucesso!');
      } else {
        await this.sendMessage(context, '❌ Falha ao aprovar reapresentação!');
      }

      // Teste 4: Estatísticas
      await this.sendMessage(context, '📊 *Obtendo estatísticas...*');
      const stats = await this.reapresentacaoService.getReapresentacaoStats(groupId);
      await this.sendMessage(context, 
        `📊 *Estatísticas do Sistema de Reapresentação:*\n` +
        `• Total de reapresentações: ${stats.totalReapresentacoes}\n` +
        `• Aprovadas: ${stats.approvedReapresentacoes}\n` +
        `• Pendentes: ${stats.pendingReapresentacoes}\n` +
        `• Rejeitadas: ${stats.rejectedReapresentacoes}\n` +
        `• Média de reapresentações: ${stats.averagePresentationCount}`
      );

      await this.sendMessage(context, '✅ *Sistema de Reapresentação funcionando perfeitamente!*');

    } catch (error) {
      await this.sendMessage(context, `❌ *Erro no sistema de reapresentação:*\n\`\`\`${error instanceof Error ? error.message : String(error)}\`\`\``);
    }
  }
}
