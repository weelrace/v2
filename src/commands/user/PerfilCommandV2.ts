import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { MediaDownloader } from '@/utils/MediaDownloader';
import { ValidationPipeline } from '@/validators/ValidationPipeline';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';

/**
 * 👤 COMANDO PERFIL - VERSÃO REFATORADA
 * 
 * Cria ou atualiza perfil pessoal do usuário.
 * Suporte para texto, imagem e combinação de ambos.
 */
@injectable()
export class PerfilCommandV2 extends BaseCommandV2 {
  readonly name = 'perfil';
  readonly description = 'Cria ou atualiza perfil pessoal com texto e/ou imagem. Pode criar perfil para outros usuários respondendo suas mensagens.';
  readonly category = 'user' as const;
  readonly usage = '!perfil <texto> | !perfil (com imagem) | !perfil <texto> (com imagem) | Responda mensagem com !perfil @usuário';
  readonly aliases = ['profile', 'bio', 'sobre'];
  readonly examples = [
    '!perfil Sou uma pessoa legal e gosto de música',
    '!perfil (enviando uma foto)',
    '!perfil Minha descrição (com foto)',
    'Responda mensagem com: !perfil @fulano (cria perfil para fulano)'
  ];

  readonly permissions = {
    level: 'member' as const,
    requiresGroup: false, // Funciona tanto em grupo quanto privado
    requiresUserAdmin: false,
    requiresBotAdmin: false,
    cooldown: 0 // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 10 segundos
  };

  private validationPipeline!: ValidationPipeline;

  constructor(
    @inject(TYPES.GroupServiceV2) groupService: any,
    @inject(TYPES.MemberServiceV2) memberService: any,
    @inject(TYPES.MessageServiceV2) messageService: any,
    @inject(TYPES.CommandLogServiceV2) commandLogService: any,
    @inject(TYPES.StatsServiceV2) statsService: any,
    @inject(TYPES.PerformanceMonitor) performanceMonitor: any,
    @inject(TYPES.MemberServiceV2) private memberServiceV2: MemberServiceV2,
    @inject(TYPES.ValidationPipeline) validationPipeline: ValidationPipeline
  ) {
    super(groupService, memberService, messageService, commandLogService, statsService, performanceMonitor);
    this.validationPipeline = validationPipeline;
  }

  async execute(context: CommandContextV2): Promise<void> {
    try {
      console.log(`👤 [PerfilCommand] Comando executado por ${context.senderJid}`);

      // Analisar conteúdo da mensagem
      const perfilData = await this.parsePerfilContent(context);
      if (!perfilData.success) {
        await this.sendError(context, perfilData.error!);
        return;
      }

      const { text, hasImage, targetUser } = perfilData;
      const isCreatingForOthers = targetUser !== context.senderJid;

      console.log(`👤 [PerfilCommand] Criando perfil:`, {
        targetUser,
        isCreatingForOthers,
        creator: context.senderJid
      });

      // Capturar imagem se presente - CORRIGIDO
      let imagePath: string | undefined;
      if (hasImage) {
        console.log(`📷 [PerfilCommand] Tentando capturar imagem para ${context.senderJid}`);
        const capturedPath = await this.captureProfileImage(context);
        if (!capturedPath) {
          console.error(`❌ [PerfilCommand] Falha ao capturar imagem para ${context.senderJid}`);
          await this.sendError(context, '❌ *Erro ao processar imagem do perfil!*\n\n' +
            '🔧 *Possíveis causas:*\n' +
            '• Imagem corrompida ou inválida\n' +
            '• Formato não suportado\n' +
            '• Erro de download\n\n' +
            '💡 *Soluções:*\n' +
            '• Tente com outra imagem\n' +
            '• Use formatos: JPG, PNG, WEBP\n' +
            '• Aguarde e tente novamente');
          return;
        }
        imagePath = capturedPath;
        console.log(`✅ [PerfilCommand] Imagem capturada com sucesso: ${imagePath}`);
      }

      // Salvar perfil usando o serviço real
      const result = await this.saveProfile(context, text!, imagePath, targetUser);
      if (!result.success) {
        await this.sendError(context, result.message);
        return;
      }

      // Enviar mensagem de sucesso personalizada
      let successMessage = result.message;
      if (isCreatingForOthers) {
        const targetName = targetUser?.split('@')[0] || 'usuário';
        successMessage = `✅ Perfil criado para @${targetName} com sucesso!`;
      }
      
      await this.sendMessage(context, successMessage);
      
      // Reagir com ✅
      await this.reactMessage(context, '✅');

      console.log(`👤 [PerfilCommand] Perfil atualizado para ${targetUser} (criado por ${context.senderJid})`);

    } catch (error) {
      console.error('❌ [PerfilCommand] Erro ao processar perfil:', error);
      await this.sendError(context, 'Erro interno ao processar perfil. Tente novamente.');
    }
  }

  /**
   * 📝 Analisa conteúdo da mensagem para extrair dados do perfil
   */
  private async parsePerfilContent(context: CommandContextV2): Promise<{
    success: boolean;
    error?: string;
    text?: string;
    hasImage?: boolean;
    targetUser?: string;
  }> {
    console.log(`🔍 [PerfilCommand] Parsing conteúdo para ${context.senderJid}`);
    console.log(`🔍 [PerfilCommand] Context data:`, {
      hasMedia: context.hasMedia,
      mediaType: context.mediaType,
      text: context.text,
      messageType: context.message?.message ? Object.keys(context.message.message) : 'no message',
      isReply: context.isReply,
      quotedMessage: !!context.quotedMessage
    });

    // Verificar se é resposta a uma mensagem (quoted message)
    const quotedMessage = context.message?.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    const quotedParticipant = context.message?.message?.extendedTextMessage?.contextInfo?.participant;
    const mentionedJids = context.message?.message?.extendedTextMessage?.contextInfo?.mentionedJid || [];
    
    console.log(`🔍 [PerfilCommand] Verificação de resposta:`, {
      hasQuotedMessage: !!quotedMessage,
      quotedParticipant,
      mentionedJids,
      isReply: context.isReply
    });

    // Determinar usuário alvo do perfil
    let targetUser = context.senderJid; // Padrão: próprio usuário
    let isCreatingForOthers = false;

    // Se é resposta a uma mensagem E tem menção, criar perfil para o mencionado
    if (quotedMessage && quotedParticipant && mentionedJids.length > 0) {
      targetUser = mentionedJids[0]; // Pegar primeira menção
      isCreatingForOthers = true;
      console.log(`🔍 [PerfilCommand] Criando perfil para usuário mencionado: ${targetUser}`);
    }
    // Se é resposta a uma mensagem sem menção, criar perfil para quem enviou a mensagem original
    else if (quotedMessage && quotedParticipant) {
      targetUser = quotedParticipant;
      isCreatingForOthers = true;
      console.log(`🔍 [PerfilCommand] Criando perfil para autor da mensagem citada: ${targetUser}`);
    }

    // Extrair dados da mensagem citada se for o caso
    let perfilText = '';
    let hasImage = false;
    
    if (isCreatingForOthers && quotedMessage) {
      console.log(`🔍 [PerfilCommand] Extraindo dados da mensagem citada`);
      
      // Verificar mídia na mensagem citada
      const quotedImageMessage = quotedMessage.imageMessage;
      const quotedVideoMessage = quotedMessage.videoMessage;
      const quotedDocumentMessage = quotedMessage.documentMessage;
      
      hasImage = !!(quotedImageMessage || quotedVideoMessage || quotedDocumentMessage);
      
      console.log(`🔍 [PerfilCommand] Mídia na mensagem citada:`, {
        hasImageMessage: !!quotedImageMessage,
        hasVideoMessage: !!quotedVideoMessage,
        hasDocumentMessage: !!quotedDocumentMessage,
        finalHasImage: hasImage
      });

      // Extrair texto da caption da mensagem citada
      if (quotedImageMessage && quotedImageMessage.caption) {
        perfilText = quotedImageMessage.caption.trim();
        console.log(`🔍 [PerfilCommand] Caption da mensagem citada: "${perfilText}"`);
      } else if (quotedVideoMessage && quotedVideoMessage.caption) {
        perfilText = quotedVideoMessage.caption.trim();
        console.log(`🔍 [PerfilCommand] Caption da mensagem citada: "${perfilText}"`);
      } else if (quotedDocumentMessage && quotedDocumentMessage.caption) {
        perfilText = quotedDocumentMessage.caption.trim();
        console.log(`🔍 [PerfilCommand] Caption da mensagem citada: "${perfilText}"`);
      }
      
      // Se não tem caption, tentar extrair do texto da mensagem citada
      if (!perfilText) {
        const quotedText = quotedMessage.conversation || quotedMessage.extendedTextMessage?.text || '';
        perfilText = quotedText.trim();
        console.log(`🔍 [PerfilCommand] Texto da mensagem citada: "${perfilText}"`);
      }
    } else {
      // Lógica original para mensagem direta
      const message = context.message;
      const hasImageMessage = message?.message?.imageMessage;
      const hasVideoMessage = message?.message?.videoMessage;
      const hasDocumentMessage = message?.message?.documentMessage;
      
      // Detectar mídia de forma mais precisa - CORRIGIDO
      hasImage = !!(hasImageMessage || hasVideoMessage || hasDocumentMessage) || 
                 !!(context.hasMedia && (context.mediaType === 'image' || context.mediaType === 'video' || context.mediaType === 'document'));

      // 🔧 CORREÇÃO: Verificação adicional para mensagens com comando + mídia
      if (!hasImage && context.hasMedia) {
        console.log(`🔧 [PerfilCommand] CORREÇÃO: Re-detectando mídia via context.hasMedia`);
        hasImage = true; // Se context.hasMedia é true, forçar hasImage = true
      }

      console.log(`🔍 [PerfilCommand] Detecção de mídia na mensagem atual:`, {
        hasImageMessage: !!hasImageMessage,
        hasVideoMessage: !!hasVideoMessage,
        hasDocumentMessage: !!hasDocumentMessage,
        contextHasMedia: context.hasMedia,
        contextMediaType: context.mediaType,
        finalHasImage: hasImage,
        messageKeys: message?.message ? Object.keys(message.message) : 'no message'
      });

      // Extrair texto da caption da imagem/vídeo se presente
      let captionText = '';
      if (hasImageMessage && hasImageMessage.caption) {
        captionText = hasImageMessage.caption.trim();
        console.log(`🔍 [PerfilCommand] Caption encontrada: "${captionText}"`);
      } else if (hasVideoMessage && hasVideoMessage.caption) {
        captionText = hasVideoMessage.caption.trim();
        console.log(`🔍 [PerfilCommand] Caption encontrada: "${captionText}"`);
      } else if (hasDocumentMessage && hasDocumentMessage.caption) {
        captionText = hasDocumentMessage.caption.trim();
        console.log(`🔍 [PerfilCommand] Caption encontrada: "${captionText}"`);
      }

      // Extrair texto do comando se presente
      let commandText = '';
      if (context.text && context.text.trim().length > 0) {
        // Remove o comando (!perfil) do início do texto
        const textoSemComando = (context.text || '').replace(/^!perfil\s*/i, '').trim();
        commandText = textoSemComando;
        console.log(`🔍 [PerfilCommand] Texto do comando: "${commandText}"`);
      }

      // Priorizar caption sobre texto do comando se ambos existirem
      if (captionText) {
        perfilText = captionText.replace(/^!perfil\s*/i, '').trim();
      } else if (commandText) {
        perfilText = commandText;
      }
    }

    console.log(`🔍 [PerfilCommand] Texto final extraído: "${perfilText}"`);

    // Validar se tem pelo menos texto ou imagem
    if (!perfilText && !hasImage) {
      return {
        success: false,
        error: 'Envie algo para o seu perfil!\n\n' +
               '💡 **Opções:**\n' +
               '• `!perfil <texto>`\n' +
               '• Envie uma imagem com `!perfil`\n' +
               '• Envie texto e imagem juntos\n' +
               '• Responda a uma mensagem com `!perfil @usuário`'
      };
    }

    // Se não tem texto mas tem imagem, usar texto padrão
    if (!perfilText && hasImage) {
      perfilText = 'Perfil com imagem';
    }

    console.log(`🔍 [PerfilCommand] Resultado final:`, {
      success: true,
      text: perfilText,
      hasImage,
      targetUser,
      isCreatingForOthers
    });

    return {
      success: true,
      text: perfilText,
      hasImage,
      targetUser
    };
  }

  /**
   * 📷 Captura imagem do perfil
   */
  private async captureProfileImage(context: CommandContextV2): Promise<string | null> {
    try {
      console.log(`📷 [PerfilCommand] Iniciando captura de imagem para ${context.senderJid}`);
      
      if (!context.sock) {
        console.error('[PerfilCommandV2] Socket não disponível para download');
        return null;
      }

      // Verificar se é resposta a uma mensagem (quoted message)
      const quotedMessage = context.message?.message?.extendedTextMessage?.contextInfo?.quotedMessage;
      const quotedParticipant = context.message?.message?.extendedTextMessage?.contextInfo?.participant;
      const mentionedJids = context.message?.message?.extendedTextMessage?.contextInfo?.mentionedJid || [];
      
      // Determinar se estamos criando perfil para outro usuário
      const isCreatingForOthers = quotedMessage && (quotedParticipant || mentionedJids.length > 0);

      // Log da estrutura da mensagem para debug
      const message = context.message;
      const debugInfo = {
        hasImageMessage: !!message?.message?.imageMessage,
        hasVideoMessage: !!message?.message?.videoMessage,
        hasDocumentMessage: !!message?.message?.documentMessage,
        messageType: context.mediaType,
        hasMedia: context.hasMedia,
        messageKeys: message?.message ? Object.keys(message.message) : 'no message',
        senderJid: context.senderJid,
        isCreatingForOthers,
        hasQuotedMessage: !!quotedMessage,
        quotedParticipant,
        mentionedJids
      };
      
      console.log(`📷 [PerfilCommand] Estrutura da mensagem:`, debugInfo);

      let messageToDownload = context.message;
      let userIdForFilename = context.senderJid || 'unknown';

      // Se é criação para outros, usar dados da mensagem citada
      if (isCreatingForOthers && quotedMessage) {
        console.log(`📷 [PerfilCommand] Criando perfil para outro usuário, usando mensagem citada`);
        
        // Criar uma mensagem fake para download baseada na mensagem citada
        messageToDownload = {
          message: quotedMessage,
          key: { id: 'quoted-' + Date.now() }
        };
        
        // Usar o participante da mensagem citada ou o mencionado
        if (mentionedJids.length > 0) {
          userIdForFilename = mentionedJids[0];
        } else if (quotedParticipant) {
          userIdForFilename = quotedParticipant;
        }
      }

      // Verificar se realmente tem mídia antes de tentar baixar - CORRIGIDO
      const hasMedia = !!(messageToDownload?.message?.imageMessage || 
                         messageToDownload?.message?.videoMessage || 
                         messageToDownload?.message?.documentMessage);
      
      // 🔧 CORREÇÃO: Verificação adicional usando context.hasMedia
      if (!hasMedia && context.hasMedia) {
        console.log(`🔧 [PerfilCommand] CORREÇÃO: Usando context.hasMedia como fallback`);
        // Se context.hasMedia é true mas não detectamos mídia na estrutura, 
        // ainda assim tentar o download - pode ser um caso edge
      }
      
      if (!hasMedia && !context.hasMedia) {
        console.error('[PerfilCommandV2] Nenhuma mídia encontrada na mensagem para download');
        return null;
      }

      // Baixar imagem real usando MediaDownloader
      console.log(`📷 [PerfilCommand] Chamando MediaDownloader.downloadProfileImage...`);
      const downloadResult = await MediaDownloader.downloadProfileImage(
        context.sock,
        messageToDownload,
        userIdForFilename
      );

      console.log(`📷 [PerfilCommand] Resultado do download:`, {
        success: downloadResult.success,
        filePath: downloadResult.filePath,
        error: downloadResult.error,
        fileSize: downloadResult.fileSize,
        isCreatingForOthers,
        userIdForFilename
      });

      if (!downloadResult.success) {
        console.error('[PerfilCommandV2] Erro ao baixar imagem:', downloadResult.error);
        return null;
      }

      if (!downloadResult.filePath) {
        console.error('[PerfilCommandV2] Download bem-sucedido mas sem caminho de arquivo');
        return null;
      }

      console.log(`📷 [PerfilCommand] Imagem baixada com sucesso: ${downloadResult.filePath}`);
      return downloadResult.filePath;

    } catch (error) {
      console.error('[PerfilCommandV2] Erro ao capturar imagem:', error);
      console.error('[PerfilCommandV2] Stack trace:', error instanceof Error ? error.stack : 'No stack trace');
      return null;
    }
  }

  /**
   * 💾 Salva perfil no banco de dados
   */
  private async saveProfile(
    context: CommandContextV2, 
    text: string, 
    imagePath?: string,
    targetUser?: string
  ): Promise<{
    success: boolean;
    message: string;
  }> {
    try {
      // Usar targetUser se fornecido, senão usar o senderJid
      const userId = targetUser || context.senderJid || '';
      const userName = context.message.pushName || userId?.split('@')[0] || 'Usuário';
      const isCreatingForOthers = targetUser && targetUser !== context.senderJid;
      
      console.log(`💾 [PerfilCommand] Salvando perfil:`, {
        userId,
        userName,
        isCreatingForOthers,
        creator: context.senderJid
      });
      
      // Atualizar informações do membro usando MemberServiceV2 - CORRIGIDO
      const memberData = {
        id: userId,
        number: userId?.split('@')[0] || 'unknown',
        pushName: userName,
        profilePicUrl: imagePath || undefined, // 🔧 CORREÇÃO: Usar undefined se não há imagem
        raw: {
          profile: {
            bio: text,
            hasImage: !!imagePath,
            imagePath: imagePath || undefined, // 🔧 CORREÇÃO: Usar undefined se não há imagem
            createdBy: isCreatingForOthers ? `perfil_command_by_${context.senderJid?.split('@')[0]}` : 'perfil_command',
            messageId: context.message.key?.id || '',
            createdAt: new Date(),
            updatedAt: new Date()
          }
        }
      };

      console.log(`💾 [PerfilCommand] Dados do perfil:`, {
        userId,
        imagePath,
        hasImage: !!imagePath,
        bio: text,
        isCreatingForOthers
      });

      // Salvar usando o serviço V2
      const result = await this.memberServiceV2.createOrUpdateMember(memberData);
      
      if (result) {
        console.log(`💾 [PerfilCommand] Perfil salvo para ${userId} (criado por ${context.senderJid})`);
        
        // Mensagem personalizada baseada no conteúdo e contexto
        let successMessage = '✅ Perfil atualizado com sucesso!';
        if (isCreatingForOthers) {
          if (imagePath && text) {
            successMessage = '✅ Perfil criado com texto e imagem!';
          } else if (imagePath) {
            successMessage = '✅ Perfil criado com imagem!';
          } else if (text) {
            successMessage = '✅ Perfil criado com texto!';
          }
        } else {
          if (imagePath && text) {
            successMessage = '✅ Perfil atualizado com texto e imagem!';
          } else if (imagePath) {
            successMessage = '✅ Perfil atualizado com imagem!';
          } else if (text) {
            successMessage = '✅ Perfil atualizado com texto!';
          }
        }
        
        return {
          success: true,
          message: successMessage
        };
      } else {
        console.error(`❌ [PerfilCommand] Erro ao salvar perfil para ${userId}`);
        return {
          success: false,
          message: '❌ Erro ao salvar perfil'
        };
      }

    } catch (error) {
      console.error('[PerfilCommandV2] Erro ao salvar perfil:', error);
      return {
        success: false,
        message: '❌ Erro interno ao salvar perfil'
      };
    }
  }

}
