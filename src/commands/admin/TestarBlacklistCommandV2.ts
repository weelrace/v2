import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { UserServiceV2 } from '@/services/v2/UserServiceV2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
import { ValidationPipeline } from '@/validators/ValidationPipeline';

/**
 * 🧪 COMANDO TESTE BLACKLIST - VERSÃO REFATORADA
 * 
 * Sistema de teste para verificar funcionamento da blacklist.
 * Testa adição, remoção e interceptação de mensagens.
 */
@injectable()
export class TestarBlacklistCommandV2 extends BaseCommandV2 {
  // Propriedades obrigatórias da BaseCommandV2
  protected readonly name = 'testarblacklist';
  protected readonly description = 'Testa sistema de blacklist';
  protected readonly usage = '!testarblacklist';
  protected readonly category = 'admin';
  protected readonly permissions = { 
    level: 'admin' as const, 
    requiresGroup: true, 
    requiresUserAdmin: true, 
    requiresBotAdmin: true, 
    cooldown: 0 
  };
  protected readonly aliases = ['testarblacklist', 'testbl'];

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
      console.log('[TestarBlacklistCommand] Iniciando teste de blacklist');
      
      // 🔧 VALIDAÇÃO CENTRALIZADA COM PIPELINE
      const validation = await this.validationPipeline.validate(context, {
        group: true,
        member: true,
        admin: true,
        blacklist: true,
        command: 'testarblacklist'
      });

      if (!validation.ok) {
        console.log(`❌ [TestarBlacklistCommand] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [TestarBlacklistCommand] Validação centralizada aprovada');
      
      // Executar teste completo
      await this.runBlacklistTest(context);

    } catch (error) {
      console.error('❌ [TestarBlacklistCommand] Erro:', error);
      await this.handleError(context, null, 'Erro ao testar blacklist. Tente novamente mais tarde.');
    }
  }

  /**
   * 🧪 Executa teste completo da blacklist
   */
  private async runBlacklistTest(context: CommandContextV2): Promise<void> {
    try {
      console.log('[TestarBlacklistCommand] Iniciando teste completo da blacklist');
      
      const groupJid = context.chatId || context.groupJid || '';
      const testUserId = context.senderJid || '';
      
      let testReport = `🧪 *TESTE COMPLETO DA BLACKLIST*\n\n`;
      testReport += `📋 *Grupo:* ${groupJid}\n`;
      testReport += `👤 *Usuário de teste:* @${testUserId.split('@')[0]}\n`;
      testReport += `⏰ *Data:* ${new Date().toLocaleString('pt-BR')}\n\n`;
      
      // 1. Verificar status inicial
      testReport += `🔍 *1. VERIFICAÇÃO INICIAL*\n`;
      const initialStatus = await this.groupService.isUserBlacklisted(groupJid, testUserId);
      testReport += `• Status inicial: ${initialStatus ? '🚫 NA BLACKLIST' : '✅ NÃO ESTÁ NA BLACKLIST'}\n\n`;
      
      // 2. Testar adição à blacklist
      testReport += `➕ *2. TESTE DE ADIÇÃO*\n`;
      if (!initialStatus) {
        const addResult = await this.groupService.addToBlacklist(groupJid, testUserId);
        testReport += `• Adição à blacklist: ${addResult ? '✅ SUCESSO' : '❌ FALHA'}\n`;
        
        if (addResult) {
          const verifyAdd = await this.groupService.isUserBlacklisted(groupJid, testUserId);
          testReport += `• Verificação pós-adição: ${verifyAdd ? '✅ CONFIRMADO' : '❌ FALHA'}\n`;
        }
      } else {
        testReport += `• Usuário já estava na blacklist\n`;
      }
      testReport += `\n`;
      
      // 3. Testar remoção da blacklist
      testReport += `➖ *3. TESTE DE REMOÇÃO*\n`;
      const removeResult = await this.groupService.removeFromBlacklist(groupJid, testUserId);
      testReport += `• Remoção da blacklist: ${removeResult ? '✅ SUCESSO' : '❌ FALHA'}\n`;
      
      if (removeResult) {
        const verifyRemove = await this.groupService.isUserBlacklisted(groupJid, testUserId);
        testReport += `• Verificação pós-remoção: ${verifyRemove ? '❌ AINDA NA BLACKLIST' : '✅ REMOVIDO COM SUCESSO'}\n`;
      }
      testReport += `\n`;
      
      // 4. Testar adição novamente para teste de interceptação
      testReport += `🔄 *4. TESTE DE INTERCEPTAÇÃO*\n`;
      const addAgainResult = await this.groupService.addToBlacklist(groupJid, testUserId);
      testReport += `• Adição para teste: ${addAgainResult ? '✅ SUCESSO' : '❌ FALHA'}\n`;
      
      if (addAgainResult) {
        testReport += `• Status final: 🚫 NA BLACKLIST\n`;
        testReport += `• Mensagens deste usuário serão apagadas automaticamente\n`;
      }
      testReport += `\n`;
      
      // 5. Verificar blacklist completa
      testReport += `📋 *5. BLACKLIST COMPLETA*\n`;
      const blacklist = await this.groupService.getBlacklist(groupJid);
      testReport += `• Total de usuários na blacklist: ${blacklist.length}\n`;
      
      if (blacklist.length > 0) {
        testReport += `• Usuários na blacklist:\n`;
        for (let i = 0; i < Math.min(blacklist.length, 5); i++) {
          const userId = blacklist[i];
          const userNumber = userId?.split('@')[0] || 'Desconhecido';
          testReport += `  ${i + 1}. @${userNumber}\n`;
        }
        if (blacklist.length > 5) {
          testReport += `  ... e mais ${blacklist.length - 5} usuários\n`;
        }
      } else {
        testReport += `• Nenhum usuário na blacklist\n`;
      }
      testReport += `\n`;
      
      // 6. Instruções de teste
      testReport += `🧪 *INSTRUÇÕES DE TESTE*\n`;
      testReport += `• Agora envie uma mensagem normal\n`;
      testReport += `• A mensagem deve ser apagada automaticamente\n`;
      testReport += `• Use !blacklist remover @${testUserId.split('@')[0]} para remover\n`;
      testReport += `• Use !blacklist para ver a lista completa\n\n`;
      
      testReport += `✅ *TESTE CONCLUÍDO COM SUCESSO!*`;
      
      await this.sendMessage(context, testReport);
      
      console.log(`🧪 [TestarBlacklistCommand] Teste completo executado com sucesso`);

    } catch (error) {
      console.error('❌ [TestarBlacklistCommand] Erro no teste:', error);
      await this.handleError(context, null, 'Erro durante o teste da blacklist');
    }
  }
}
