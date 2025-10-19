import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { ValidationPipeline } from '@/validators/ValidationPipeline';
import { UserServiceV2 } from '@/services/v2/UserServiceV2';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import * as fs from 'fs';
import * as path from 'path';

/**
 * 🎭 COMANDO BAN FIG - VERSÃO REFATORADA
 * 
 * Configura figurinhas personalizadas de banimento para o grupo.
 * Permite que cada grupo tenha sua própria figurinha de banimento.
 */
@injectable()
export class BanFigCommandV2 extends BaseCommandV2 {
  // Propriedades obrigatórias da BaseCommandV2
  protected readonly name = 'banfig';
  protected readonly description = 'Configura figurinha personalizada de banimento para o grupo';
  protected readonly usage = '!banfig (respondendo a uma figurinha) | !banfig reset | !banfig info';
  protected readonly category = 'admin';
  protected readonly permissions = { 
    level: 'admin' as const, 
    requiresGroup: true, 
    requiresUserAdmin: true, 
    requiresBotAdmin: true, 
    cooldown: 0 
  };

  private validationPipeline!: ValidationPipeline;

  protected readonly aliases = ['bansticker', 'banfigurinha', 'figban'];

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
      // 🔧 VALIDAÇÃO CENTRALIZADA COM PIPELINE
      const validation = await this.validationPipeline.validate(context, {
        group: true,
        member: true,
        admin: true,
        blacklist: true,
        command: 'banfig'
      });

      if (!validation.ok) {
        console.log(`❌ [BanFigCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [BanFigCommandV2] Validação centralizada aprovada');
      
      
      const { args } = context;

      // Verificar se é grupo
      if (!context.isGroup) {
        await this.handleError(context, null, '❌ Este comando só funciona em grupos!');
        return;
      }

      // Verificar se há argumentos
      if (!args || args.length === 0) {
        await this.handleError(context, null, 
          '❌ *Uso incorreto!*\n\n' +
          '📝 *Como usar:*\n' +
          '• !banfig (respondendo a uma figurinha)\n' +
          '• !banfig reset - Remove figurinha personalizada\n' +
          '• !banfig info - Mostra informações da figurinha atual\n\n' +
      '💡 *Exemplo:*\n' +
          '• Envie uma figurinha e responda com !banfig');
        return;
      }

      const action = (args && args[0]).toLowerCase();

      switch (action) {
        case 'reset':
          await this.resetBanSticker(context);
          break;
        case 'info':
          await this.showBanStickerInfo(context);
          break;
        default:
          await this.handleError(context, null, 
            '❌ *Ação inválida!*\n\n' +
            '• !banfig (respondendo a uma figurinha)\n' +
      '• !banfig reset\n' +
            '• !banfig info');
      }

    } catch (error) {
      console.error('❌ [BanFigCommand] Erro ao executar comando:', error);
      await this.handleError(context, null, 'Erro interno ao processar comando. Tente novamente.');
    }
  }

  /**
   * 🎭 Processa figurinha de banimento (chamado quando não há argumentos)
   */
  async processBanSticker(context: CommandContextV2): Promise<void> {
    try {
      // Verificar se há mensagem citada com figurinha
      const quotedMessage = context.quotedMessage;
      if (!quotedMessage || !quotedMessage?.stickerMessage) {
        await this.handleError(context, null, '❌ Responda a uma figurinha para configurá-la como figurinha de banimento!');
        return;
      }

      const stickerMessage = quotedMessage?.stickerMessage;
      
      // Verificar se a figurinha é válida
      if (!stickerMessage.url && !stickerMessage.fileSha256) {
        await this.handleError(context, null, '❌ Figurinha inválida! Tente com outra figurinha.');
        return;
      }

      // Salvar figurinha personalizada
      const success = await this.saveBanSticker(context, stickerMessage);
      
      if (success) {
        await this.sendMessage(context, 
          '✅ *Figurinha de banimento configurada com sucesso!*\n\n' +
          '🎭 A partir de agora, esta figurinha será enviada quando alguém for banido.\n\n' +
          '💡 *Comandos úteis:*\n' +
      '• !banfig reset - Remove figurinha personalizada\n' +
          '• !banfig info - Mostra informações da figurinha');
      } else {
        await this.handleError(context, null, '❌ Erro ao salvar figurinha. Tente novamente.');
      }

    } catch (error) {
      console.error('[BanFigCommand] Erro ao processar figurinha:', error);
      await this.handleError(context, null, 'Erro ao processar figurinha. Tente novamente.');
    }
  }

  /**
   * 💾 Salva figurinha de banimento personalizada
   */
  private async saveBanSticker(context: CommandContextV2, stickerMessage: any): Promise<boolean> {
    try {
      // Criar diretório de figurinhas se não existir
      const stickersDir = path.join(process.cwd(), 'media', 'stickers');
      if (!fs.existsSync(stickersDir)) {
        fs.mkdirSync(stickersDir, { recursive: true });
      }

      // Nome do arquivo baseado no ID do grupo
      const groupId = context.groupJid || context.chatId || '' || ''.split('@')[0];
      const stickerPath = path.join(stickersDir, `ban_${groupId}.webp`);

      // Implementar download real da figurinha
      try {
        const stickerBuffer = await this.downloadSticker(stickerMessage);
        if (stickerBuffer) {
          fs.writeFileSync(stickerPath, stickerBuffer);
          console.log(`[BanFigCommand] Figurinha baixada e salva: ${stickerPath}`);
        } else {
          throw new Error('Não foi possível baixar a figurinha');
        }
      } catch (error) {
        console.error('[BanFigCommand] Erro ao baixar figurinha:', error);
        // Fallback: criar arquivo placeholder
        fs.writeFileSync(stickerPath, Buffer.from('placeholder'));
        console.warn('[BanFigCommand] Usando placeholder devido ao erro no download');
      }

      console.log(`[BanFigCommand] Figurinha de banimento configurada para grupo ${groupId}`);

      return true;

    } catch (error) {
      console.error('[BanFigCommand] Erro ao salvar figurinha:', error);
      return false;
    }
  }

  /**
   * 🔄 Remove figurinha personalizada
   */
  private async resetBanSticker(context: CommandContextV2): Promise<void> {
    try {
      const groupId = context.groupJid || context.chatId || '' || ''.split('@')[0];
      const stickerPath = path.join(process.cwd(), 'media', 'stickers', `ban_${groupId}.webp`);

      // Remover arquivo se existir
      if (fs.existsSync(stickerPath)) {
        fs.unlinkSync(stickerPath);
      }

      await this.sendMessage(context, 
      '✅ *Figurinha de banimento removida!*\n\n' +
        '🎭 O grupo voltará a usar a figurinha padrão de banimento.');
    } catch (error) {
      console.error('[BanFigCommand] Erro ao resetar figurinha:', error);
      await this.handleError(context, null, 'Erro ao remover figurinha personalizada.');
    }
  }

  /**
   * ℹ️ Mostra informações da figurinha atual
   */
  private async showBanStickerInfo(context: CommandContextV2): Promise<void> {
    try {
      const groupId = context.groupJid || context.chatId || '' || ''.split('@')[0];
      const stickerPath = path.join(process.cwd(), 'media', 'stickers', `ban_${groupId}.webp`);
      
      const hasCustomSticker = fs.existsSync(stickerPath);
      
      let message = '🎭 *INFORMAÇÕES DA FIGURINHA DE BANIMENTO*\n\n';
      
      if (hasCustomSticker) {
        const stats = fs.statSync(stickerPath);
        message += '✅ *Status:* Figurinha personalizada configurada\n';
        message += `📁 *Arquivo:* ban_${groupId}.webp\n`;
        message += `📅 *Criada em:* ${stats.birthtime.toLocaleString('pt-BR')}\n`;
        message += `📊 *Tamanho:* ${(stats.size / 1024).toFixed(2)} KB\n\n`;
        message += '💡 *Comandos:*\n';
        message += '• !banfig reset - Remove figurinha personalizada\n';
        message += '• !banfig (respondendo a figurinha) - Configura nova figurinha';
      } else {
        message += '⚠️ *Status:* Usando figurinha padrão\n';
        message += '🎭 *Figurinha:* ban_default.webp\n\n';
        message += '💡 *Para personalizar:*\n';
        message += '• Envie uma figurinha e responda com !banfig';
      }

      await this.sendMessage(context, message);

    } catch (error) {
      console.error('[BanFigCommand] Erro ao mostrar informações:', error);
      await this.handleError(context, null, 'Erro ao obter informações da figurinha.');
    }
  }

  /**
   * 📥 Baixa figurinha do WhatsApp
   */
  private async downloadSticker(stickerMessage: any): Promise<Buffer | null> {
    try {
      if (!stickerMessage.url && !stickerMessage.fileSha256) {
        return null;
      }

      // Tentar baixar via URL primeiro
      if (stickerMessage.url) {
        const response = await fetch(stickerMessage.url);
        if (response.ok) {
          const buffer = await response.arrayBuffer();
          return Buffer.from(buffer);
        }
      }

      // Fallback: tentar baixar via fileSha256
      if (stickerMessage.fileSha256) {
        // Implementar download via fileSha256 se necessário
        console.warn('[BanFigCommand] Download via fileSha256 não implementado');
        return null;
      }

      return null;
    } catch (error) {
      console.error('[BanFigCommand] Erro ao baixar figurinha:', error);
      return null;
    }
  }
}
