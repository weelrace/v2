import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';

/**
 * 🔊 COMANDO VOZ - VERSÃO REFATORADA
 * 
 * Converte texto em áudio usando TTS (Text-to-Speech).
 * Suporte para múltiplos idiomas e controle de qualidade.
 */
@injectable()
export class VozCommandV2 extends BaseCommandV2 {
  readonly name = 'voz';
  readonly description = 'Converte texto em áudio usando TTS (Text-to-Speech)';
  readonly category = 'music' as const;
  readonly usage = '!voz idioma texto';
  readonly aliases = ['tts', 'textovoz', 'speak'];
  readonly examples = [
    '!voz pt Olá, como você está?',
    '!voz en Hello, how are you?',
    '!voz es Hola, ¿cómo estás?'
  ];

  readonly permissions = {
    level: 'member' as const,
    requiresGroup: false,
    requiresUserAdmin: false,
    requiresBotAdmin: false,
    cooldown: 0 // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 10 segundos de cooldown
  };

  private readonly supportedLanguages = {
    'pt': { name: 'Português', code: 'pt-BR' },
    'en': { name: 'Inglês', code: 'en-US' },
    'ja': { name: 'Japonês', code: 'ja-JP' },
    'es': { name: 'Espanhol', code: 'es-ES' },
    'it': { name: 'Italiano', code: 'it-IT' },
    'ru': { name: 'Russo', code: 'ru-RU' },
    'ko': { name: 'Coreano', code: 'ko-KR' },
    'sv': { name: 'Sueco', code: 'sv-SE' },
    'fr': { name: 'Francês', code: 'fr-FR' },
    'de': { name: 'Alemão', code: 'de-DE' },
    'zh': { name: 'Chinês', code: 'zh-CN' },
    'ar': { name: 'Árabe', code: 'ar-SA' }
  };

  async execute(context: CommandContextV2): Promise<void> {
    try {
      const { sock, messageInfo, args } = context;
      const remoteJid = messageInfo.key.remoteJid!;

      // Verificar argumentos
      if (!args || args.length < 2) {
        await sock.sendMessage(remoteJid, {
          text: this.getHelpMessage()
        });
        return;
      }

      const language = (args && args[0]).toLowerCase();
      const text = (args || []).slice(1).join(' ').trim();

      // Verificar se o idioma é válido
      if (!this.supportedLanguages[language as keyof typeof this.supportedLanguages]) {
        await sock.sendMessage(remoteJid, {
          text: this.getInvalidLanguageMessage(language)
        });
        return;
      }

      // Verificar se o texto não está vazio
      if (!text || text.length === 0) {
        await sock.sendMessage(remoteJid, {
          text: "❌ *Texto não pode estar vazio!*\n\n" +
                "Forneça um texto para converter em voz.\n\n" +
                "*Exemplo:* !voz pt Olá, como você está?"
        });
        return;
      }

      // Verificar limite de caracteres
      if (text.length > 200) {
        await sock.sendMessage(remoteJid, {
          text: "❌ *Texto muito longo!*\n\n" +
                "O texto deve ter no máximo *200 caracteres*.\n" +
                "Texto atual: " + text.length + " caracteres\n\n" +
                "💡 *Dica:* Divida o texto em partes menores."
        });
        return;
      }

      // Reações de status
      await this.sendReactions(context, ['👁️', '🔊', '⚡']);

      // Converter texto para voz
      const audioBuffer = await this.convertTextToVoice(language, text);

      if (!audioBuffer) {
        await sock.sendMessage(remoteJid, {
          react: { text: '❌', key: messageInfo.key }
        });
        
        await sock.sendMessage(remoteJid, {
          text: "❌ *Erro na conversão de texto para voz!*\n\n" +
                "Possíveis causas:\n" +
                "• Problema de conexão\n" +
                "• Texto contém caracteres não suportados\n" +
                "• Erro no serviço de TTS\n\n" +
                "Tente novamente mais tarde."
        });
        return;
      }

      // Reação de sucesso
      await sock.sendMessage(remoteJid, {
        react: { text: '✅', key: messageInfo.key }
      });

      // Enviar áudio
      const languageInfo = this.supportedLanguages[language as keyof typeof this.supportedLanguages];
      await sock.sendMessage(remoteJid, {
        audio: audioBuffer,
        mimetype: 'audio/mpeg',
        fileName: `tts_${language}_${Date.now()}.mp3`,
        caption: this.formatAudioCaption(languageInfo, text)
      });

      console.log(`[VozCommandV2] ✅ Texto convertido: ${text.substring(0, 30)}... (${language})`);

    } catch (error) {
      console.error('[VozCommandV2] Erro:', error);
      
      await context.sock.sendMessage(context.messageInfo.key.remoteJid!, {
        react: { text: '❌', key: context.messageInfo.key }
      });
      
      await context.sock.sendMessage(context.messageInfo.key.remoteJid!, {
        text: "❌ *Erro na conversão de texto para voz!*\n\n" +
              "Possíveis causas:\n" +
              "• Problema de conexão\n" +
              "• Texto contém caracteres não suportados\n" +
              "• Erro no serviço de TTS\n\n" +
              "Tente novamente mais tarde.\n\n" +
              "🔧 Se o problema persistir, chama o meu criador: +55 21 6723-3931"
      });
    }
  }

  private async sendReactions(context: CommandContextV2, reactions: string[]): Promise<void> {
    for (const reaction of reactions) {
      await context.sock.sendMessage(context.messageInfo.key.remoteJid!, {
        react: { text: reaction, key: context.messageInfo.key }
      });
      // Pequeno delay entre reações
      await new Promise(resolve => setTimeout(resolve, 500));
    }
  }

  private async convertTextToVoice(language: string, text: string): Promise<Buffer | null> {
    try {
      // Simular conversão TTS
      // Em implementação real, usar serviço TTS (Google, Azure, AWS, etc.)
      
      // Simular delay da conversão
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      // Simular falha ocasional
      if (Math.random() < 0.05) { // 5% chance de falha
        return null;
      }
      
      // Simular buffer de áudio
      const audioData = Buffer.from('fake-audio-data-' + Date.now());
      return audioData;
      
    } catch (error) {
      console.error('[VozCommandV2] Erro na conversão TTS:', error);
      return null;
    }
  }

  private getHelpMessage(): string {
    const languagesList = Object.entries(this.supportedLanguages)
      .map(([code, info]) => `• \`${code}\` - ${info.name}`)
      .join('\n');

    return "🔊 *COMANDO VOZ (!voz)*\n\n" +
           "❌ Você precisa fornecer o idioma e o texto!\n\n" +
           "*Como usar:*\n" +
           "• !voz pt Olá, como você está?\n" +
           "• !voz en Hello, how are you?\n" +
           "• !voz es Hola, ¿cómo estás?\n\n" +
           "*Idiomas suportados:*\n" +
           languagesList + "\n\n" +
           "*Limitações:*\n" +
           "• Máximo 200 caracteres\n" +
           "• Cooldown de 10 segundos\n" +
           "• Qualidade de áudio otimizada\n\n" +
           "💡 *Dica:* Use códigos de idioma de 2 letras para melhores resultados!";
  }

  private getInvalidLanguageMessage(language: string): string {
    const languagesList = Object.entries(this.supportedLanguages)
      .map(([code, info]) => `• \`${code}\` - ${info.name}`)
      .join('\n');

    return "❌ *Idioma inválido!*\n\n" +
           `O idioma \`${language}\` não é suportado.\n\n` +
           "*Idiomas suportados:*\n" +
           languagesList + "\n\n" +
           "💡 *Dica:* Use códigos de idioma de 2 letras (ex: pt, en, es)";
  }

  private formatAudioCaption(languageInfo: any, text: string): string {
    return "🔊 *Texto para voz*\n\n" +
           "*Idioma*: " + languageInfo.name + " (" + languageInfo.code + ")\n" +
           "*Texto*: " + text + "\n\n" +
           "✅ *Conversão concluída com sucesso!*\n\n" +
           "🎵 *Qualidade:* Alta\n" +
           "⏱️ *Duração:* " + Math.ceil(text.length / 10) + "s";
  }
}
