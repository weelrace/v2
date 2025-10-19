import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { downloadMediaMessage } from '@whiskeysockets/baileys';
import { SimpleStickerUtil } from '@/utils/SimpleStickerUtil';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { ValidationPipeline } from '@/validators/ValidationPipeline';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';

/**
 * 🤖 COMANDO AUTOSTICKER - STICKER AUTOMÁTICO
 * 
 * Cria stickers automaticamente quando usuário envia mídia
 * Sistema inteligente que detecta imagens e vídeos
 * 
 * Uso: !autosticker (toggle do sistema)
 */
@injectable()
export class AutostickerCommandV2 extends BaseCommandV2 {
  readonly name = 'autosticker';
  readonly description = '🤖 Sistema de sticker automático';
  readonly category = 'utils' as const;
  readonly usage = '!autosticker (toggle do sistema)';
  readonly aliases = ['auto_sticker', 'stickerauto', 'autofigurinha'];
  readonly examples = ['!autosticker'];

  readonly permissions = {
    level: 'member' as const,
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
    @inject(TYPES.ValidationPipeline) private validationPipeline: ValidationPipeline
  ) {
    super(groupService, memberService, messageService, commandLogService, statsService, performanceMonitor);
    
  }

  // Cache local removido - sempre usar banco de dados

  async execute(context: CommandContextV2): Promise<void> {
    try {
      const chatId = context.chatId || '';
      
      // 🔧 VALIDAÇÃO CENTRALIZADA COM PIPELINE
      const validation = await this.validationPipeline.validate(context, {
        group: context.isGroup,
        member: true,
        blacklist: true,
        command: 'autosticker'
      });

      if (!validation.ok) {
        console.log(`❌ [AutostickerCommand] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [AutostickerCommand] Validação centralizada aprovada');
      
      // Toggle do sistema - sempre usar banco de dados
      let currentState = false;
      let newState = false;
      
      if (context.isGroup && context.groupId) {
        try {
          const { GroupUnified, GroupV2 } = await import('@/database/models/v2');
          // ✅ NOVO: Buscar primeiro em groups_unified (sistema principal)
          let grupo = await GroupUnified.findOne({ groupId: context.groupId });
          
          if (!grupo) {
            // Fallback: buscar em groups_v2
            grupo = await GroupV2.findOne({ groupId: context.groupId });
          }
          
          if (grupo && grupo.settings) {
            currentState = grupo.settings.autostickerEnabled || false;
            newState = !currentState;
            
            // Atualizar no banco de dados
            grupo.settings.autostickerEnabled = newState;
            await grupo.save();
            console.log(`🔧 [AutostickerCommand] Autosticker ${newState ? 'ativado' : 'desativado'} no banco de dados para: ${context.groupId}`);
          }
        } catch (error) {
          console.error('❌ [AutostickerCommand] Erro ao atualizar configuração no banco:', error);
          await this.sendMessage(context, "❌ Erro ao atualizar configuração. Tente novamente.");
          return;
        }
      } else {
        await this.sendMessage(context, "❌ Este comando só funciona em grupos.");
        return;
      }

      if (newState) {
        await this.sendMessage(context, 
          "🤖 *AUTOSTICKER ATIVADO!*\n\n" +
          "✅ *Sistema ativo:* Stickers automáticos habilitados\n" +
          "📸 *Funciona com:* Imagens e vídeos\n" +
          "⏱️ *Limite:* Vídeos até 8 segundos\n" +
          "🎨 *Tipo:* Sticker normal (resize)\n\n" +
          "💡 *Como funciona:*\n" +
          "• Envie uma imagem ou vídeo\n" +
          "• Sticker será criado automaticamente\n" +
          "• Sem necessidade de comando\n\n" +
          "🔧 *Para desativar:* Use !autosticker novamente\n\n" +
          "🎯 *Recursos:*\n" +
          "• Detecção automática de mídia\n" +
          "• Processamento inteligente\n" +
          "• Qualidade otimizada\n" +
          "• Sem spam ou duplicatas"
        );
      } else {
        await this.sendMessage(context, 
          "🤖 *AUTOSTICKER DESATIVADO!*\n\n" +
          "❌ *Sistema inativo:* Stickers automáticos desabilitados\n" +
          "📝 *Para criar stickers:* Use !s manualmente\n\n" +
          "💡 *Comandos disponíveis:*\n" +
          "• !s - Criar sticker manual\n" +
          "• !s 1 - Sticker circular\n" +
          "• !s 2 - Sticker sem perder proporção\n" +
          "• !ssf - Sticker sem fundo\n\n" +
          "🔧 *Para reativar:* Use !autosticker novamente"
        );
      }

      console.log(`🤖 [AutostickerCommandV2] Sistema ${newState ? 'ativado' : 'desativado'} por ${context.senderJid} no chat ${chatId}`);

    } catch (error) {
      console.error('❌ [AutostickerCommandV2] Erro:', error);
      await this.sendReaction(context, '❌');
      await this.sendMessage(context, '❌ *Erro ao configurar autosticker!*');
    }
  }

  /**
   * 🎨 Processa mídia automaticamente para criar sticker
   */
  static async processMediaForAutosticker(context: CommandContextV2): Promise<boolean> {
    try {
      const chatId = context.chatId || '';
      
      // Verificar configurações no banco de dados (sem cache local)
      if (context.isGroup && context.groupId) {
        try {
          const { GroupUnified, GroupV2 } = await import('@/database/models/v2');
          // ✅ NOVO: Buscar primeiro em groups_unified (sistema principal)
          let grupo = await GroupUnified.findOne({ groupId: context.groupId });
          
          if (!grupo) {
            // Fallback: buscar em groups_v2
            grupo = await GroupV2.findOne({ groupId: context.groupId });
          }
          
          if (grupo && grupo.settings) {
            // Verificar se autosticker está ativo
            if (!grupo.settings.autostickerEnabled) {
              console.log('🎭 [AutostickerCommand] Autosticker desabilitado no grupo:', context.groupId);
              return false;
            }
            
            // Verificar se figurinhas estão habilitadas
            if (grupo.settings.stickerEnabled === false) {
              console.log('🎭 [AutostickerCommand] Figurinhas desabilitadas no grupo:', context.groupId);
              return false;
            }
          } else {
            console.log('🎭 [AutostickerCommand] Grupo não encontrado ou sem configurações:', context.groupId);
            return false;
          }
        } catch (error) {
          console.log('⚠️ [AutostickerCommand] Erro ao verificar configurações:', error);
          return false;
        }
      } else {
        console.log('🎭 [AutostickerCommand] Não é um grupo válido');
        return false;
      }

      // Verificar se há mídia
      if (!context.hasMedia) {
        return false;
      }

      // Verificar tipo de mídia
      const mediaType = context.mediaType;
      if (mediaType !== 'image' && mediaType !== 'video') {
        return false;
      }

      // Verificar limite de tempo para vídeos
      if (mediaType === 'video') {
        const seconds = AutostickerCommandV2.getVideoSeconds(context);
        if (seconds && seconds > 9) {
          return false;
        }
      }

      console.log(`🤖 [AutostickerCommandV2] Processando mídia automaticamente para ${context.senderJid}`);

      // Baixar mídia
      const mediaBuffer = await downloadMediaMessage(
        context.message?.wa_message || context.quotedMessage?.wa_message!,
        "buffer",
        {}
      );

      if (!mediaBuffer) {
        console.warn('[AutostickerCommandV2] Erro ao baixar mídia');
        return false;
      }

      // Criar sticker automaticamente
      const stickerBuffer = await SimpleStickerUtil.createSticker(mediaBuffer, {
        pack: 'Amanda Bot - Auto',
        author: 'Amanda',
        quality: 80,
        type: 'resize',
        fps: 9
      });

      // Enviar sticker
      await context.sock.sendMessage(chatId, {
        sticker: stickerBuffer
      });

      console.log(`🤖 [AutostickerCommandV2] Sticker automático criado para ${context.senderJid}`);
      return true;

    } catch (error) {
      console.error('❌ [AutostickerCommandV2] Erro no processamento automático:', error);
      return false;
    }
  }

  /**
   * ⏱️ Obtém duração do vídeo em segundos
   */
  private static getVideoSeconds(context: CommandContextV2): number | null {
    // Verificar mensagem atual
    if (context.message?.message?.videoMessage?.seconds) {
      return context.message.message.videoMessage.seconds;
    }
    
    // Verificar mensagem respondida
    if (context.quotedMessage?.message?.videoMessage?.seconds) {
      return context.quotedMessage.message.videoMessage.seconds;
    }
    
    return null;
  }

  /**
   * 🔍 Verifica se autosticker está ativo no chat (banco de dados)
   */
  static async isAutostickerEnabled(groupId: string): Promise<boolean> {
    try {
      const { GroupUnified, GroupV2 } = await import('@/database/models/v2');
      // ✅ NOVO: Buscar primeiro em groups_unified (sistema principal)
    let grupo = await GroupUnified.findOne({ groupId });
    
    if (!grupo) {
      // Fallback: buscar em groups_v2
      grupo = await GroupV2.findOne({ groupId });
    }
      
      if (grupo && grupo.settings) {
        return grupo.settings.autostickerEnabled || false;
      }
      
      return false;
    } catch (error) {
      console.error('❌ [AutostickerCommandV2] Erro ao verificar autosticker:', error);
      return false;
    }
  }
}
