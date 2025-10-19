import { BaseCommandV2, CommandContextV2, CommandPermissionsV2 } from '@/core/BaseCommandV2';
import { TTSService } from '@/services/TTSService';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';

@injectable()
export class TTSCommandV2 extends BaseCommandV2 {
  protected readonly name: string = 'tts';
  protected readonly description: string = 'Comando de administração do sistema TTS automático';
  protected readonly usage: string = '!tts [status|teste|limpar|stats|reset]';
  protected readonly category: string = 'admin';
  protected readonly permissions: CommandPermissionsV2 = {
    level: 'admin',
    requiresGroup: false,
    requiresUserAdmin: true,
    requiresBotAdmin: false,
    cooldown: 0
  };
  protected readonly aliases: string[] = ['tts', 'texttospeech'];

  constructor(
    @inject(TYPES.GroupServiceV2) groupService: GroupServiceV2,
    @inject(TYPES.MemberServiceV2) memberService: MemberServiceV2,
    @inject(TYPES.MessageServiceV2) messageService: MessageServiceV2,
    @inject(TYPES.CommandLogServiceV2) commandLogService: CommandLogServiceV2,
    @inject(TYPES.StatsServiceV2) statsService: StatsServiceV2,
    @inject(TYPES.PerformanceMonitor) performanceMonitor: PerformanceMonitor,
    @inject(TYPES.TTSService) private ttsService: TTSService
  ) {
    super(groupService, memberService, messageService, commandLogService, statsService, performanceMonitor);
  }

  async execute(context: CommandContextV2): Promise<void> {
    try {
      const args = context.args;
      const action = args[0]?.toLowerCase() || 'status';

      switch (action) {
        case 'status':
          await this.showStatus(context);
          break;
          
        case 'teste':
          await this.testTTS(context);
          break;
          
        case 'teste-simples':
          await this.testSimpleTTS(context);
          break;
          
        case 'limpar':
          await this.cleanup(context);
          break;
          
        case 'stats':
          await this.showStats(context);
          break;
          
        case 'reset':
          await this.resetCounters(context);
          break;
          
        case 'help':
          await this.showHelp(context);
          break;
          
        default:
          await this.sendMessage(context, 
            '❌ *Ação inválida!*\n\n' +
            '💡 *Comandos disponíveis:*\n' +
            '• `!tts status` - Status do sistema\n' +
            '• `!tts teste` - Teste completo\n' +
            '• `!tts teste-simples` - Teste básico\n' +
            '• `!tts limpar` - Limpa arquivos antigos\n' +
            '• `!tts stats` - Estatísticas detalhadas\n' +
            '• `!tts reset` - Reseta contadores\n' +
            '• `!tts help` - Mostra esta ajuda'
          );
      }

    } catch (error) {
      console.error('❌ [TTSCommandV2] Erro ao executar comando:', error);
      await this.sendMessage(context, '❌ Ocorreu um erro ao executar o comando TTS.');
    }
  }

  /**
   * Mostra status do sistema TTS
   */
  private async showStatus(context: CommandContextV2): Promise<void> {
    try {
      const stats = this.ttsService.getStats();
      const groupJid = context.groupId || 'unknown';
      const groupCount = stats.geminiResponseCounts.get(groupJid) || 0;
      const nextAudioMessage = 3 - (groupCount % 3);
      
      const message = `🎵 *STATUS DO SISTEMA TTS*\n\n` +
        `📊 *Estatísticas do Grupo:*\n` +
        `• Respostas da Gemini: ${groupCount}\n` +
        `• Próxima resposta em áudio: ${nextAudioMessage} respostas\n` +
        `• Intervalo de áudio: A cada 3 respostas da Gemini\n\n` +
        `🎤 *Voz Disponível:*\n` +
        `• Leda (Jovem e Vibrante)\n\n` +
        `💡 *Comandos:*\n` +
        `• \`!tts status\` - Mostra este status\n` +
        `• \`!tts teste\` - Testa o sistema\n` +
        `• \`!tts limpar\` - Limpa arquivos antigos\n` +
        `• \`!tts stats\` - Estatísticas gerais\n` +
        `• \`!tts reset\` - Reseta contadores`;

      await this.sendMessage(context, message);
    } catch (error) {
      console.error('❌ [TTSCommandV2] Erro ao mostrar status:', error);
      await this.sendMessage(context, '❌ Erro ao obter status do sistema TTS.');
    }
  }

  /**
   * Testa o sistema TTS com texto personalizado
   */
  private async testTTS(context: CommandContextV2): Promise<void> {
    try {
      await this.sendMessage(context, '🎵 *Gerando áudio de teste...* ⏳');

      const testText = "Oi, pessoal! Este é um teste do sistema de voz da Amanda. Como vocês estão? Espero que estejam bem! 💕";
      
      const audioResponse = await this.ttsService.generateAudioFromText(
        testText,
        context.groupId || 'test',
        'padrao'
      );

      if (audioResponse) {
        // Enviar áudio
        await context.sock.sendMessage(context.groupId!, {
          audio: { url: audioResponse.filePath },
          mimetype: audioResponse.mimetype,
          fileName: audioResponse.fileName,
          ptt: false
        });
        
        await this.sendMessage(context, 
          '✅ *Teste de áudio concluído com sucesso!*\n\n' +
          `📁 Arquivo: ${audioResponse.fileName}\n` +
          `⏱️ Duração estimada: ${audioResponse.duration?.toFixed(1)}s\n` +
          `🎤 Voz: Leda (Jovem e Vibrante)`
        );
      } else {
        // Fallback: enviar como texto
        console.log('🎵 [TTSCommandV2] Falha no teste de áudio - usando fallback de texto');
        const fallbackText = this.ttsService.generateTextFallback(testText, 'padrao');
        
        await context.sock.sendMessage(context.groupId!, {
          text: fallbackText
        });
        
        await this.sendMessage(context, 
          '⚠️ *Teste de áudio falhou - enviado como texto*\n\n' +
          '💡 *Possíveis causas:*\n' +
          '• API Gemini indisponível\n' +
          '• FFmpeg não instalado\n' +
          '• Problema de conectividade\n\n' +
          '📝 *Resposta enviada como texto de fallback*'
        );
      }
    } catch (error) {
      console.error('❌ [TTSCommandV2] Erro no teste:', error);
      await this.sendMessage(context, '❌ Erro durante o teste de áudio.');
    }
  }

  /**
   * Teste simples do sistema TTS
   */
  private async testSimpleTTS(context: CommandContextV2): Promise<void> {
    try {
      await this.sendMessage(context, '🎵 *Teste simples iniciado...* ⏳');

      const simpleText = "Teste simples do sistema de voz.";
      
      const audioResponse = await this.ttsService.generateAudioFromText(
        simpleText,
        context.groupId || 'test',
        'padrao'
      );

      if (audioResponse) {
        await context.sock.sendMessage(context.groupId!, {
          audio: { url: audioResponse.filePath },
          mimetype: audioResponse.mimetype,
          fileName: audioResponse.fileName,
          ptt: false
        });
        
        await this.sendMessage(context, '✅ *Teste simples concluído!*');
      } else {
        // Fallback: enviar como texto
        console.log('🎵 [TTSCommandV2] Falha no teste simples - usando fallback de texto');
        const fallbackText = this.ttsService.generateTextFallback(simpleText, 'padrao');
        
        await context.sock.sendMessage(context.groupId!, {
          text: fallbackText
        });
        
        await this.sendMessage(context, '⚠️ *Teste simples falhou - enviado como texto*');
      }
    } catch (error) {
      console.error('❌ [TTSCommandV2] Erro no teste simples:', error);
      await this.sendMessage(context, '❌ Erro durante o teste simples.');
    }
  }

  /**
   * Limpa arquivos antigos do cache
   */
  private async cleanup(context: CommandContextV2): Promise<void> {
    try {
      await this.sendMessage(context, '🗑️ *Limpando arquivos antigos...* ⏳');

      await this.ttsService.cleanupOldAudioFiles();
      
      await this.sendMessage(context, 
        '✅ *Limpeza concluída!*\n\n' +
        '🗑️ Arquivos antigos foram removidos do cache.\n' +
        '📁 Cache otimizado para melhor performance.'
      );
    } catch (error) {
      console.error('❌ [TTSCommandV2] Erro na limpeza:', error);
      await this.sendMessage(context, '❌ Erro durante a limpeza dos arquivos.');
    }
  }

  /**
   * Mostra estatísticas detalhadas
   */
  private async showStats(context: CommandContextV2): Promise<void> {
    try {
      const stats = this.ttsService.getDetailedStats();
      
      const message = `📊 *ESTATÍSTICAS DETALHADAS DO TTS*\n\n` +
        `🌍 *Cobertura:*\n` +
        `• Grupos ativos: ${stats.totalGroups}\n` +
        `• Total de respostas Gemini: ${stats.totalGeminiResponses}\n` +
        `• Áudios gerados: ${stats.totalAudiosGenerated}\n\n` +
        `📈 *Performance:*\n` +
        `• Tempo médio de resposta: ${stats.averageResponseTime}ms\n` +
        `• Taxa de cache: ${stats.cacheHitRate}%\n` +
        `• Tamanho do cache: ${stats.cacheSize} respostas\n\n` +
        `🎵 *Configurações:*\n` +
        `• Intervalo de áudio: ${stats.audioInterval} respostas da Gemini\n` +
        `• Vozes disponíveis: ${stats.availableVoices.join(', ')}\n` +
        `• Última limpeza: ${stats.lastCleanup.toLocaleString()}\n\n` +
        `📋 *Atividade por Grupo:*\n` +
        `${Array.from(stats.geminiResponseCounts.entries())
          .slice(0, 10) // Mostrar apenas os 10 primeiros
          .map(([jid, count]) => `• ${jid.split('@')[0]}: ${count} respostas`)
          .join('\n')}` +
        `${stats.geminiResponseCounts.size > 10 ? `\n• ... e mais ${stats.geminiResponseCounts.size - 10} grupos` : ''}`;

      await this.sendMessage(context, message);
    } catch (error) {
      console.error('❌ [TTSCommandV2] Erro ao mostrar estatísticas:', error);
      await this.sendMessage(context, '❌ Erro ao obter estatísticas do sistema.');
    }
  }

  /**
   * Reseta contadores do sistema
   */
  private async resetCounters(context: CommandContextV2): Promise<void> {
    try {
      const args = context.args;
      
      if (args[1] === 'grupo' && context.groupId) {
        // Reset apenas do grupo atual
        this.ttsService.resetGroupCounter(context.groupId);
        await this.sendMessage(context, 
          '🔄 *Contador do grupo resetado!*\n\n' +
          '📊 O contador de mensagens deste grupo foi zerado.\n' +
          '🎵 O próximo áudio será enviado após 3 mensagens.'
        );
      } else if (args[1] === 'todos') {
        // Reset de todos os grupos
        this.ttsService.resetAllCounters();
        await this.sendMessage(context, 
          '🔄 *Todos os contadores resetados!*\n\n' +
          '📊 Todos os contadores de mensagens foram zerados.\n' +
          '🎵 Os próximos áudios serão enviados após 3 mensagens em cada grupo.'
        );
      } else {
        await this.sendMessage(context, 
          '🔄 *Reset de Contadores*\n\n' +
          '💡 *Opções disponíveis:*\n' +
          '• `!tts reset grupo` - Reseta contador do grupo atual\n' +
          '• `!tts reset todos` - Reseta todos os contadores\n\n' +
          '⚠️ *Atenção:* Esta ação não pode ser desfeita!'
        );
      }
    } catch (error) {
      console.error('❌ [TTSCommandV2] Erro ao resetar contadores:', error);
      await this.sendMessage(context, '❌ Erro ao resetar contadores.');
    }
  }

  /**
   * Mostra ajuda detalhada
   */
  private async showHelp(context: CommandContextV2): Promise<void> {
    const message = `🎵 *AJUDA DO SISTEMA TTS*\n\n` +
      `📋 *Descrição:*\n` +
      `Sistema automático de Text-to-Speech que responde em áudio a cada 3 mensagens nos grupos.\n\n` +
      `🎤 *Funcionalidades:*\n` +
      `• Resposta automática a cada 3 mensagens\n` +
      `• Voz natural com personalidade\n` +
      `• Cache inteligente para performance\n` +
      `• Limpeza automática de arquivos\n\n` +
      `💡 *Comandos:*\n` +
      `• \`!tts status\` - Status do sistema\n` +
      `• \`!tts teste\` - Teste completo\n` +
      `• \`!tts teste-simples\` - Teste básico\n` +
      `• \`!tts limpar\` - Limpa arquivos antigos\n` +
      `• \`!tts stats\` - Estatísticas detalhadas\n` +
      `• \`!tts reset grupo\` - Reseta contador do grupo\n` +
      `• \`!tts reset todos\` - Reseta todos os contadores\n\n` +
      `🎭 *Personalidades:*\n` +
      `O sistema usa a personalidade ativa do grupo para gerar áudios contextuais.\n\n` +
      `⚙️ *Configuração:*\n` +
      `• API Gemini 2.0 Flash\n` +
      `• Voz Leda (Jovem e Vibrante)\n` +
      `• Formato MP3 otimizado\n` +
      `• Cache automático`;

    await this.sendMessage(context, message);
  }
}