import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { getAnimeReleases } from '@/utils/entertainment.util';
import { inject, injectable } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
import { ValidationPipeline } from '@/validators/ValidationPipeline';

/**
 * 🇯🇵 COMANDO ANIMES - VERSÃO REFATORADA
 * 
 * Lista os animes mais recentes e populares com episódios novos.
 * Sistema de busca e listagem de animes atualizados do AnimeDays.org.
 */
@injectable()
export class AnimesCommandV2 extends BaseCommandV2 {
  readonly name = 'animes';
  readonly description = 'Lista os animes mais recentes e populares com episódios novos';
  readonly category = 'utility' as const;
  readonly usage = '!animes';
  readonly aliases = ['anime', 'animebr', 'animesbr'];
  readonly examples = [
    '!animes',
    '!anime'
  ];

  readonly permissions = {
    level: 'member' as const,
    requiresGroup: false,
    requiresUserAdmin: false,
    requiresBotAdmin: false,
    cooldown: 30 // 30 segundos de cooldown
  };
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

  private validationPipeline: ValidationPipeline;


  async execute(context: CommandContextV2): Promise<void> {
    try {
      // 🔧 VALIDAÇÃO CENTRALIZADA COM PIPELINE
      const validation = await this.validationPipeline.validate(context, {
        group: true,
        member: true,
        admin: true,
        blacklist: true,
        command: 'animescommandv2'
      });

      if (!validation.ok) {
        console.log(`❌ [AnimesCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [AnimesCommandV2] Validação centralizada aprovada');
      // Enviar reação de processamento
      await this.reactMessage(context, '🔍');

      // Enviar mensagem de carregamento
      await this.sendMessage(context, 
        "🇯🇵 *BUSCANDO ANIMES...*\n\n" +
        "⏳ Carregando lista de animes recentes do AnimeDays.org..."
      );

      // Buscar animes reais
      const animes = await getAnimeReleases();

      if (!animes || animes.length === 0) {
        await this.sendMessage(context, 
          '❌ *Erro ao buscar animes!*\n\n' +
          'Tente novamente mais tarde ou verifique sua conexão.'
        );
        return;
      }

      // Enviar lista de animes
      let replyText = '🇯🇵 *ANIMES RECENTES*\n\n';
      
      animes.slice(0, 10).forEach((anime: any, index: any) => {
        const position = index + 1;
        const medal = position === 1 ? '🥇' : position === 2 ? '🥈' : position === 3 ? '🥉' : `${position}º`;
        
        replyText += `${medal} *${anime.name.trim()}*\n`;
        replyText += `📺 Episódio: ${anime.episode}\n`;
        replyText += `🔗 Link: ${anime.url}\n\n`;
      });

      replyText += `📊 *Total encontrado:* ${animes.length} animes\n`;
      replyText += `🕒 *Atualizado:* ${new Date().toLocaleString('pt-BR')}\n\n`;
      replyText += '💡 *Dica:* Use os links para assistir os episódios!\n';
      replyText += '🎌 Divirta-se assistindo!';

      await this.sendMessage(context, replyText);

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao buscar animes');
    }
  }
}
