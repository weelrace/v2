import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { getMovieTrendings } from '@/utils/entertainment.util';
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
 * 🎬 COMANDO FILMES - VERSÃO REFATORADA
 * 
 * Lista os filmes mais recentes e populares disponíveis.
 * Sistema de busca e listagem de filmes atualizados do TMDB.
 */
@injectable()
export class FilmesCommandV2 extends BaseCommandV2 {
  readonly name = 'filmes';
  readonly description = 'Lista os filmes mais recentes e populares disponíveis';
  readonly category = 'utility' as const;
  readonly usage = '!filmes';
  readonly aliases = ['filme', 'movies', 'cinema'];
  readonly examples = [
    '!filmes',
    '!filme'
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
        command: 'filmescommandv2'
      });

      if (!validation.ok) {
        console.log(`❌ [FilmesCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [FilmesCommandV2] Validação centralizada aprovada');
      // Enviar reação de processamento
      await this.reactMessage(context, '🎬');

      // Enviar mensagem de carregamento
      await this.sendMessage(context, 
        "🎬 *BUSCANDO FILMES...*\n\n" +
        "⏳ Carregando tendências de filmes do TMDB..."
      );

      // Buscar filmes reais
      const filmes = await getMovieTrendings();

      if (!filmes || filmes.length === 0) {
        await this.sendMessage(context, 
          '❌ *Erro ao buscar filmes!*\n\n' +
          'Tente novamente mais tarde ou verifique sua conexão.'
        );
        return;
      }

      // Enviar lista de filmes
      let replyText = '🎬 *FILMES EM ALTA*\n\n';
      
      filmes.slice(0, 10).forEach((filme: any, index: any) => {
        const position = index + 1;
        const medal = position === 1 ? '🥇' : position === 2 ? '🥈' : position === 3 ? '🥉' : `${position}º`;
        
        replyText += `${medal} *${filme.title}*\n`;
        
        if (filme.release_date) {
          const year = new Date(filme.release_date).getFullYear();
          replyText += `📅 Ano: ${year}\n`;
        }
        
        if (filme.vote_average) {
          replyText += `⭐ Nota: ${filme.vote_average.toFixed(1)}/10\n`;
        }
        
        replyText += `📝 Sinopse: ${filme.overview.substring(0, 100)}${filme.overview.length > 100 ? '...' : ''}\n\n`;
      });

      replyText += `📊 *Total encontrado:* ${filmes.length} filmes\n`;
      replyText += `🕒 *Atualizado:* ${new Date().toLocaleString('pt-BR')}\n\n`;
      replyText += '💡 *Dica:* Estes são os filmes mais populares hoje!\n';
      replyText += '🍿 Divirta-se assistindo!';

      await this.sendMessage(context, replyText);

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao buscar filmes');
    }
  }
}
