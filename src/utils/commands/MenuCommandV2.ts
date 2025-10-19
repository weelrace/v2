import { injectable } from 'inversify';
import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';

@injectable()
export class MenuCommandV2 extends BaseCommandV2 {
  readonly name = 'menu';
  readonly description = '📋 Menu principal do Amanda Bot v5.0';
  readonly category = 'utils' as const;
  readonly usage = '!menu [número]';
  readonly aliases = ['help', 'ajuda', 'comandos'];
  readonly examples = ['!menu', '!menu 1', '!help'];

  readonly permissions = {
    level: 'member' as const,
    requiresGroup: false,
    requiresUserAdmin: false,
    requiresBotAdmin: false,
    cooldown: 0 // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE
  };

  async execute(context: CommandContextV2): Promise<void> {
    try {
      const { args } = context;

      await this.reactMessage(context, '📋');

      if (!args || args.length === 0) {
        await this.sendMessage(context, 
          "🧸 *AMANDA BOT v5.0.0 - MENU PRINCIPAL*\n\n" +
          "👨‍💻 *Criado por Wellington*\n" +
          "📱 @weelrib | 📞 (21) 96723-3931\n\n" +
          "❓ *PRECISA DE AJUDA?*\n" +
          "Grupo de suporte:\n" +
          "https://chat.whatsapp.com/Ij8jDYWl8646xwp8n60NQs\n\n" +
          "📱 *Otimizado para celular*\n" +
          "🎯 Digite !menu [categoria] para ver comandos específicos\n" +
          "📊 Total: 200+ comandos disponíveis\n\n" +
          "━━━━━━━━━━━━━━━━━━━━━━\n\n" +
          "🔧 *ADMINISTRAÇÃO*\n" +
          "**!banir** @user [motivo]\n" +
          "Bane usuário permanentemente\n\n" +
          "**!remover** @user\n" +
          "Remove sem banir\n\n" +
          "**!desbanir** @user\n" +
          "Remove ban\n\n" +
          "**!promover** @user\n" +
          "Promove a admin\n\n" +
          "**!rebaixar** @user\n" +
          "Remove admin\n\n" +
          "**!advertir** @user [motivo]\n" +
          "Adverte usuário\n\n" +
          "**!zeraravisos** @user\n" +
          "Zera avisos\n\n" +
          "**!mutar** on/off\n" +
          "Controla comandos de membros\n\n" +
          "**!silenciar** [motivo]\n" +
          "Fecha grupo (só admins)\n\n" +
          "**!liberar**\n" +
          "Libera grupo silenciado\n\n" +
          "**!apagar** [qtd]\n" +
          "Apaga mensagens\n\n" +
          "**!todos** [msg]\n" +
          "Marca todos\n\n" +
          "**!adms** [msg]\n" +
          "Marca admins\n\n" +
          "**!mm** [msg]\n" +
          "Marca membros\n\n" +
          "**!estatisticas**\n" +
          "Stats do grupo\n\n" +
          "**!ranking**\n" +
          "Ranking de atividade\n\n" +
          "**!topativos**\n" +
          "Top mais ativos\n\n" +
          "**!blacklist**\n" +
          "Gerencia banidos\n\n" +
          "**!logs**\n" +
          "Analisa logs do sistema\n\n" +
          "**!resumo**\n" +
          "Resumo de atividades\n\n" +
          "**!ia** on/off\n" +
          "Controla IA\n\n" +
          "**!personalidade**\n" +
          "Muda personalidade\n\n" +
          "**!bemvindo** [texto]\n" +
          "Boas-vindas\n\n" +
          "**!despedida** [texto]\n" +
          "Despedidas\n\n" +
          "**!grupo**\n" +
          "Configurações do grupo\n\n" +
          "**!midia** on/off\n" +
          "Controla mídia\n\n" +
          "**!link** on/off\n" +
          "Controla links\n\n" +
          "**!palavrasproibidas**\n" +
          "Gerencia palavras\n\n" +
          "**!historico** @user\n" +
          "Histórico do usuário\n\n" +
          "**!dados**\n" +
          "Dados do grupo\n\n" +
          "**!comandos**\n" +
          "Lista comandos\n\n" +
          "**!reload**\n" +
          "Recarrega sistema\n\n" +
          "**!mudarfoto**\n" +
          "Muda foto do grupo\n\n" +
          "**!adicionar** @user\n" +
          "Adiciona usuário\n\n" +
          "**!feedback** [msg]\n" +
          "Envia feedback\n\n" +
          "⚠️ *Reações*\n" +
          "Sistema de denúncias automático\n\n" +
          "━━━━━━━━━━━━━━━━━━━━━━\n\n" +
          "👤 *PERFIL & DADOS PESSOAIS*\n" +
          "**!perfil** [texto]\n" +
          "Seu perfil\n\n" +
          "**!meusdados**\n" +
          "Seus dados\n\n" +
          "**!verperfil** @user\n" +
          "Vê perfil\n\n" +
          "**!listarperfis**\n" +
          "Lista todos os perfis\n\n" +
          "**!semperfil**\n" +
          "Usuários sem perfil\n\n" +
          "**!niver** [DD/MM]\n" +
          "Aniversário\n\n" +
          "**!niver**\n" +
          "Aniversariantes\n\n" +
          "**!niverexcluir**\n" +
          "Remove aniversário\n\n" +
          "**!insta** @user\n" +
          "Instagram\n\n" +
          "**!relacionamento** [status]\n" +
          "Status\n\n" +
          "**!genero** [M/F]\n" +
          "Gênero\n\n" +
          "**!altura** [cm]\n" +
          "Altura\n\n" +
          "**!bio** [texto]\n" +
          "Biografia\n\n" +
          "**!reapresentacao**\n" +
          "Marca reapresentação\n\n" +
          "**!signos**\n" +
          "Lista signos\n\n" +
          "**!signolista**\n" +
          "Lista por signo\n\n" +
          "**!status**\n" +
          "Status do usuário\n\n" +
          "━━━━━━━━━━━━━━━━━━━━━━\n\n" +
          "🤖 *IA GEMINI - CONVERSAS*\n" +
          "**!ia** on/off\n" +
          "Liga/desliga IA\n\n" +
          "**!personalidade** [nome]\n" +
          "Muda personalidade\n\n" +
          "**!curiosidade**\n" +
          "Curiosidade\n\n" +
          "**!diagnostico**\n" +
          "Diagnóstico\n\n" +
          "**!anonimato**\n" +
          "Sistema anônimo\n\n" +
          "**!conselho**\n" +
          "Conselho Amanda\n\n" +
          "**!motivacao**\n" +
          "Motivação do dia\n\n" +
          "**!stt**\n" +
          "Speech to text\n\n" +
          "**!tts** [texto]\n" +
          "Texto para áudio\n\n" +
          "**!karma**\n" +
          "Oráculo do karma\n\n" +
          "**!sorte**\n" +
          "Sorte do dia\n\n" +
          "━━━━━━━━━━━━━━━━━━━━━━\n\n" +
          "🎭 *FOFOCAS & ENTRETENIMENTO IA*\n" +
          "**!fofoca**\n" +
          "Fofoca aleatória\n\n" +
          "**!intriga**\n" +
          "Intriga picante\n\n" +
          "**!animes** [nome]\n" +
          "Info anime\n\n" +
          "**!filmes** [nome]\n" +
          "Info filme\n\n" +
          "**!series** [nome]\n" +
          "Info série\n\n" +
          "**!mangas** [nome]\n" +
          "Info mangá\n\n" +
          "**!qualanime**\n" +
          "Identifica anime\n\n" +
          "**!brincadeira**\n" +
          "Brincadeiras aleatórias\n\n" +
          "━━━━━━━━━━━━━━━━━━━━━━\n\n" +
 +
          "━━━━━━━━━━━━━━━━━━━━━━\n\n" +
          "💕 *RELACIONAMENTOS & MATCHES*\n" +
          "**!dupla**\n" +
          "Dupla dinâmica\n\n" +
          "**!poliamor**\n" +
          "Trio poliamoroso\n\n" +
          "**!amantes**\n" +
          "Amantes secretos\n\n" +
          "**!crushsecreto** @user\n" +
          "Crush anônimo\n\n" +
          "**!quemficacomquem**\n" +
          "Sorteia pares\n\n" +
          "**!conselhoamoroso**\n" +
          "Conselho amoroso\n\n" +
          "**!meumatch**\n" +
          "Match perfeito\n\n" +
          "**!fodeousome** @user\n" +
          "Pergunta quente\n\n" +
          "**!bff** @user\n" +
          "Melhor amigo\n\n" +
          "**!rival** @user\n" +
          "Rival\n\n" +
          "**!inimigo** @user\n" +
          "Inimigo\n\n" +
          "━━━━━━━━━━━━━━━━━━━━━━\n\n" +
          "🎨 *MÍDIA & STICKERS*\n" +
          "**!s** [texto]\n" +
          "Sticker de texto\n\n" +
          "**!s** (com mídia)\n" +
          "Sticker de foto/vídeo\n\n" +
          "**!s 1** (com imagem)\n" +
          "Sticker circular\n\n" +
          "**!s 2** (com imagem)\n" +
          "Sticker proporcional\n\n" +
          "**!simg** (com sticker)\n" +
          "Sticker para imagem\n\n" +
          "**!ssf** (com imagem)\n" +
          "Remove fundo\n\n" +
          "**!emojimix** 😀+😍\n" +
          "Mistura emojis\n\n" +
          "**!snome** pack,autor\n" +
          "Renomeia sticker\n\n" +
          "**!st**\n" +
          "Sticker rápido\n\n" +
          "━━━━━━━━━━━━━━━━━━━━━━\n\n" +
          "🎵 *MÚSICA & ÁUDIO*\n" +
          "**!play** [nome]\n" +
          "Baixa música YouTube\n\n" +
          "**!yt** [nome]\n" +
          "Baixa vídeo YouTube\n\n" +
          "**!letra** [nome]\n" +
          "Letra da música\n\n" +
          "**!voz** [texto]\n" +
          "Texto em áudio\n\n" +
          "**!qualmusica**\n" +
          "Identifica música\n\n" +
          "**!ouvir**\n" +
          "Áudio em texto\n\n" +
          "━━━━━━━━━━━━━━━━━━━━━━\n\n" +
          "📱 *DOWNLOADS & REDES SOCIAIS*\n" +
          "**!fb** [link]\n" +
          "Baixa Facebook\n\n" +
          "**!ig** [link]\n" +
          "Baixa Instagram\n\n" +
          "**!x** [link]\n" +
          "Baixa X/Twitter\n\n" +
          "**!tk** [link]\n" +
          "Baixa TikTok\n\n" +
          "**!img** [tema]\n" +
          "Busca imagens\n\n" +
          "━━━━━━━━━━━━━━━━━━━━━━\n\n" +
          "🎲 *BRINCADEIRAS & JOGOS*\n" +
          "**!par**\n" +
          "Dupla aleatória\n\n" +
          "**!casal**\n" +
          "Casal romântico\n\n" +
          "**!menage**\n" +
          "Trio\n\n" +
          "**!suruba**\n" +
          "Grupo de 5\n\n" +
          "**!avd**\n" +
          "Verdade ou desafio\n\n" +
 +
          "**!coinflip**\n" +
          "Cara ou coroa\n\n" +
          "**!ppp**\n" +
          "Pega, pensa e passa\n\n" +
          "**!confissao**\n" +
          "Confissões anônimas\n\n" +
          "**!brincadeira**\n" +
          "Brincadeiras\n\n" +
          "**!bam** @user\n" +
          "Ban falso\n\n" +
          "**!revomer** @user\n" +
          "Remoção falsa\n\n" +
          "**!sortear** [opções]\n" +
          "Sorteia entre opções\n\n" +
          "━━━━━━━━━━━━━━━━━━━━━━\n\n" +
          "📊 *MEDIDORES DIVERTIDOS*\n" +
          "**!gaydometro** @user\n" +
          "Nível gay\n\n" +
          "**!cornometro** @user\n" +
          "Nível corno\n\n" +
          "**!sexyometro** @user\n" +
          "Sensualidade\n\n" +
          "**!crushometro** @user\n" +
          "Chances crush\n\n" +
          "**!nerdometro** @user\n" +
          "Nerdice\n\n" +
          "**!idademental** @user\n" +
          "Idade mental\n\n" +
          "**!egoometro** @user\n" +
          "Ego\n\n" +
          "**!santometro** @user\n" +
          "Santidade\n\n" +
          "**!gatoometro** @user\n" +
          "Atratividade\n\n" +
          "**!nojoometro** @user\n" +
          "Nível nojo\n\n" +
          "**!bafometro** @user\n" +
          "Nível álcool\n\n" +
          "**!velhaometro** @user\n" +
          "Velhice\n\n" +
          "**!mentiroso** @user\n" +
          "Detecta mentirosos\n\n" +
          "━━━━━━━━━━━━━━━━━━━━━━\n\n" +
          "🛠️ *UTILITÁRIOS*\n" +
          "**!ping**\n" +
          "Testa latência\n\n" +
          "**!tempo** [cidade]\n" +
          "Previsão tempo\n\n" +
          "**!lembrete** [texto]\n" +
          "Configura lembrete\n\n" +
          "**!buscar** [palavra]\n" +
          "Busca comandos\n\n" +
          "**!tutorial**\n" +
          "Tutorial completo\n\n" +
          "**!quem**\n" +
          "Escolhe aleatório\n\n" +
          "**!karma**\n" +
          "Oráculo do karma\n\n" +
          "**!sorte**\n" +
          "Sorte do dia\n\n" +
          "━━━━━━━━━━━━━━━━━━━━━━\n\n" +
          "💡 *DICAS IMPORTANTES*\n" +
          "• Mencione @amanda para conversar\n" +
          "• Reaja com ❓ para ver perfis\n" +
          "• Reaja com ⚠️ para denunciar mensagens\n" +
          "• Use !buscar [palavra] para encontrar comandos\n" +
          "• Digite !tutorial para aprender a usar o bot\n" +
          "• Digite !menu [categoria] para submenus\n" +
          "• Comandos admin precisam de permissão\n" +
          "• Sistema de cooldown para evitar spam\n\n" +
          "🤖 *Amanda - Sua assistente inteligente!*\n" +
          "💖 *Desenvolvido com amor por Wellington*"
        );
        return;
      }

      const subMenuType = (args && args[0]).toLowerCase();

      switch (subMenuType) {
        case 'admin':
          await this.sendMessage(context, 
            "🔧 *COMANDOS ADMINISTRATIVOS*\n" +
            "👮‍♀️ Para administradores do grupo\n\n" +
            "━━━━━━━━━━━━━━━━━━━━━━\n\n" +
            "👥 *Gerenciamento de Membros*\n" +
            "**!banir** @user [motivo]\n" +
            "Bane permanentemente\n\n" +
            "**!desbanir** @user\n" +
            "Remove da blacklist\n\n" +
            "**!remover** @user\n" +
            "Remove temporariamente\n\n" +
            "**!promover** @user\n" +
            "Promove a admin\n\n" +
            "**!rebaixar** @user\n" +
            "Remove admin\n\n" +
            "**!mutar** on/off\n" +
            "Controla comandos de membros\n\n" +
            "**!silenciar** [motivo]\n" +
            "Fecha grupo (só admins)\n\n" +
            "**!liberar**\n" +
            "Libera grupo silenciado\n\n" +
            "⚠️ *Sistema de Advertências*\n" +
            "**!adv** @user [motivo]\n" +
            "Adverte membro\n\n" +
            "**!avisos** @user\n" +
            "Lista advertências\n\n" +
            "**!zeraravisos** @user\n" +
            "Remove advertências\n\n" +
            "🚨 *Sistema de Denúncias*\n" +
            "⚠️ *Reação*\n" +
            "Denuncia mensagem\n\n" +
            "🚨 *Reação*\n" +
            "Alerta de denúncia\n\n" +
            "⚡ *Reação*\n" +
            "Sinaliza problema\n\n" +
            "Alertas automáticos para admins\n\n" +
            "🚫 *Blacklist e Filtros*\n" +
            "**!blacklist**\n" +
            "Gerencia banidos\n\n" +
            "**!antilink**\n" +
            "Proteção de links\n\n" +
            "**!palavrasproibidas**\n" +
            "Palavras banidas\n\n" +
            "📊 *Estatísticas e Relatórios*\n" +
            "**!estatisticas**\n" +
            "Stats do grupo\n\n" +
            "**!ranking**\n" +
            "Ranking de atividade\n\n" +
            "**!topativos**\n" +
            "Top membros ativos\n\n" +
            "**!inativos**\n" +
            "Lista inativos\n\n" +
            "**!novatos**\n" +
            "Lista novos membros\n\n" +
            "🎉 *Boas-vindas e Despedidas*\n" +
            "**!bemvindo** [texto]\n" +
            "Configura boas-vindas\n\n" +
            "**!despedida** [texto]\n" +
            "Configura despedidas\n\n" +
            "**!boasvindas** on/off\n" +
            "Liga/desliga\n\n" +
            "🤖 *Configurações de IA*\n" +
            "**!ia** on/off\n" +
            "Liga/desliga IA\n\n" +
            "**!personalidade**\n" +
            "Muda personalidade\n\n" +
            "**!statusia**\n" +
            "Status da IA\n\n" +
 +
            "━━━━━━━━━━━━━━━━━━━━━━\n\n" +
            "📋 *VOLTAR:* !menu"
          );
          break;

        case 'user':
          await this.sendMessage(context, 
            "👤 *COMANDOS DE USUÁRIO*\n" +
            "👥 Para todos os membros\n\n" +
            "━━━━━━━━━━━━━━━━━━━━━━\n\n" +
            "👤 *Perfil e Dados*\n" +
            "**!perfil** [texto]\n" +
            "Seu perfil\n\n" +
            "**!meusdados**\n" +
            "Seus dados\n\n" +
            "**!verperfil** @user\n" +
            "Vê perfil\n\n" +
            "**!semperfil**\n" +
            "Remove perfil\n\n" +
            "💕 *Sistema de Relacionamentos*\n" +
            "**!crushsecreto** @user\n" +
            "Crush anônimo\n\n" +
            "**!quemficacomquem**\n" +
            "Combina casais\n\n" +
            "**!dupla** @user\n" +
            "Forma dupla\n\n" +
            "**!amantes**\n" +
            "Lista casais\n\n" +
            "**!bff** @user\n" +
            "Melhor amigo\n\n" +
            "🎂 *Aniversários*\n" +
            "**!niver** DD/MM\n" +
            "Cadastra aniversário\n\n" +
            "**!niverexcluir**\n" +
            "Remove aniversário\n\n" +
            "**!lembreteaniversario**\n" +
            "Ativa lembretes\n\n" +
            "🔮 *Signos e Astrologia*\n" +
            "**!signos**\n" +
            "Info sobre signos\n\n" +
            "**!status**\n" +
            "Status do signo\n\n" +
            "🎲 *Sorteios e Diversão*\n" +
            "**!sortear** [número] [motivo]\n" +
            "Sorteia\n\n" +
            "**!sortear** 5\n" +
            "Sorteia 5 pessoas\n\n" +
            "**!sortear** 10 para pagar pizza\n" +
            "Com motivo\n\n" +
            "━━━━━━━━━━━━━━━━━━━━━━\n\n" +
            "📋 *VOLTAR:* !menu"
          );
          break;

        case 'music':
          await this.sendMessage(context, 
            "🎵 *COMANDOS DE MÚSICA*\n" +
            "🎶 Sistema de música integrado\n\n" +
            "━━━━━━━━━━━━━━━━━━━━━━\n\n" +
            "🎶 *Reprodução*\n" +
            "**!play** [nome]\n" +
            "Toca música YouTube\n\n" +
            "**!pause**\n" +
            "Pausa música\n\n" +
            "**!resume**\n" +
            "Retoma música\n\n" +
            "**!stop**\n" +
            "Para música\n\n" +
            "**!skip**\n" +
            "Pula próxima\n\n" +
            "🔍 *Identificação*\n" +
            "**!qualmusica**\n" +
            "Identifica música\n\n" +
            "**!letra** [nome]\n" +
            "Letra da música\n\n" +
            "🎤 *Efeitos de Voz*\n" +
            "**!voz** [efeito]\n" +
            "Aplica efeito\n\n" +
            "**!efeitoaudio** [tipo]\n" +
            "Efeitos especiais\n\n" +
            "━━━━━━━━━━━━━━━━━━━━━━\n\n" +
            "📋 *VOLTAR:* !menu"
          );
          break;

        case 'download':
          await this.sendMessage(context, 
            "📥 *COMANDOS DE DOWNLOAD*\n" +
            "📱 Downloads de mídia\n\n" +
            "━━━━━━━━━━━━━━━━━━━━━━\n\n" +
            "📱 *Redes Sociais*\n" +
            "**!yt** [link]\n" +
            "Download YouTube\n\n" +
            "**!ig** [link]\n" +
            "Download Instagram\n\n" +
            "**!fb** [link]\n" +
            "Download Facebook\n\n" +
            "**!tk** [link]\n" +
            "Download TikTok\n\n" +
            "**!x** [link]\n" +
            "Download X/Twitter\n\n" +
            "🎬 *Mídia*\n" +
            "**!img** [termo]\n" +
            "Busca imagens\n\n" +
            "**!midia** [link]\n" +
            "Download genérico\n\n" +
            "━━━━━━━━━━━━━━━━━━━━━━\n\n" +
            "📋 *VOLTAR:* !menu"
          );
          break;

        case 'brincadeiras':
          await this.sendMessage(context, 
            "🎮 *COMANDOS DE BRINCADEIRAS*\n" +
            "🎲 Diversão e entretenimento\n\n" +
            "━━━━━━━━━━━━━━━━━━━━━━\n\n" +
            "🎲 *Medidores e Testes*\n" +
            "**!gaydometro** @user\n" +
            "Nível gay\n\n" +
            "**!santometro** @user\n" +
            "Santidade\n\n" +
            "**!nerdometro** @user\n" +
            "Nerdice\n\n" +
            "**!sexyometro** @user\n" +
            "Sensualidade\n\n" +
            "**!cornometro** @user\n" +
            "Nível corno\n\n" +
            "**!bafometro** @user\n" +
            "Nível bafo\n\n" +
            "**!velhaometro** @user\n" +
            "Velhice\n\n" +
            "**!crushometro** @user\n" +
            "Compatibilidade\n\n" +
            "🎯 *Jogos e Sorteios*\n" +
            "**!sorte** opção1,opção2\n" +
            "Sorteia\n\n" +
            "**!coinflip**\n" +
            "Cara ou coroa\n\n" +
            "**!roletarussa**\n" +
            "Roleta russa\n\n" +
            "**!quem**\n" +
            "Escolhe aleatório\n\n" +
            "🎭 *Brincadeiras Especiais*\n" +
            "**!confissao** [texto]\n" +
            "Confissão anônima\n\n" +
            "**!fofoca**\n" +
            "Fofoca aleatória\n\n" +
            "**!intriga** @user1 @user2\n" +
            "Cria intriga\n\n" +
            "**!avd** @user\n" +
            "Verdade ou desafio\n\n" +
            "**!ppp** @user\n" +
            "Pedra, papel, tesoura\n\n" +
            "━━━━━━━━━━━━━━━━━━━━━━\n\n" +
            "📋 *VOLTAR:* !menu"
          );
          break;

        case 'utils':
          await this.sendMessage(context, 
            "🛠️ *COMANDOS UTILITÁRIOS*\n" +
            "🔧 Ferramentas úteis\n\n" +
            "━━━━━━━━━━━━━━━━━━━━━━\n\n" +
            "📝 *Texto e Tradução*\n" +
            "**!stt**\n" +
            "Áudio em texto\n\n" +
            "**!tts** [texto]\n" +
            "Texto em áudio\n\n" +
            "**!buscar** [termo]\n" +
            "Busca info\n\n" +
            "**!responder** [pergunta]\n" +
            "Responde\n\n" +
            "🖼️ *Stickers e Mídia*\n" +
            "**!sticker**\n" +
            "Cria sticker\n\n" +
            "**!stickertexto** [texto]\n" +
            "Sticker texto\n\n" +
            "**!stickeranimado**\n" +
            "Sticker animado\n\n" +
            "**!autosticker**\n" +
            "Auto-sticker\n\n" +
            "🎨 *Criativos*\n" +
            "**!emojimix** 😀😍\n" +
            "Mistura emojis\n\n" +
            "**!fodeousome**\n" +
            "Frase aleatória\n\n" +
            "**!motivacao**\n" +
            "Frase motivacional\n\n" +
            "**!conselho**\n" +
            "Conselho aleatório\n\n" +
            "⏰ *Tempo e Lembretes*\n" +
            "**!tempo** [cidade]\n" +
            "Previsão tempo\n\n" +
            "**!lembrete** [texto]\n" +
            "Cria lembrete\n\n" +
            "**!ping**\n" +
            "Testa latência\n\n" +
            "━━━━━━━━━━━━━━━━━━━━━━\n\n" +
            "📋 *VOLTAR:* !menu"
          );
          break;

        case 'entertainment':
          await this.sendMessage(context, 
            "🎬 *COMANDOS DE ENTRETENIMENTO*\n" +
            "🎭 Filmes, séries, animes\n\n" +
            "━━━━━━━━━━━━━━━━━━━━━━\n\n" +
            "🎭 *Animes e Mangás*\n" +
            "**!animes** [nome]\n" +
            "Lista animes\n\n" +
            "**!mangas** [nome]\n" +
            "Lista mangás\n\n" +
            "**!qualanime**\n" +
            "Identifica anime\n\n" +
            "🎬 *Filmes e Séries*\n" +
            "**!filmes** [nome]\n" +
            "Lista filmes\n\n" +
            "**!series** [nome]\n" +
            "Lista séries\n\n" +
            "━━━━━━━━━━━━━━━━━━━━━━\n\n" +
            "📋 *VOLTAR:* !menu"
          );
          break;

        case 'ai':
          await this.sendMessage(context, 
            "🤖 *COMANDOS DE IA*\n" +
            "🧠 Inteligência Artificial\n\n" +
            "━━━━━━━━━━━━━━━━━━━━━━\n\n" +
            "🧠 *Chat e Conversação*\n" +
            "**!chat** [mensagem]\n" +
            "Conversa com IA\n\n" +
            "**!gpt** [pergunta]\n" +
            "Usa ChatGPT\n\n" +
            "**!ia** on/off\n" +
            "Ativa IA no grupo\n\n" +
            "🎭 *Personalidades*\n" +
            "**!personalidade** [nome]\n" +
            "Muda personalidade\n\n" +
            "**!statusia**\n" +
            "Status da IA\n\n" +
            "━━━━━━━━━━━━━━━━━━━━━━\n\n" +
            "📋 *VOLTAR:* !menu"
          );
          break;

        case 'stats':
          await this.sendMessage(context, 
            "📊 *COMANDOS DE ESTATÍSTICAS*\n" +
            "📈 Análises e relatórios\n\n" +
            "━━━━━━━━━━━━━━━━━━━━━━\n\n" +
            "📈 *Grupo*\n" +
            "**!stats**\n" +
            "Estatísticas gerais\n\n" +
            "**!resumo**\n" +
            "Resumo do grupo\n\n" +
            "**!grupo**\n" +
            "Info do grupo\n\n" +
            "👥 *Membros*\n" +
            "**!ranking**\n" +
            "Ranking de atividade\n\n" +
            "**!topativos**\n" +
            "Top membros ativos\n\n" +
            "**!inativos**\n" +
            "Lista inativos\n\n" +
            "━━━━━━━━━━━━━━━━━━━━━━\n\n" +
            "📋 *VOLTAR:* !menu"
          );
          break;

        case 'midia':
          await this.sendMessage(context, 
            "🎨 *STICKERS E MÍDIA*\n" +
            "🖼️ Sistema nativo otimizado\n\n" +
            "━━━━━━━━━━━━━━━━━━━━━━\n\n" +
            "🖼️ *Criação de Stickers*\n" +
            "**!s** [texto]\n" +
            "Sticker de texto\n\n" +
            "**!s** (com mídia)\n" +
            "Sticker foto/vídeo\n\n" +
            "**!s 1** (com imagem)\n" +
            "Sticker circular\n\n" +
            "**!s 2** (com imagem)\n" +
            "Sticker proporcional\n\n" +
            "**!simg** (com sticker)\n" +
            "Sticker para imagem\n\n" +
            "**!ssf** (com imagem)\n" +
            "Remove fundo\n\n" +
            "**!emojimix** 😀+😍\n" +
            "Mistura emojis\n\n" +
            "**!snome** pack,autor\n" +
            "Renomeia sticker\n\n" +
            "🎵 *Música e Áudio*\n" +
            "**!play** [nome/URL]\n" +
            "Baixa música YouTube\n\n" +
            "**!yt** [nome/URL]\n" +
            "Baixa vídeo YouTube\n\n" +
            "**!qualmusica**\n" +
            "Identifica música\n\n" +
            "**!letra** [nome]\n" +
            "Letra da música\n\n" +
            "**!ouvir**\n" +
            "Áudio em texto\n\n" +
            "**!voz** [idioma] [texto]\n" +
            "Texto em voz\n\n" +
            "**!efeitoaudio** [tipo]\n" +
            "Efeitos em áudio\n\n" +
            "📱 *Download de Mídia*\n" +
            "**!fb** [link]\n" +
            "Baixa Facebook\n\n" +
            "**!ig** [link]\n" +
            "Baixa Instagram\n\n" +
            "**!x** [link]\n" +
            "Baixa X/Twitter\n\n" +
            "**!tk** [link]\n" +
            "Baixa TikTok\n\n" +
            "**!img** [tema]\n" +
            "Busca imagens\n\n" +
            "━━━━━━━━━━━━━━━━━━━━━━\n\n" +
            "📋 *VOLTAR:* !menu"
          );
          break;

        case 'utilitarios':
          await this.sendMessage(context, 
            "🛠️ *UTILITÁRIOS*\n" +
            "🔧 Ferramentas úteis\n\n" +
            "━━━━━━━━━━━━━━━━━━━━━━\n\n" +
            "🌤️ *Informações*\n" +
            "**!tempo** [cidade]\n" +
            "Previsão tempo\n\n" +
            "**!lembrete** [texto]\n" +
            "Configura lembrete\n\n" +
            "🎬 *Entretenimento*\n" +
            "**!animes** [nome]\n" +
            "Info animes\n\n" +
            "**!mangas** [nome]\n" +
            "Info mangás\n\n" +
            "**!filmes** [nome]\n" +
            "Info filmes\n\n" +
            "**!series** [nome]\n" +
            "Info séries\n\n" +
 +
            "🎲 *Jogos Simples*\n" +
            "**!coinflip**\n" +
            "Cara ou coroa\n\n" +
            "**!sorte**\n" +
            "Sorte do dia\n\n" +
            "**!quem**\n" +
            "Escolhe aleatório\n\n" +
            "**!roletarussa**\n" +
            "Roleta russa\n\n" +
            "**!ppp**\n" +
            "Pega, pensa e passa\n\n" +
            "━━━━━━━━━━━━━━━━━━━━━━\n\n" +
            "📋 *VOLTAR:* !menu"
          );
          break;

        case 'brincadeiras':
          await this.sendMessage(context, 
            "🎉 *BRINCADEIRAS E JOGOS*\n" +
            "🎲 Diversão garantida\n\n" +
            "━━━━━━━━━━━━━━━━━━━━━━\n\n" +
            "💕 *Relacionamentos*\n" +
            "**!par**\n" +
            "Dupla aleatória\n\n" +
            "**!casal**\n" +
            "Casal romântico\n\n" +
            "**!menage**\n" +
            "Trio\n\n" +
            "**!suruba**\n" +
            "Grupo de 5\n\n" +
            "**!bff**\n" +
            "Melhor amigo\n\n" +
            "**!rival**\n" +
            "Rival\n\n" +
            "**!crushsecreto** @user\n" +
            "Compatibilidade\n\n" +
            "**!quemficacomquem**\n" +
            "Sorteia pares\n\n" +
            "**!conselhoamoroso**\n" +
            "Conselho amoroso\n\n" +
            "**!amantes**\n" +
            "Amantes secretos\n\n" +
            "**!poliamor**\n" +
            "Trio poliamoroso\n\n" +
            "**!dupla**\n" +
            "Dupla dinâmica\n\n" +
            "**!inimigo**\n" +
            "Inimigo\n\n" +
            "**!meumatch**\n" +
            "Match perfeito\n\n" +
            "📊 *Medidores Divertidos*\n" +
            "**!bafometro**\n" +
            "Nível álcool\n\n" +
            "**!gaydometro**\n" +
            "Porcentagem gay\n\n" +
            "**!cornometro**\n" +
            "Nível corno\n\n" +
            "**!sexyometro**\n" +
            "Sensualidade\n\n" +
            "**!crushometro** @user\n" +
            "Chances crush\n\n" +
            "**!nerdometro**\n" +
            "Nerdice\n\n" +
            "**!idademental**\n" +
            "Idade mental\n\n" +
            "**!egoometro**\n" +
            "Nível ego\n\n" +
            "**!santometro**\n" +
            "Santidade\n\n" +
            "**!gatoometro**\n" +
            "Atratividade\n\n" +
            "**!nojoometro**\n" +
            "Nível nojo\n\n" +
            "🎮 *Jogos e Brincadeiras*\n" +
            "**!mentiroso**\n" +
            "Detecta mentirosos\n\n" +
            "**!karma**\n" +
            "Oráculo do karma\n\n" +
            "**!fodeousome** @user\n" +
            "Pergunta quente\n\n" +
            "**!brincadeira**\n" +
            "Brincadeiras aleatórias\n\n" +
            "**!confissao**\n" +
            "Confissões anônimas\n\n" +
            "**!avd** @user\n" +
            "Advertência falsa\n\n" +
            "**!bam** @user\n" +
            "Ban falso\n\n" +
            "**!revomer** @user\n" +
            "Remoção falsa\n\n" +
            "━━━━━━━━━━━━━━━━━━━━━━\n\n" +
            "📋 *VOLTAR:* !menu"
          );
          break;

        case 'completo':
          await this.sendMessage(context, 
            "📚 *LISTA COMPLETA DE COMANDOS*\n" +
            "🎯 Todos os comandos disponíveis\n\n" +
            "━━━━━━━━━━━━━━━━━━━━━━\n\n" +
            "⚠️ *Informações Importantes*\n" +
            "🔐 Comandos admin precisam de permissão\n" +
            "⏱️ Alguns comandos têm cooldown\n" +
            "💬 Use @amanda para conversar\n" +
            "🔍 Use !buscar para encontrar comandos\n" +
            "❓ Reaja com ❓ para ver perfis\n" +
            "🚫 Sistema de blacklist ativo\n\n" +
            "🎯 *Dicas Extras*\n" +
            "• Use !menu [categoria] para submenus\n" +
            "• Use !estatisticas para dados do sistema\n" +
            "• Use !person para personalidades\n" +
            "• Use !ping para testar conectividade\n\n" +
            "📋 *Categorias Disponíveis*\n" +
            "**!menu admin** - Administração\n" +
            "**!menu user** - Usuário\n" +
            "**!menu music** - Música\n" +
            "**!menu download** - Downloads\n" +
            "**!menu brincadeiras** - Diversão\n" +
            "**!menu utils** - Utilitários\n" +
            "**!menu entertainment** - Entretenimento\n" +
            "**!menu ai** - Inteligência Artificial\n" +
            "**!menu stats** - Estatísticas\n" +
            "**!menu midia** - Stickers e mídia\n\n" +
            "❓ *Ainda tem dúvidas?*\n" +
            "Entre no nosso grupo de suporte:\n" +
            "https://chat.whatsapp.com/Ij8jDYWl8646xwp8n60NQs\n\n" +
            "📋 *VOLTAR:* !menu"
          );
          break;
      
        default:
          await this.sendMessage(context, 
            "❌ *CATEGORIA NÃO ENCONTRADA!*\n\n" +
            "━━━━━━━━━━━━━━━━━━━━━━\n\n" +
            "📋 *Categorias Disponíveis*\n\n" +
            "🔧 **!menu admin** - Administrativos\n" +
            "👤 **!menu user** - Usuário\n" +
            "🎵 **!menu music** - Música\n" +
            "📥 **!menu download** - Downloads\n" +
            "🎮 **!menu brincadeiras** - Diversão\n" +
            "🛠️ **!menu utils** - Utilitários\n" +
            "🎬 **!menu entertainment** - Entretenimento\n" +
            "🤖 **!menu ai** - Inteligência Artificial\n" +
            "📊 **!menu stats** - Estatísticas\n" +
            "🎨 **!menu midia** - Stickers e mídia\n\n" +
            "💡 *Dicas*\n" +
            "• Digite o nome da categoria após !menu\n" +
            "• Use !buscar [palavra] para encontrar comandos\n" +
            "• Todos os comandos têm cooldown\n\n" +
            "━━━━━━━━━━━━━━━━━━━━━━\n\n" +
            "📋 *VOLTAR:* !menu"
          );
          break;
      }

      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao exibir menu');
    }
  }
}
