import { injectable, inject } from 'inversify';
import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { TYPES } from '@/config/container-v2';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
import { ValidationPipeline } from '@/validators/ValidationPipeline';

/**
 * 📚 COMANDO TUTORIAL - VERSÃO REFATORADA
 * 
 * Explica como usar as funcionalidades do bot, incluindo o sistema de denúncias.
 */
@injectable()
export class TutorialCommandV2 extends BaseCommandV2 {
  readonly name = 'tutorial';
  readonly description = '📚 Tutorial completo do Amanda Bot';
  readonly category = 'utils' as const;
  readonly usage = '!tutorial [seção]';
  readonly aliases = ['tuto', 'guia', 'como', 'como-usar'];
  readonly examples = [
    '!tutorial',
    '!tutorial denuncias',
    '!tutorial reacoes',
    '!tutorial admin',
    '!tutorial usuario'
  ];

  readonly permissions = {
    level: 'member' as const,
    requiresGroup: false,
    requiresUserAdmin: false,
    requiresBotAdmin: false,
    cooldown: 10 // 10 segundos de cooldown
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
        admin: false,
        blacklist: true,
        command: 'tutorialcommandv2'
      });

      if (!validation.ok) {
        console.log(`❌ [TutorialCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [TutorialCommandV2] Validação centralizada aprovada');
      const { args } = context;

      await this.reactMessage(context, '📚');

      if (!args || args.length === 0) {
        await this.showMainTutorial(context);
        return;
      }

      const section = args[0].toLowerCase();
      await this.showSectionTutorial(context, section);

    } catch (error) {
      await this.handleError(context, error, 'Erro ao exibir tutorial');
    }
  }

  /**
   * 📚 Tutorial principal
   */
  private async showMainTutorial(context: CommandContextV2): Promise<void> {
    await this.sendMessage(context,
      "📚 *TUTORIAL COMPLETO - AMANDA BOT v5.0*\n\n" +
      "🎯 *COMANDOS DISPONÍVEIS:*\n\n" +
      
      "👤 *COMANDOS BÁSICOS (Usuários)*\n" +
      "• !menu - Menu completo do bot\n" +
      "• !ping - Testa se o bot está funcionando\n" +
      "• !status - Status do sistema\n" +
      "• !perfil [texto] - Cria/edita seu perfil\n" +
      "• !verperfil @user - Vê perfil de outro usuário\n" +
      "• !meusdados - Vê seus dados salvos\n" +
      "• !niver [DD/MM] - Define seu aniversário\n" +
      "• !genero [M/F] - Define gênero no perfil\n" +
      "• !insta @usuario - Configura Instagram\n" +
      "• !reapresentacao - Marca como reapresentado\n\n" +
      
      "🎨 *STICKERS E MÍDIA*\n" +
      "• !s [texto] - Sticker de texto\n" +
      "• !s (com foto) - Sticker de imagem\n" +
      "• !simg (com sticker) - Sticker para imagem\n" +
      "• !ssf (com imagem) - Remove fundo\n" +
      "• !emojimix 😀+😍 - Mistura emojis\n" +
      "• !snome Nome,Autor - Renomeia sticker\n\n" +
      
      "🎵 *MÚSICA E DOWNLOADS*\n" +
      "• !play [nome] - Baixa música do YouTube\n" +
      "• !yt [link] - Baixa vídeo do YouTube\n" +
      "• !qualmusica - Identifica música (envie áudio)\n" +
      "• !letra [música] - Letra da música\n" +
      "• !ig [link] - Baixa do Instagram\n" +
      "• !tk [link] - Baixa do TikTok\n" +
      "• !fb [link] - Baixa do Facebook\n" +
      "• !x [link] - Baixa do X/Twitter\n\n" +
      
      "🎲 *BRINCADEIRAS E JOGOS*\n" +
      "• !avd - Verdade ou desafio\n" +
      "• !coinflip - Cara ou coroa\n" +
      "• !roletarussa - Roleta russa\n" +
      "• !ppp - Pega, pensa e passa\n" +
      "• !par - Dupla aleatória\n" +
      "• !casal - Casal romântico\n" +
      "• !menage - Trio\n" +
      "• !bff - Melhores amigos\n" +
      "• !rival - Rivaismo\n" +
      "• !amantes - Amantes secretos\n" +
      "• !poliamor - Trio poliamoroso\n" +
      "• !crushsecreto @user - Crush secreto\n\n" +
      
      "📊 *MEDIDORES DIVERTIDOS*\n" +
      "• !gaydometro @user - Nível gay\n" +
      "• !cornometro @user - Nível corno\n" +
      "• !sexyometro @user - Sensualidade\n" +
      "• !crushometro @user - Chances de crush\n" +
      "• !nerdometro @user - Nerdice\n" +
      "• !idademental @user - Idade mental\n" +
      "• !confissao - Confissões anônimas\n" +
      "• !brincadeira - Brincadeiras aleatórias\n\n" +
      
      "🤖 *INTELIGÊNCIA ARTIFICIAL*\n" +
      "• Mencione @amanda - Conversa com IA\n" +
      "• !conselho - Conselho da Amanda\n" +
      "• !motivacao - Motivação do dia\n" +
      "• !curiosidade - Curiosidade interessante\n" +
      "• !fofoca - Fofoca aleatória\n" +
      "• !intriga - Intriga picante\n\n" +
      
      "👑 *COMANDOS ADMINISTRATIVOS*\n" +
      "• !banir @user [motivo] - Bane usuário\n" +
      "• !remover @user - Remove sem banir\n" +
      "• !promover @user - Promove a admin\n" +
      "• !rebaixar @user - Remove admin\n" +
      "• !advertir @user [motivo] - Adverte membro\n" +
      "• !apagar [qtd] - Apaga mensagens\n" +
      "• !estatisticas - Stats do grupo\n" +
      "• !ranking - Ranking de atividade\n" +
      "• !bemvindo [texto] - Configura boas-vindas\n" +
      "• !despedida [texto] - Configura despedidas\n" +
      "• !ia on/off - Controla IA\n" +
      "• !person [nome] - Muda personalidade\n" +
      "• !cargo @user [cargo] - Define cargo\n" +
      "• !eventocriar [texto] - Cria evento\n" +
      "• !evento - Lista eventos\n" +
      "• !vou [código] - Confirma presença\n" +
      "• !maybe [código] - Talvez ir\n" +
      "• !nvou [código] - Não vou\n" +
      "• !fecharevento [código] - Fecha evento\n\n" +
      
      "🚨 *SISTEMA DE DENÚNCIAS*\n" +
      "• ⚠️ 🚨 ⚡ - Reaja para denunciar\n" +
      "• ❓ - Reaja para ver perfil\n\n" +
      
      "💡 *DICAS IMPORTANTES:*\n" +
      "• Use !tutorial [categoria] para detalhes\n" +
      "• Exemplos: !tutorial admin, !tutorial brincadeiras\n" +
      "• Mencione @amanda para conversar com IA\n" +
      "• Reaja com emojis para ações rápidas\n" +
      "• Comandos de admin precisam de permissão"
    );
  }

  /**
   * 🚨 Tutorial de denúncias
   */
  private async showDenunciasTutorial(context: CommandContextV2): Promise<void> {
    await this.sendMessage(context,
      "🚨 *SISTEMA DE DENÚNCIAS - TUTORIAL COMPLETO*\n\n" +
      "🎯 *Como funciona:*\n" +
      "O sistema de denúncias permite que usuários sinalizem mensagens problemáticas de forma rápida e discreta.\n\n" +
      "⚠️ *Como denunciar:*\n" +
      "1. Reaja com um dos emojis de atenção:\n" +
      "   • ⚠️ (Atenção amarela)\n" +
      "   • 🚨 (Sirene de alerta)\n" +
      "   • ⚡ (Raio de alerta)\n\n" +
      "2. O sistema automaticamente:\n" +
      "   • Detecta a reação\n" +
      "   • Captura a mensagem original\n" +
      "   • Identifica quem denunciou\n" +
      "   • Envia alerta para todos os administradores\n\n" +
      "📱 *O que acontece depois:*\n" +
      "• Administradores recebem alerta no privado\n" +
      "• Alert inclui quem denunciou e quem foi denunciado\n" +
      "• Conteúdo da mensagem é preservado\n" +
      "• Você recebe confirmação da denúncia\n\n" +
      "🔒 *Privacidade:*\n" +
      "• Sua denúncia é confidencial\n" +
      "• Apenas administradores veem o alerta\n" +
      "• O sistema não revela quem denunciou publicamente\n\n" +
      "✅ *Quando usar:*\n" +
      "• Mensagens inadequadas\n" +
      "• Spam ou flood\n" +
      "• Conteúdo ofensivo\n" +
      "• Violação das regras do grupo\n\n" +
      "💡 *Dicas importantes:*\n" +
      "• Use apenas quando necessário\n" +
      "• Não abuse do sistema\n" +
      "• Denuncie apenas conteúdo realmente problemático"
    );
  }

  /**
   * 🎭 Tutorial de reações
   */
  private async showReacoesTutorial(context: CommandContextV2): Promise<void> {
    await this.sendMessage(context,
      "🎭 *SISTEMA DE REAÇÕES - TUTORIAL COMPLETO*\n\n" +
      "🎯 *Funcionalidades disponíveis:*\n\n" +
      "❓ *Ver Perfil (❓, ?, 🤔)*\n" +
      "• Reaja com ❓ em qualquer mensagem\n" +
      "• Recebe o perfil completo do usuário\n" +
      "• Informações: nome, idade, bio, dados\n" +
      "• Enviado no privado para preservar privacidade\n\n" +
      "🚨 *Sistema de Denúncias (⚠️, 🚨, ⚡)*\n" +
      "• Reaja com emoji de atenção\n" +
      "• Sinaliza mensagem problemática\n" +
      "• Administradores recebem alerta automático\n" +
      "• Sistema de moderação proativo\n\n" +
      "💡 *Como reagir:*\n" +
      "1. Toque e segure a mensagem\n" +
      "2. Selecione o emoji desejado\n" +
      "3. Aguarde a resposta automática\n\n" +
      "🔧 *Reações inteligentes:*\n" +
      "• Sistema detecta automaticamente o tipo\n" +
      "• Processa conforme a função\n" +
      "• Resposta personalizada para cada ação\n" +
      "• Logs detalhados para administradores\n\n" +
      "📊 *Estatísticas:*\n" +
      "• Todas as reações são registradas\n" +
      "• Dados para análise de comportamento\n" +
      "• Histórico de denúncias e perfis visualizados"
    );
  }

  /**
   * 👤 Tutorial para usuários
   */
  private async showUsuarioTutorial(context: CommandContextV2): Promise<void> {
    await this.sendMessage(context,
      "👤 *TUTORIAL PARA USUÁRIOS - COMANDOS BÁSICOS*\n\n" +
      "🎯 *Comandos essenciais:*\n\n" +
      "📋 *Informações Básicas*\n" +
      "• !menu - Menu completo do bot\n" +
      "• !ping - Testa se o bot está funcionando\n" +
      "• !status - Status do sistema\n" +
      "• !tutorial - Este tutorial completo\n" +
      "• !buscar [palavra] - Busca comandos\n\n" +
      "👤 *Sistema de Perfis*\n" +
      "• !perfil [texto] - Cria/edita seu perfil\n" +
      "• !verperfil @user - Vê perfil de outro usuário\n" +
      "• !meusdados - Vê todos seus dados salvos\n" +
      "• !niver [DD/MM] - Define seu aniversário\n" +
      "• !genero [M/F] - Define gênero no perfil\n" +
      "• !insta @usuario - Configura Instagram\n" +
      "• !reapresentacao - Marca como reapresentado\n" +
      "• !relacionamento [status] - Define status\n\n" +
      "🎨 *Stickers e Mídia*\n" +
      "• !s [texto] - Sticker de texto\n" +
      "• !s (com foto) - Sticker de imagem\n" +
      "• !simg (com sticker) - Sticker para imagem\n" +
      "• !ssf (com imagem) - Remove fundo\n" +
      "• !emojimix 😀+😍 - Mistura emojis\n" +
      "• !snome Nome,Autor - Renomeia sticker\n\n" +
      "🎵 *Música e Downloads*\n" +
      "• !play [nome] - Baixa música do YouTube\n" +
      "• !yt [link] - Baixa vídeo do YouTube\n" +
      "• !qualmusica - Identifica música (envie áudio)\n" +
      "• !letra [música] - Letra da música\n" +
      "• !ig [link] - Baixa do Instagram\n" +
      "• !tk [link] - Baixa do TikTok\n" +
      "• !fb [link] - Baixa do Facebook\n" +
      "• !x [link] - Baixa do X/Twitter\n\n" +
      "🎲 *Brincadeiras e Jogos*\n" +
      "• !avd - Verdade ou desafio\n" +
      "• !coinflip - Cara ou coroa\n" +
      "• !roletarussa - Roleta russa\n" +
      "• !ppp - Pega, pensa e passa\n" +
      "• !par - Dupla aleatória\n" +
      "• !casal - Casal romântico\n" +
      "• !menage - Trio\n" +
      "• !bff - Melhores amigos\n" +
      "• !rival - Rivaismo\n" +
      "• !amantes - Amantes secretos\n" +
      "• !poliamor - Trio poliamoroso\n" +
      "• !crushsecreto @user - Crush secreto\n\n" +
      "📊 *Medidores Divertidos*\n" +
      "• !gaydometro @user - Nível gay\n" +
      "• !cornometro @user - Nível corno\n" +
      "• !sexyometro @user - Sensualidade\n" +
      "• !crushometro @user - Chances de crush\n" +
      "• !nerdometro @user - Nerdice\n" +
      "• !idademental @user - Idade mental\n" +
      "• !confissao - Confissões anônimas\n" +
      "• !brincadeira - Brincadeiras aleatórias\n\n" +
      "🤖 *Inteligência Artificial*\n" +
      "• Mencione @amanda - Conversa com IA\n" +
      "• !conselho - Conselho da Amanda\n" +
      "• !motivacao - Motivação do dia\n" +
      "• !curiosidade - Curiosidade interessante\n" +
      "• !fofoca - Fofoca aleatória\n" +
      "• !intriga - Intriga picante\n\n" +
      "💡 *Dicas importantes:*\n" +
      "• Mencione @amanda para conversar com IA\n" +
      "• Reaja com ❓ para ver perfis\n" +
      "• Reaja com ⚠️ 🚨 ⚡ para denunciar\n" +
      "• Use comandos com responsabilidade\n" +
      "• Alguns comandos são apenas para diversão"
    );
  }

  /**
   * 👑 Tutorial para administradores
   */
  private async showAdminTutorial(context: CommandContextV2): Promise<void> {
    await this.sendMessage(context,
      "👑 *TUTORIAL PARA ADMINISTRADORES*\n\n" +
      "🎯 *Comandos administrativos essenciais:*\n\n" +
      "👥 *Gerenciamento de Membros*\n" +
      "• !banir @user [motivo] - Bane usuário\n" +
      "• !remover @user - Remove sem banir\n" +
      "• !promover @user - Promove a admin\n" +
      "• !rebaixar @user - Remove admin\n" +
      "• !advertir @user [motivo] - Adverte membro\n" +
      "• !cargo @user [cargo] - Define cargo personalizado\n" +
      "• !blacklist - Gerencia lista de banidos\n" +
      "• !silenciar - Restringe mensagens\n" +
      "• !liberar - Libera mensagens\n\n" +
      "🚨 *Sistema de Denúncias*\n" +
      "• ⚠️ 🚨 ⚡ - Reações detectam denúncias\n" +
      "• Alertas automáticos para todos os admins\n" +
      "• Sistema de moderação proativo\n" +
      "• Logs detalhados de todas as ações\n\n" +
      "📊 *Estatísticas e Relatórios*\n" +
      "• !estatisticas - Stats completas do grupo\n" +
      "• !ranking - Ranking de atividade\n" +
      "• !topativos - Membros mais ativos\n" +
      "• !logs - Análise de logs do sistema\n" +
      "• !resumo - Resumo jornalístico do grupo\n\n" +
      "🎉 *Configurações do Grupo*\n" +
      "• !bemvindo [texto] - Configura boas-vindas\n" +
      "• !despedida [texto] - Configura despedidas\n" +
      "• !grupo info - Informações do grupo\n" +
      "• !grupo config - Configurações avançadas\n\n" +
      "🤖 *Sistema de IA*\n" +
      "• !ia on/off - Liga/desliga IA\n" +
      "• !ia status - Status da IA\n" +
      "• !person [nome] - Muda personalidade\n" +
      "• !person listar - Lista personalidades\n" +
      "• !status_ia - Status detalhado\n\n" +
      "🎊 *Sistema de Eventos*\n" +
      "• !eventocriar [texto] - Cria evento\n" +
      "• !evento - Lista eventos ativos\n" +
      "• !evento [código] - Mostra evento específico\n" +
      "• !vou [código] - Confirma presença\n" +
      "• !maybe [código] - Talvez ir\n" +
      "• !nvou [código] - Não vou\n" +
      "• !fecharevento [código] - Fecha evento\n" +
      "• !fecharevento todos - Fecha todos\n\n" +
      "🔧 *Ferramentas de Moderação*\n" +
      "• !apagar [qtd] - Apaga mensagens\n" +
      "• !apagar todos - Apaga todas as mensagens\n" +
      "• !apagar limpar - Limpa histórico\n" +
      "• !todos [msg] - Marca todos os membros\n" +
      "• !adms [msg] - Marca apenas admins\n\n" +
      "🎭 *Personalização*\n" +
      "• !banirfig - Configura figura de ban\n" +
      "• !removerfig - Configura figura de remoção\n" +
      "• !teststicker - Testa figurinhas salvas\n" +
      "• !banfig reset - Remove figura personalizada\n\n" +
      "💡 *Dicas para administradores:*\n" +
      "• Monitore denúncias regularmente\n" +
      "• Use sistema de advertências\n" +
      "• Configure boas-vindas personalizadas\n" +
      "• Mantenha grupo organizado\n" +
      "• Use eventos para engajamento\n" +
      "• Personalize com figurinhas"
    );
  }

  /**
   * 📚 Mostrar tutorial por seção
   */
  private async showSectionTutorial(context: CommandContextV2, section: string): Promise<void> {
    switch (section) {
      case 'denuncias':
      case 'denúncia':
      case 'denuncia':
        await this.showDenunciasTutorial(context);
        break;
      
      case 'reacoes':
      case 'reações':
      case 'reacao':
      case 'reação':
        await this.showReacoesTutorial(context);
        break;
      
      case 'usuario':
      case 'usuário':
      case 'user':
        await this.showUsuarioTutorial(context);
        break;
      
      case 'admin':
      case 'administrador':
      case 'adm':
        await this.showAdminTutorial(context);
        break;
      
      case 'moderacao':
      case 'moderação':
      case 'mod':
        await this.showModeracaoTutorial(context);
        break;
      
      case 'perfil':
      case 'profile':
        await this.showPerfilTutorial(context);
        break;
      
      case 'stickers':
      case 'sticker':
        await this.showStickersTutorial(context);
        break;
      
      case 'ia':
      case 'ai':
      case 'inteligencia':
        await this.showIATutorial(context);
        break;
      
      case 'download':
      case 'downloads':
        await this.showDownloadTutorial(context);
        break;
      
      case 'brincadeiras':
      case 'diversao':
        await this.showBrincadeirasTutorial(context);
        break;
      
      case 'musica':
      case 'música':
      case 'music':
        await this.showMusicaTutorial(context);
        break;
      
      case 'downloads':
      case 'download':
        await this.showDownloadTutorial(context);
        break;
      
      case 'stickers':
      case 'sticker':
        await this.showStickersTutorial(context);
        break;
      
      default:
        await this.sendMessage(context,
          "❌ *Seção não encontrada!*\n\n" +
          "📋 *Seções disponíveis:*\n" +
          "• denuncias - Sistema de denúncias\n" +
          "• reacoes - Sistema de reações\n" +
          "• usuario - Comandos para usuários\n" +
          "• admin - Comandos administrativos\n" +
          "• moderacao - Ferramentas de moderação\n" +
          "• perfil - Sistema de perfis\n" +
          "• stickers - Criar stickers\n" +
          "• musica - Sistema de música\n" +
          "• downloads - Downloads de mídia\n" +
          "• brincadeiras - Comandos divertidos\n" +
          "• ia - Inteligência Artificial\n\n" +
          "💡 *Exemplo:* !tutorial denuncias"
        );
    }
  }

  /**
   * 🛡️ Tutorial de moderação
   */
  private async showModeracaoTutorial(context: CommandContextV2): Promise<void> {
    await this.sendMessage(context,
      "🛡️ *FERRAMENTAS DE MODERAÇÃO - TUTORIAL*\n\n" +
      "🎯 *Sistema de Denúncias Automático:*\n\n" +
      "🚨 *Como funciona:*\n" +
      "• Usuários reagem com ⚠️, 🚨 ou ⚡\n" +
      "• Sistema detecta automaticamente\n" +
      "• Alertas enviados para todos os admins\n" +
      "• Informações completas da denúncia\n\n" +
      "📱 *O que você recebe:*\n" +
      "• Quem denunciou (privado)\n" +
      "• Usuário denunciado\n" +
      "• Conteúdo da mensagem\n" +
      "• Horário da denúncia\n" +
      "• ID da mensagem para referência\n\n" +
      "⚡ *Ações recomendadas:*\n" +
      "• Verifique a mensagem denunciada\n" +
      "• Analise se há violação das regras\n" +
      "• Tome medidas apropriadas\n" +
      "• Use !advertir ou !banir se necessário\n\n" +
      "🔧 *Comandos de moderação:*\n" +
      "• !advertir @user [motivo] - Adverte\n" +
      "• !banir @user [motivo] - Bane\n" +
      "• !remover @user - Remove temporariamente\n" +
      "• !silenciar - Restringe mensagens\n\n" +
      "📊 *Monitoramento:*\n" +
      "• !estatisticas - Ver atividade do grupo\n" +
      "• !ranking - Usuários mais ativos\n" +
      "• !blacklist - Lista de banidos\n\n" +
      "💡 *Dicas de moderação:*\n" +
      "• Seja justo e consistente\n" +
      "• Explique as regras claramente\n" +
      "• Use o sistema de advertências\n" +
      "• Monitore denúncias regularmente"
    );
  }

  /**
   * 👤 Tutorial de perfis
   */
  private async showPerfilTutorial(context: CommandContextV2): Promise<void> {
    await this.sendMessage(context,
      "👤 *SISTEMA DE PERFIS - TUTORIAL*\n\n" +
      "🎯 *Como criar seu perfil:*\n\n" +
      "📝 *Comando básico:*\n" +
      "• !perfil [texto sobre você]\n" +
      "• Exemplo: !perfil Sou estudante de engenharia, gosto de música\n\n" +
      "📊 *Informações adicionais:*\n" +
      "• !niver [DD/MM] - Define aniversário\n" +
      "• !genero [M/F] - Define gênero\n" +
      "• !altura [cm] - Define altura\n" +
      "• !bio [texto] - Biografia detalhada\n" +
      "• !insta @usuario - Instagram\n" +
      "• !time [nome] - Time de futebol\n\n" +
      "👀 *Como ver perfis:*\n" +
      "• !verperfil @usuario - Vê perfil completo\n" +
      "• Reaja com ❓ em mensagem - Vê perfil do autor\n" +
      "• Perfil enviado no privado para privacidade\n\n" +
      "📱 *Seus dados:*\n" +
      "• !meusdados - Vê tudo que foi salvo\n" +
      "• !perfil - Edita seu perfil principal\n\n" +
      "💡 *Dicas:*\n" +
      "• Seja criativo na descrição\n" +
      "• Mantenha informações atualizadas\n" +
      "• Use o sistema para conhecer outros usuários\n" +
      "• Perfis são visíveis apenas para quem solicita"
    );
  }

  /**
   * 🎨 Tutorial de stickers
   */
  private async showStickersTutorial(context: CommandContextV2): Promise<void> {
    await this.sendMessage(context,
      "🎨 *SISTEMA DE STICKERS - TUTORIAL*\n\n" +
      "🎯 *Tipos de stickers disponíveis:*\n\n" +
      "📝 *Sticker de texto:*\n" +
      "• !s [texto] - Cria sticker com texto\n" +
      "• Exemplo: !s Olá mundo!\n" +
      "• Fonte personalizada e cores\n\n" +
      "🖼️ *Sticker de imagem:*\n" +
      "• !s (com foto) - Sticker de imagem\n" +
      "• !s 1 (com imagem) - Sticker circular\n" +
      "• !s 2 (com imagem) - Sticker proporcional\n\n" +
      "🔄 *Conversões:*\n" +
      "• !simg (com sticker) - Sticker para imagem\n" +
      "• !ssf (com imagem) - Remove fundo\n\n" +
      "🎭 *Recursos especiais:*\n" +
      "• !emojimix 😀+😍 - Mistura emojis\n" +
      "• !snome Nome,Autor - Renomeia sticker\n\n" +
      "🎨 *Personalização:*\n" +
      "• Fontes: Arial, Times, Comic Sans\n" +
      "• Cores personalizáveis\n" +
      "• Tamanhos diferentes\n" +
      "• Qualidade otimizada\n\n" +
      "💡 *Dicas:*\n" +
      "• Use imagens de boa qualidade\n" +
      "• Textos curtos ficam melhores\n" +
      "• Experimente diferentes tipos\n" +
      "• Qualidade automática otimizada"
    );
  }

  /**
   * 🤖 Tutorial de IA
   */
  private async showIATutorial(context: CommandContextV2): Promise<void> {
    await this.sendMessage(context,
      "🤖 *INTELIGÊNCIA ARTIFICIAL - TUTORIAL*\n\n" +
      "🎯 *Como usar a IA:*\n\n" +
      "💬 *Conversação:*\n" +
      "• Mencione @amanda para conversar\n" +
      "• Pergunte qualquer coisa\n" +
      "• Receba respostas inteligentes\n\n" +
      "🎭 *Personalidades:*\n" +
      "• !personalidade - Muda personalidade\n" +
      "• 28+ personalidades disponíveis\n" +
      "• Cada uma com estilo único\n\n" +
      "📊 *Comandos de IA:*\n" +
      "• !ia on/off - Liga/desliga IA\n" +
      "• !conselho - Conselho da Amanda\n" +
      "• !motivacao - Motivação do dia\n" +
      "• !curiosidade - Curiosidade interessante\n" +
      "• !fofoca - Fofoca aleatória\n\n" +
      "🔧 *Para administradores:*\n" +
      "• !ia status - Status do sistema\n" +
      "• !iaconfig - Configurações avançadas\n" +
      "• !statusia - Informações técnicas\n\n" +
      "💡 *Dicas:*\n" +
      "• Seja específico nas perguntas\n" +
      "• Experimente diferentes personalidades\n" +
      "• A IA aprende com o contexto\n" +
      "• Use para diversão e aprendizado"
    );
  }

  /**
   * 📥 Tutorial de downloads
   */
  private async showDownloadTutorial(context: CommandContextV2): Promise<void> {
    await this.sendMessage(context,
      "📥 *SISTEMA DE DOWNLOADS - TUTORIAL*\n\n" +
      "🎯 *Plataformas suportadas:*\n\n" +
      "🎵 *YouTube:*\n" +
      "• !play [nome] - Baixa música\n" +
      "• !yt [link] - Baixa vídeo\n" +
      "• !letra [música] - Letra da música\n\n" +
      "📱 *Redes Sociais:*\n" +
      "• !ig [link] - Instagram\n" +
      "• !tk [link] - TikTok\n" +
      "• !fb [link] - Facebook\n" +
      "• !x [link] - X/Twitter\n\n" +
      "🎧 *Identificação:*\n" +
      "• !qualmusica - Identifica música\n" +
      "• Envie áudio para análise\n" +
      "• Receba nome e artista\n\n" +
      "🖼️ *Imagens:*\n" +
      "• !img [tema] - Busca imagens\n" +
      "• !qualanime - Identifica anime\n" +
      "• Análise de imagens com IA\n\n" +
      "💡 *Dicas:*\n" +
      "• Use links diretos quando possível\n" +
      "• Qualidade automática otimizada\n" +
      "• Downloads rápidos e seguros\n" +
      "• Suporte a vários formatos"
    );
  }

  /**
   * 🎵 Tutorial de música
   */
  private async showMusicaTutorial(context: CommandContextV2): Promise<void> {
    await this.sendMessage(context,
      "🎵 *SISTEMA DE MÚSICA - TUTORIAL*\n\n" +
      "🎯 *Funcionalidades disponíveis:*\n\n" +
      "🎶 *Download de Música:*\n" +
      "• !play [nome da música] - Baixa música do YouTube\n" +
      "• !play [artista - música] - Busca específica\n" +
      "• !play [URL do YouTube] - Baixa por link\n" +
      "• Sistema automático de busca e download\n" +
      "• Qualidade otimizada automaticamente\n\n" +
      "🎧 *Identificação de Música:*\n" +
      "• !qualmusica - Identifica música pelo áudio\n" +
      "• Envie um áudio para análise\n" +
      "• Receba nome, artista e informações\n" +
      "• Sistema de reconhecimento avançado\n\n" +
      "📝 *Letras de Música:*\n" +
      "• !letra [nome da música] - Busca letra\n" +
      "• !letra [artista - música] - Busca específica\n" +
      "• Letras completas e formatadas\n" +
      "• Sistema de busca inteligente\n\n" +
      "🎬 *Downloads de Vídeo:*\n" +
      "• !yt [link] - Baixa vídeo do YouTube\n" +
      "• Suporte a diferentes qualidades\n" +
      "• Conversão automática de formato\n" +
      "• Download rápido e seguro\n\n" +
      "💡 *Dicas importantes:*\n" +
      "• Use nomes específicos para melhor resultado\n" +
      "• Links diretos funcionam melhor\n" +
      "• Qualidade é otimizada automaticamente\n" +
      "• Downloads são feitos de forma segura\n" +
      "• Sistema funciona 24/7"
    );
  }

  /**
   * 🎲 Tutorial de brincadeiras
   */
  private async showBrincadeirasTutorial(context: CommandContextV2): Promise<void> {
    await this.sendMessage(context,
      "🎲 *COMANDOS DIVERTIDOS - TUTORIAL*\n\n" +
      "🎯 *Brincadeiras disponíveis:*\n\n" +
      "🎮 *Jogos Clássicos:*\n" +
      "• !avd - Verdade ou desafio\n" +
      "• !coinflip - Cara ou coroa\n" +
      "• !roletarussa - Roleta russa\n" +
      "• !ppp - Pega, pensa e passa\n\n" +
      "💕 *Relacionamentos Divertidos:*\n" +
      "• !par - Dupla aleatória\n" +
      "• !casal - Casal romântico\n" +
      "• !menage - Trio\n" +
      "• !poliamor - Trio poliamoroso\n" +
      "• !bff - Melhores amigos aleatórios\n" +
      "• !rival - Rivaismo aleatório\n" +
      "• !amantes - Amantes secretos\n" +
      "• !crushsecreto @user - Revela crush secreto\n\n" +
      "📊 *Medidores Divertidos:*\n" +
      "• !gaydometro @user - Nível gay\n" +
      "• !cornometro @user - Nível corno\n" +
      "• !sexyometro @user - Sensualidade\n" +
      "• !crushometro @user - Chances de crush\n" +
      "• !nerdometro @user - Nível de nerdice\n" +
      "• !idademental @user - Idade mental\n\n" +
      "🎭 *Diversão e Confissões:*\n" +
      "• !confissao - Confissões anônimas\n" +
      "• !brincadeira - Brincadeiras aleatórias\n" +
      "• !bam @user - Ban falso (simulação)\n" +
      "• !revomer @user - Remoção falsa (simulação)\n\n" +
      "🤖 *IA Divertida:*\n" +
      "• !fofoca - Fofoca aleatória com IA\n" +
      "• !intriga - Intriga picante com IA\n" +
      "• !conselho - Conselho da Amanda\n" +
      "• !motivacao - Motivação do dia\n" +
      "• !curiosidade - Curiosidade interessante\n\n" +
      "💡 *Dicas importantes:*\n" +
      "• Use com moderação e respeito\n" +
      "• Divirta-se com responsabilidade\n" +
      "• Respeite outros usuários\n" +
      "• Alguns comandos são apenas para diversão\n" +
      "• Não use para ofender ou constranger\n" +
      "• Mencione @amanda para conversar com IA"
    );
  }
}
