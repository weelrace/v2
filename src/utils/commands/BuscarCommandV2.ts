import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
import { ValidationPipeline } from '@/validators/ValidationPipeline';

@injectable()
export class BuscarCommandV2 extends BaseCommandV2 {
  readonly name = 'buscar';
  readonly description = '🔍 Busca comandos específicos por nome, categoria ou palavra-chave';
  readonly category = 'utils' as const;
  readonly usage = '!buscar [palavra-chave] | !buscar categoria [nome]';
  readonly aliases = ['search', 'find', 'procurar'];
  readonly examples = ['!buscar sticker', '!buscar categoria admin', '!buscar download'];

  readonly permissions = {
    level: 'member' as const,
    requiresGroup: false,
    requiresUserAdmin: false,
    requiresBotAdmin: false,
    cooldown: 0 // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE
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

  private validationPipeline!: ValidationPipeline;


  async execute(context: CommandContextV2): Promise<void> {
    try {
      // 🔧 VALIDAÇÃO CENTRALIZADA COM PIPELINE
      const validation = await this.validationPipeline.validate(context, {
        group: true,
        member: true,
        admin: true,
        blacklist: true,
        command: 'buscarcommandv2'
      });

      if (!validation.ok) {
        console.log(`❌ [BuscarCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [BuscarCommandV2] Validação centralizada aprovada');
      const { args } = context;

      if (!args || args.length === 0) {
        await this.sendMessage(context, 
          '🔍 *Como usar o comando buscar:*\n\n' +
          '• !buscar [palavra] - Busca comandos por palavra-chave\n' +
          '• !buscar categoria [nome] - Lista comandos de uma categoria\n' +
          '• !buscar admin - Mostra comandos de administração\n' +
          '• !buscar sticker - Mostra comandos de sticker\n\n' +
          '*Exemplos:*\n' +
          '• !buscar sticker\n' +
          '• !buscar categoria admin\n' +
          '• !buscar download\n' +
          '• !buscar brincadeira\n\n' +
          '💡 *Dica:* Use palavras-chave para encontrar comandos específicos!'
        );
        return;
      }

      const searchTerm = (args || []).join(' ').toLowerCase();

      await this.reactMessage(context, '🔍');

      // Simular busca
      await new Promise(resolve => setTimeout(resolve, 1000));

      if (searchTerm.includes('categoria') && args && args.length > 1) {
        const category = (args && args[1]).toLowerCase();
        await this.showCategoryCommands(context, category);
      } else {
        await this.searchCommands(context, searchTerm);
      }

      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao buscar comandos');
    }
  }

  private async showCategoryCommands(context: CommandContextV2, category: string): Promise<void> {
    const categoryCommands: { [key: string]: string[] } = {
      admin: ['!banir', '!remover', '!promover', '!rebaixar', '!advertir', '!silenciar', '!liberar', '!apagar', '!todos', '!adms', '!mm', '!estatisticas', '!ranking', '!blacklist', '!ia', '!personalidade', '!bemvindo', '!despedida', '!grupo', '!midia', '!link', '!palavrasproibidas', '!historico', '!dados', '!comandos', '!reload', '!mudarfoto', '!adicionar', '!feedback'],
      perfil: ['!perfil', '!meusdados', '!verperfil', '!listarperfis', '!semperfil', '!niver', '!niverexcluir', '!insta', '!relacionamento', '!genero', '!altura', '!bio', '!reapresentacao', '!signos', '!signolista'],
      ia_gemini: ['!ia', '!personalidade', '!curiosidade', '!diagnostico', '!anonimato', '!conselho', '!motivacao', '!stt', '!tts'],
      fofocas: ['!fofoca', '!intriga', '!animes', '!filmes', '!series', '!mangas', '!qualanime'],
      relacionamentos: ['!dupla', '!poliamor', '!amantes', '!crushsecreto', '!quemficacomquem', '!conselhoamoroso', '!meumatch', '!fodeousome'],
      midia: ['!s', '!st', '!ssf', '!emojimix', '!snome', '!st'],
      musica: ['!play', '!yt', '!letra', '!voz', '!qualmusica', '!ouvir'],
      downloads: ['!fb', '!ig', '!x', '!tk', '!img'],
      brincadeiras: ['!par', '!casal', '!menage', '!suruba', '!bff', '!rival', '!inimigo', '!avd', '!roletarussa', '!coinflip', '!ppp', '!confissao', '!brincadeira', '!bam', '!revomer'],
      medidores: ['!gaydometro', '!cornometro', '!sexyometro', '!crushometro', '!nerdometro', '!idademental', '!egoometro', '!santometro', '!gatoometro', '!nojoometro', '!bafometro', '!velhaometro'],
      utils: ['!ping', '!tempo', '!lembrete', '!buscar', '!tutorial', '!quem', '!karma', '!sorte']
    };

    const commands = categoryCommands[category] || [];

    if (commands.length === 0) {
      await this.sendMessage(context, 
        '❌ *Categoria não encontrada!*\n\n' +
        '📋 *Categorias disponíveis:*\n' +
        '• admin - Comandos de administração\n' +
        '• perfil - Perfil e dados pessoais\n' +
        '• ia_gemini - IA Gemini e conversas\n' +
        '• fofocas - Fofocas e entretenimento IA\n' +
        '• relacionamentos - Relacionamentos e matches\n' +
        '• midia - Stickers e mídia\n' +
        '• musica - Música e áudio\n' +
        '• downloads - Downloads e redes sociais\n' +
        '• brincadeiras - Comandos de brincadeiras\n' +
        '• medidores - Medidores divertidos\n' +
        '• utils - Comandos utilitários\n\n' +
        '💡 *Exemplo:* !buscar categoria admin'
      );
      return;
    }

    await this.sendMessage(context, 
      '📋 *COMANDOS DA CATEGORIA: ' + category.toUpperCase() + '*\n\n' +
      '🔍 *Comandos encontrados:* ' + commands.length + '\n\n' +
      commands.map((cmd, index) => `${index + 1}. ${cmd}`).join('\n') + '\n\n' +
      '💡 *Para usar:* Digite o comando diretamente\n' +
      '📖 *Para ajuda:* !help [comando]'
    );
  }

  private async searchCommands(context: CommandContextV2, searchTerm: string): Promise<void> {
    const allCommands = [
      // ADMINISTRAÇÃO
      { name: '!banir', category: 'admin', description: 'Bane usuário do grupo' },
      { name: '!remover', category: 'admin', description: 'Remove usuário sem banir' },
      { name: '!promover', category: 'admin', description: 'Promove usuário a admin' },
      { name: '!rebaixar', category: 'admin', description: 'Remove privilégios de admin' },
      { name: '!advertir', category: 'admin', description: 'Adverte usuário' },
      { name: '!silenciar', category: 'admin', description: 'Restringe mensagens do grupo' },
      { name: '!liberar', category: 'admin', description: 'Libera mensagens do grupo' },
      { name: '!apagar', category: 'admin', description: 'Apaga mensagens do grupo' },
      { name: '!todos', category: 'admin', description: 'Marca todos os membros' },
      { name: '!adms', category: 'admin', description: 'Marca administradores' },
      { name: '!mm', category: 'admin', description: 'Marca membros comuns' },
      { name: '!estatisticas', category: 'admin', description: 'Estatísticas do grupo' },
      { name: '!ranking', category: 'admin', description: 'Ranking de atividade' },
      { name: '!blacklist', category: 'admin', description: 'Gerencia usuários banidos' },
      { name: '!ia', category: 'admin', description: 'Controla IA no grupo' },
      { name: '!personalidade', category: 'admin', description: 'Muda personalidade da IA' },
      { name: '!bemvindo', category: 'admin', description: 'Configura boas-vindas' },
      { name: '!despedida', category: 'admin', description: 'Configura despedidas' },
      
      // USUÁRIO
      { name: '!perfil', category: 'user', description: 'Cria/atualiza perfil pessoal' },
      { name: '!meusdados', category: 'user', description: 'Mostra seus dados' },
      { name: '!verperfil', category: 'user', description: 'Vê perfil de usuário' },
      { name: '!niver', category: 'user', description: 'Cadastra aniversário' },
      { name: '!insta', category: 'user', description: 'Cadastra Instagram' },
      { name: '!relacionamento', category: 'user', description: 'Define status de relacionamento' },
      { name: '!genero', category: 'user', description: 'Define gênero' },
      { name: '!altura', category: 'user', description: 'Define altura' },
      { name: '!bio', category: 'user', description: 'Define biografia' },
      { name: '!reapresentacao', category: 'user', description: 'Marca reapresentação' },
      
      // MÍDIA & STICKERS
      { name: '!s', category: 'midia', description: 'Cria sticker de imagem/vídeo' },
      { name: '!st', category: 'midia', description: 'Sticker de texto' },
      { name: '!ssf', category: 'midia', description: 'Sticker sem fundo' },
      { name: '!emojimix', category: 'midia', description: 'Mistura dois emojis' },
      { name: '!snome', category: 'midia', description: 'Renomeia sticker' },
      { name: '!play', category: 'midia', description: 'Baixa música do YouTube' },
      { name: '!yt', category: 'midia', description: 'Baixa vídeo do YouTube' },
      { name: '!letra', category: 'midia', description: 'Busca letra de música' },
      { name: '!voz', category: 'midia', description: 'Converte texto em áudio' },
      { name: '!qualmusica', category: 'midia', description: 'Identifica música' },
      { name: '!ouvir', category: 'midia', description: 'Converte áudio em texto' },
      { name: '!fb', category: 'midia', description: 'Download do Facebook' },
      { name: '!ig', category: 'midia', description: 'Download do Instagram' },
      { name: '!x', category: 'midia', description: 'Download do X/Twitter' },
      { name: '!tk', category: 'midia', description: 'Download do TikTok' },
      { name: '!img', category: 'midia', description: 'Busca imagens' },
      
      // BRINCADEIRAS
      { name: '!par', category: 'brincadeiras', description: 'Dupla aleatória' },
      { name: '!casal', category: 'brincadeiras', description: 'Casal romântico' },
      { name: '!menage', category: 'brincadeiras', description: 'Trio aleatório' },
      { name: '!suruba', category: 'brincadeiras', description: 'Grupo de 5 pessoas' },
      { name: '!bff', category: 'brincadeiras', description: 'Melhor amigo' },
      { name: '!rival', category: 'brincadeiras', description: 'Rival' },
      { name: '!inimigo', category: 'brincadeiras', description: 'Inimigo' },
      { name: '!avd', category: 'brincadeiras', description: 'Verdade ou desafio' },
      { name: '!coinflip', category: 'brincadeiras', description: 'Cara ou coroa' },
      { name: '!ppp', category: 'brincadeiras', description: 'Pega, pensa e passa' },
      { name: '!confissao', category: 'brincadeiras', description: 'Confissão anônima' },
      { name: '!brincadeira', category: 'brincadeiras', description: 'Brincadeiras aleatórias' },
      { name: '!bam', category: 'brincadeiras', description: 'Ban falso' },
      { name: '!revomer', category: 'brincadeiras', description: 'Remoção falsa' },
      
      // MEDIDORES
      { name: '!gaydometro', category: 'medidores', description: 'Mede nível gay' },
      { name: '!cornometro', category: 'medidores', description: 'Mede nível corno' },
      { name: '!sexyometro', category: 'medidores', description: 'Mede sensualidade' },
      { name: '!crushometro', category: 'medidores', description: 'Chances com crush' },
      { name: '!nerdometro', category: 'medidores', description: 'Mede nerdice' },
      { name: '!idademental', category: 'medidores', description: 'Idade mental' },
      { name: '!egoometro', category: 'medidores', description: 'Nível de ego' },
      { name: '!santometro', category: 'medidores', description: 'Nível de santidade' },
      { name: '!gatoometro', category: 'medidores', description: 'Atratividade' },
      { name: '!nojoometro', category: 'medidores', description: 'Nível de nojo' },
      { name: '!bafometro', category: 'medidores', description: 'Nível de álcool' },
      { name: '!velhaometro', category: 'medidores', description: 'Nível de velhice' },
      
      // RELACIONAMENTOS
      { name: '!dupla', category: 'relacionamentos', description: 'Dupla dinâmica' },
      { name: '!poliamor', category: 'relacionamentos', description: 'Trio poliamoroso' },
      { name: '!amantes', category: 'relacionamentos', description: 'Amantes secretos' },
      { name: '!crushsecreto', category: 'relacionamentos', description: 'Crush anônimo' },
      { name: '!quemficacomquem', category: 'relacionamentos', description: 'Sorteia pares' },
      { name: '!conselhoamoroso', category: 'relacionamentos', description: 'Conselho amoroso' },
      { name: '!meumatch', category: 'relacionamentos', description: 'Match perfeito' },
      { name: '!fodeousome', category: 'relacionamentos', description: 'Pergunta quente' },
      
      // INTELIGÊNCIA ARTIFICIAL
      { name: '!curiosidade', category: 'ai', description: 'Curiosidade aleatória' },
      { name: '!feedback', category: 'ai', description: 'Envia feedback' },
      { name: '!diagnostico', category: 'ai', description: 'Diagnóstico pessoal' },
      { name: '!anonimato', category: 'ai', description: 'Sistema anônimo' },
      { name: '!stt', category: 'ai', description: 'Speech to text' },
      { name: '!st', category: 'ai', description: 'Sticker rápido' },
      { name: '!fofoca', category: 'ai', description: 'Fofoca com IA' },
      { name: '!intriga', category: 'ai', description: 'Intriga com IA' },
      
      // UTILITÁRIOS
      { name: '!ping', category: 'utils', description: 'Testa latência' },
      { name: '!tempo', category: 'utils', description: 'Previsão do tempo' },
      { name: '!lembrete', category: 'utils', description: 'Configura lembrete' },
      { name: '!buscar', category: 'utils', description: 'Busca comandos' },
      { name: '!tutorial', category: 'utils', description: 'Tutorial completo' },
      { name: '!reapresentacao', category: 'utils', description: 'Reapresentação' },
      { name: '!quem', category: 'utils', description: 'Escolhe pessoa aleatória' },
      { name: '!sorte', category: 'utils', description: 'Sorte do dia' },
      { name: '!karma', category: 'utils', description: 'Oráculo do karma' },
      
      // ENTRETENIMENTO
      { name: '!animes', category: 'entretenimento', description: 'Info sobre animes' },
      { name: '!filmes', category: 'entretenimento', description: 'Info sobre filmes' },
      { name: '!series', category: 'entretenimento', description: 'Info sobre séries' },
      { name: '!mangas', category: 'entretenimento', description: 'Info sobre mangás' },
      { name: '!qualanime', category: 'entretenimento', description: 'Identifica anime' }
    ];

    const results = allCommands.filter(cmd => 
      cmd.name.toLowerCase().includes(searchTerm) ||
      cmd.description.toLowerCase().includes(searchTerm) ||
      cmd.category.toLowerCase().includes(searchTerm)
    );

    if (results.length === 0) {
      await this.sendMessage(context, 
        '❌ *Nenhum comando encontrado!*\n\n' +
        '🔍 *Termo pesquisado:* ' + searchTerm + '\n\n' +
        '💡 *Dicas para buscar:*\n' +
        '• Use palavras-chave simples\n' +
        '• Tente sinônimos\n' +
        '• Use !buscar categoria [nome] para ver categorias\n' +
        '• Use !menu para ver todos os comandos\n\n' +
        '📋 *Exemplos de busca:*\n' +
        '• !buscar sticker\n' +
        '• !buscar download\n' +
        '• !buscar brincadeira\n' +
        '• !buscar admin'
      );
      return;
    }

    await this.sendMessage(context, 
      '🔍 *RESULTADOS DA BUSCA*\n\n' +
      '📝 *Termo pesquisado:* ' + searchTerm + '\n' +
      '📊 *Comandos encontrados:* ' + results.length + '\n\n' +
      results.map((cmd, index) => 
        `${index + 1}. **${cmd.name}** (${cmd.category})\n   ${cmd.description}`
      ).join('\n\n') + '\n\n' +
      '💡 *Para usar:* Digite o comando diretamente\n' +
      '📖 *Para ajuda:* !help [comando]'
    );
  }
}
