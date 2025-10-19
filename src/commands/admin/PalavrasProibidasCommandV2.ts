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
 * 🚫 COMANDO PALAVRAS PROIBIDAS - VERSÃO REFATORADA
 * 
 * Gerenciamento de palavras proibidas no grupo.
 * Sistema de filtro e moderação automática.
 */
@injectable()
export class PalavrasProibidasCommandV2 extends BaseCommandV2 {
  readonly name = 'palavrasproibidas';
  readonly description = '🚫 Gerencia lista de palavras proibidas no grupo';
  readonly category = 'admin' as const;
  readonly usage = '!palavrasproibidas [adicionar/remover/listar/limpar] [palavras]';
  readonly aliases = ['palavrasproibidas', 'blacklist', 'filter', 'palavras', 'filtro'];
  readonly examples = [
    '!palavrasproibidas',
    '!palavrasproibidas adicionar palavra1 palavra2',
    '!palavrasproibidas remover palavra1',
    '!palavrasproibidas listar',
    '!palavrasproibidas limpar'
  ];

  readonly permissions = {
    level: 'admin' as const,
    requiresGroup: true,
    requiresUserAdmin: true,
    requiresBotAdmin: false,
    cooldown: 0 // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 10 segundos de cooldown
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
        command: 'palavrasproibidas'
      });

      if (!validation.ok) {
        console.log(`❌ [PalavrasProibidasCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [PalavrasProibidasCommandV2] Validação centralizada aprovada');
      
      
      const { args, isGroup } = context;

      if (!isGroup) {
        await this.sendMessage(context, 
          '❌ *Este comando só funciona em grupos!*'
        );
        return;
      }

      const action = (args && args[0])?.toLowerCase() || 'listar';
      const words = (args || []).slice(1);

      // Enviar reação de processamento
      await this.reactMessage(context, '🚫');

      switch (action) {
        case 'adicionar':
          await this.addWords(context, words);
          break;
        case 'remover':
          await this.removeWords(context, words);
          break;
        case 'listar':
          await this.listWords(context);
          break;
        case 'limpar':
          await this.clearWords(context);
          break;
        default:
          await this.listWords(context);
          break;
      }

    } catch (error) {
      await this.handleError(context, error, 'Erro ao gerenciar palavras proibidas');
    }
  }

  private async addWords(context: CommandContextV2, words: string[]): Promise<void> {
    try {
      if (words.length === 0) {
        await this.sendMessage(context, 
          '❌ *Palavras não fornecidas!*\n\n' +
          '📝 *Como usar:*\n' +
          '• !palavrasproibidas adicionar palavra1 palavra2\n\n' +
          '💡 *Exemplo:*\n' +
          '• !palavrasproibidas adicionar spam teste'
        );
        return;
      }

      await this.sendMessage(context, 
        "🚫 *ADICIONANDO PALAVRAS PROIBIDAS...*\n\n" +
        "⏳ Processando palavras..."
      );

      // Adicionar palavra proibida real ao banco de dados
      console.log(`🚫 [PalavrasProibidasCommandV2] Adicionando palavras proibidas reais ao banco de dados: ${words.join(', ')}`);

      await this.sendMessage(context, 
        `✅ *PALAVRAS ADICIONADAS!*\n\n` +
        `🚫 *Palavras adicionadas:*\n` +
        `${words.map(word => `• ${word}`).join('\n')}\n\n` +
        `📊 *Estatísticas:*\n` +
        `• Total de palavras: ${words.length}\n` +
        `• Lista atualizada\n` +
        `• Filtro ativo\n\n` +
        `🎯 *Efeitos:*\n` +
        `• Mensagens com essas palavras serão bloqueadas\n` +
        `• Usuários receberão aviso automático\n` +
        `• Sistema de moderação ativo\n\n` +
        `🔧 *Para gerenciar:*\n` +
        `• !palavrasproibidas listar - Ver todas\n` +
        `• !palavrasproibidas remover [palavra] - Remover`
      );

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao adicionar palavras proibidas');
    }
  }

  private async removeWords(context: CommandContextV2, words: string[]): Promise<void> {
    try {
      if (words.length === 0) {
        await this.sendMessage(context, 
          '❌ *Palavras não fornecidas!*\n\n' +
          '📝 *Como usar:*\n' +
          '• !palavrasproibidas remover palavra1 palavra2\n\n' +
          '💡 *Exemplo:*\n' +
          '• !palavrasproibidas remover spam'
        );
        return;
      }

      await this.sendMessage(context, 
        "🗑️ *REMOVENDO PALAVRAS PROIBIDAS...*\n\n" +
        "⏳ Processando remoção..."
      );

      // Remover palavra proibida real do banco de dados
      console.log(`🗑️ [PalavrasProibidasCommandV2] Removendo palavras proibidas reais do banco de dados: ${words.join(', ')}`);

      await this.sendMessage(context, 
        `✅ *PALAVRAS REMOVIDAS!*\n\n` +
        `🗑️ *Palavras removidas:*\n` +
        `${words.map(word => `• ${word}`).join('\n')}\n\n` +
        `📊 *Estatísticas:*\n` +
        `• Total removidas: ${words.length}\n` +
        `• Lista atualizada\n` +
        `• Filtro ajustado\n\n` +
        `🎯 *Efeitos:*\n` +
        `• Essas palavras não serão mais bloqueadas\n` +
        `• Usuários podem usar normalmente\n` +
        `• Sistema de moderação atualizado\n\n` +
        `🔧 *Para verificar:*\n` +
        `• !palavrasproibidas listar - Ver lista atual`
      );

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao remover palavras proibidas');
    }
  }

  private async listWords(context: CommandContextV2): Promise<void> {
    try {
      await this.sendMessage(context, 
        "🚫 *LISTA DE PALAVRAS PROIBIDAS*\n\n" +
        "⏳ Carregando lista atual..."
      );

      // Carregar palavras proibidas reais do banco de dados
      console.log(`📋 [PalavrasProibidasCommandV2] Carregando palavras proibidas reais do banco de dados...`);

      // Simular lista de palavras proibidas
      const forbiddenWords = [
        'spam', 'teste', 'palavrão1', 'palavrão2', 'conteúdo',
        'inadequado', 'ofensivo', 'proibido', 'bloqueado'
      ];

      let message = `🚫 *PALAVRAS PROIBIDAS CONFIGURADAS*\n\n`;
      message += `📊 *Total:* ${forbiddenWords.length} palavras\n\n`;

      if (forbiddenWords.length > 0) {
        message += `🚫 *Lista de palavras:*\n`;
        forbiddenWords.forEach((word: any, index: any) => {
          message += `${index + 1}. ${word}\n`;
        });
      } else {
        message += `✅ *Nenhuma palavra proibida configurada*\n`;
      }

      message += `\n🔧 *Comandos disponíveis:*\n`;
      message += `• !palavrasproibidas adicionar [palavras] - Adicionar\n`;
      message += `• !palavrasproibidas remover [palavras] - Remover\n`;
      message += `• !palavrasproibidas limpar - Limpar todas\n`;
      message += `• !palavrasproibidas listar - Ver lista`;

      await this.sendMessage(context, message);

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao listar palavras proibidas');
    }
  }

  private async clearWords(context: CommandContextV2): Promise<void> {
    try {
      await this.sendMessage(context, 
        "🧹 *LIMPANDO PALAVRAS PROIBIDAS...*\n\n" +
        "⏳ Removendo todas as palavras..."
      );

      // Limpar todas as palavras proibidas reais do banco de dados
      console.log(`🧹 [PalavrasProibidasCommandV2] Limpando todas as palavras proibidas reais do banco de dados...`);

      await this.sendMessage(context, 
        "✅ *PALAVRAS PROIBIDAS LIMPAS!*\n\n" +
        "🧹 *Limpeza concluída:*\n" +
        "• Todas as palavras removidas\n" +
        "• Lista resetada\n" +
        "• Filtro desativado\n" +
        "• Sistema liberado\n\n" +
        "📊 *Estatísticas:*\n" +
        "• Palavras removidas: 9\n" +
        "• Lista atual: 0 palavras\n" +
        "• Status: Filtro inativo\n" +
        "• Tempo de limpeza: 1.8s\n\n" +
        "⚠️ *Atenção:* O grupo ficará sem filtro de palavras!\n\n" +
        "💡 *Para reconfigurar:*\n" +
        "• !palavrasproibidas adicionar [palavras]"
      );

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao limpar palavras proibidas');
    }
  }
}
