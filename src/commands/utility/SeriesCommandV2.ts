import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { getSeriesTrendings } from '@/utils/entertainment.util';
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
 * 📺 COMANDO SÉRIES - VERSÃO REFATORADA
 * 
 * Lista as séries mais recentes e populares com episódios novos.
 * Sistema de busca e listagem de séries atualizadas do TMDB.
 */
@injectable()
export class SeriesCommandV2 extends BaseCommandV2 {
  readonly name = 'series';
  readonly description = 'Lista as séries mais recentes e populares com episódios novos';
  readonly category = 'utility' as const;
  readonly usage = '!series';
  readonly aliases = ['serie', 'tv', 'shows'];
  readonly examples = [
    '!series',
    '!serie'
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
        command: 'seriescommandv2'
      });

      if (!validation.ok) {
        console.log(`❌ [SeriesCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [SeriesCommandV2] Validação centralizada aprovada');
      // Enviar reação de processamento
      await this.reactMessage(context, '📺');

      // Enviar mensagem de carregamento
      await this.sendMessage(context, 
        "📺 *BUSCANDO SÉRIES...*\n\n" +
        "⏳ Carregando tendências de séries do TMDB..."
      );

      // Buscar séries reais
      const series = await getSeriesTrendings();

      if (!series || series.length === 0) {
        await this.sendMessage(context, 
          '❌ *Erro ao buscar séries!*\n\n' +
          'Tente novamente mais tarde ou verifique sua conexão.'
        );
        return;
      }

      // Enviar lista de séries
      let replyText = '📺 *SÉRIES EM ALTA*\n\n';
      
      series.slice(0, 10).forEach((serie: any, index: any) => {
        const position = index + 1;
        const medal = position === 1 ? '🥇' : position === 2 ? '🥈' : position === 3 ? '🥉' : `${position}º`;
        
        replyText += `${medal} *${serie.name}*\n`;
        
        if (serie.first_air_date) {
          const year = new Date(serie.first_air_date).getFullYear();
          replyText += `📅 Estreia: ${year}\n`;
        }
        
        if (serie.vote_average) {
          replyText += `⭐ Nota: ${serie.vote_average.toFixed(1)}/10\n`;
        }
        
        replyText += `📝 Sinopse: ${serie.overview.substring(0, 100)}${serie.overview.length > 100 ? '...' : ''}\n\n`;
      });

      replyText += `📊 *Total encontrado:* ${series.length} séries\n`;
      replyText += `🕒 *Atualizado:* ${new Date().toLocaleString('pt-BR')}\n\n`;
      replyText += '💡 *Dica:* Estes são as séries mais populares hoje!\n';
      replyText += '🍿 Divirta-se assistindo!';

      await this.sendMessage(context, replyText);

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao buscar séries');
    }
  }
}
