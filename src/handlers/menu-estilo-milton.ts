/**
 * Menu no estilo Milton - Amanda v4.0.0
 * Menu conciso organizado por ordem de praticidade
 */

export function getMenuEstiloMilton(isPrivate: boolean = false): string {
  let menuText = `🧸 *AMANDA BOT v5.0.0 - MENU PRINCIPAL*\n\n` +
                 `👨‍💻 *Criado por Wellington*\n` +
                 `📱 @weelrib | 📞 (21) 96723-3931\n\n` +
                 `❓ *PRECISA DE AJUDA?*\n` +
                 `Grupo de suporte:\n` +
                 `https://chat.whatsapp.com/Ij8jDYWl8646xwp8n60NQs\n\n` +
                 `👋 Olá! Eu sou a Amanda, sua assistente inteligente!\n` +
                 `💬 Estou aqui para te ajudar com diversos comandos e funcionalidades.\n\n` +
                 `📋 *COMO USAR:*\n` +
                 `• Digite !comando para executar\n` +
                 `• Use @amanda para conversar comigo\n` +
                 `• Reaja com ❓ em mensagens para ver perfis\n` +
                 `• Use !buscar [palavra] para encontrar comandos\n\n`;

  // Seção de Funcionalidades Principais
  menuText += `✨ *FUNCIONALIDADES PRINCIPAIS* ✨\n\n`;
  menuText += `🤖 *Conversa Natural* - Mencione @amanda para conversar\n`;
  menuText += `🎭 *22 Personalidades* - Use !person para ver todas\n`;
  menuText += `🎨 *Criador de Stickers* - !s para criar stickers personalizados\n`;
  menuText += `🎵 *Download de Música* - !play [nome] para baixar do YouTube\n`;
  menuText += `📊 *Estatísticas do Grupo* - !grupo para ver dados detalhados\n`;
  menuText += `🎲 *Jogos e Brincadeiras* - Diversão garantida para o grupo\n\n`;

  // Seção de Administração do Grupo
  menuText += `*ADMINISTRAÇÃO DO GRUPO*\n\n`;
  
  menuText += `*!banir @usuario [motivo]* - Bane usuário e adiciona à blacklist\n`;
  menuText += `*!remover @usuario* - Remove usuário sem banir\n`;
  menuText += `*!promover @usuario* - Promove a administrador\n`;
  menuText += `*!rebaixar @usuario* - Remove privilégios de admin\n`;
  menuText += `*!silenciar* - Restringe mensagens (só admins falam)\n`;
  menuText += `*!liberar* - Libera mensagens para todos\n`;
  menuText += `*!todos [mensagem]* - Marca todos os membros\n`;
  menuText += `*!mm [mensagem]* - Marca apenas membros comuns\n`;
  menuText += `*!adms [mensagem]* - Marca apenas administradores\n`;
  menuText += `*!apagar [quantidade]* - Apaga mensagens do grupo\n`;
  menuText += `*!revelar on/off/status* - Sistema de revelar mensagens apagadas\n`;
  menuText += `*!link* - Envia link de convite do grupo\n`;
  menuText += `*!admins* - Lista administradores\n`;
  menuText += `*!blacklist* - Mostra usuários banidos\n`;
  menuText += `*!limparblacklist* - Limpa blacklist\n`;
  menuText += `*!mutar on/off/status* - Controla sistema de mute\n`;
  menuText += `*!advertir @usuario [motivo]* - Emite advertência\n`;
  menuText += `*!advertencias @usuario* - Mostra histórico de advertências\n`;
  menuText += `*!limparadvertencias @usuario* - Limpa advertências\n`;
  menuText += `*!mudarnome [novo nome]* - Muda nome do grupo\n`;
  menuText += `*!mudardesc [nova descrição]* - Muda descrição do grupo\n`;
  menuText += `*!mudarfoto* - Muda foto do grupo\n`;
  menuText += `*!bemvindo [texto]* - Configura mensagem de boas-vindas\n`;
  menuText += `*!regras* - Envia regras e marca todos\n`;
  menuText += `*!comandos [habilitar|desabilitar] [comando]* - Gerencia comandos\n`;
  menuText += `*!ia on/off* - Gerencia configurações da IA\n`;
  menuText += `*!resumo* - Resumo das últimas 24h\n`;
  menuText += `*!grupo* - Estatísticas do grupo\n`;
  menuText += `*!topativos [dias]* - Membros mais ativos\n`;
  menuText += `*!inativos [dias]* - Membros inativos\n`;
  menuText += `*!novatos [dias]* - Membros recentes\n`;
  menuText += `*!ranking* - Ranking de atividade\n`;
  menuText += `*!person [número]* - Muda personalidade da Amanda\n`;
  menuText += `*!personalidade* - Mostra personalidade ativa\n\n`;

  // Seção de Controles da Amanda
  menuText += `*CONTROLES DA AMANDA*\n\n`;
  
  menuText += `*!menu* - Exibe este menu\n`;
  menuText += `*!menu off* - Desativa chamada do menu\n`;
  menuText += `*!buscar [palavra]* - Busca comandos específicos\n`;
  menuText += `*!estatisticas* - Estatísticas dos comandos\n`;
  menuText += `*!ping* - Testa latência do bot\n`;
  menuText += `*!meusdados, !dados* - Dados estatísticos do usuário\n`;
  menuText += `*!perfil* - Configura perfil pessoal\n`;
  menuText += `*!niver [DD/MM]* - Configura aniversário\n`;
  menuText += `*!insta @usuario* - Configura Instagram\n`;
  menuText += `*Mencione @amanda* - Conversa natural\n`;
  menuText += `*!fofoca* - Gera fofoca aleatória\n`;
  menuText += `*!intriga* - Alias para fofoca\n\n`;

  // Seção de Stickers e Mídia
  menuText += `*STICKERS E MÍDIA*\n\n`;
  
  menuText += `*!s* - Cria sticker de imagem/vídeo (responda com !s)\n`;
  menuText += `*!ssf* - Remove fundo e cria sticker\n`;
  menuText += `*!emojimix 😀+😍* - Mistura dois emojis\n`;
  menuText += `*!stickervideo* - Converte vídeo em sticker animado\n`;
  menuText += `*!play [nome/URL]* - Baixa música do YouTube\n`;
  menuText += `*!yt [nome/URL]* - Baixa vídeo do YouTube\n`;
  menuText += `*!qualmusica* - Identifica música (responda com áudio)\n`;
  menuText += `*!letra [nome da música]* - Busca letra da música\n`;
  menuText += `*!ouvir* - Converte áudio em texto\n`;
  menuText += `*!voz [idioma] [texto]* - Converte texto em voz\n`;
  menuText += `*!efeitoaudio [tipo]* - Aplica efeitos em áudio\n`;
  menuText += `*!fb [link]* - Baixa vídeo do Facebook\n`;
  menuText += `*!ig [link]* - Baixa mídia do Instagram\n`;
  menuText += `*!x [link]* - Baixa mídia do X/Twitter\n`;
  menuText += `*!tk [link]* - Baixa vídeo do TikTok\n`;
  menuText += `*!img [tema]* - Busca imagens no Google\n\n`;

  // Seção de Utilitários
  menuText += `*UTILITÁRIOS*\n\n`;
  
  menuText += `*!tempo [cidade]* - Previsão do tempo\n`;
  menuText += `*!lembrete [texto]* - Configura lembrete\n`;
  menuText += `*!teste* - Testa funcionalidades do bot\n`;
  menuText += `*!motivacao* - Motivação do dia\n`;
  menuText += `*!conselho* - Conselho da Amanda\n`;
  menuText += `*!curiosidade* - Curiosidade interessante\n`;
  menuText += `*!feedback [mensagem]* - Envia feedback\n`;
  menuText += `*!animes [nome]* - Busca informações de animes\n`;
  menuText += `*!mangas [nome]* - Busca informações de mangás\n`;
  menuText += `*!filmes [nome]* - Busca informações de filmes\n`;
  menuText += `*!series [nome]* - Busca informações de séries\n`;

  // Seção de Brincadeiras e Jogos (menos frequentes)
  menuText += `*BRINCADEIRAS E JOGOS*\n\n`;
  
  menuText += `*!par* - Marca 2 pessoas aleatórias\n`;
  menuText += `*!casal* - Marca 2 pessoas para casal romântico\n`;
  menuText += `*!menage* - Marca 3 pessoas aleatórias\n`;
  menuText += `*!suruba* - Marca 5 pessoas aleatórias\n`;
  menuText += `*!bff* - Escolhe melhor amigo aleatório\n`;
  menuText += `*!rival* - Escolhe rival divertido\n`;
  menuText += `*!crushsecreto @usuario* - Mede compatibilidade\n`;
  menuText += `*!quemficacomquem* - Sorteia pares aleatórios\n`;
  menuText += `*!conselhoamoroso* - Conselho amoroso da Amanda\n`;
  menuText += `*!amantes* - Revela amantes secretos\n`;
  menuText += `*!poliamor* - Forma trio poliamoroso\n`;
  menuText += `*!dupla* - Forma dupla dinâmica\n`;
  menuText += `*!inimigo* - Escolhe inimigo divertido\n`;
  menuText += `*!bafometro* - Mede nível de álcool\n`;
  menuText += `*!gaydometro* - Mede porcentagem gay\n`;
  menuText += `*!cornometro* - Mede nível de corno\n`;
  menuText += `*!sexyometro* - Mede sensualidade\n`;
  menuText += `*!crushometro @usuario* - Mede chances com crush\n`;
  menuText += `*!nerdometro* - Mede nível de nerdice\n`;
  menuText += `*!idademental* - Mede idade mental\n`;
  menuText += `*!egoometro* - Mede nível de ego\n`;
  menuText += `*!santometro* - Mede santidade\n`;
  menuText += `*!gatoometro* - Mede atratividade\n`;
  menuText += `*!nojoometro* - Mede nível de nojo\n`;
  menuText += `*!mentiroso* - Detecta mentirosos\n`;
  menuText += `*!karma* - Oráculo do karma\n`;
  menuText += `*!ppp* - Pega, pensa e passa\n`;
  menuText += `*!fodeousome @usuario* - Pergunta quente\n`;
  menuText += `*!brincadeira* - Brincadeiras aleatórias\n`;
  menuText += `*!coinflip* - Cara ou coroa\n`;
  menuText += `*!sorte* - Conselho ou sorte do dia\n`;
  menuText += `*!quem* - Escolhe pessoa aleatória\n`;
  menuText += `*!confissao* - Confissões anônimas\n`;
  menuText += `*!fetiche* - Descobre fetiches\n`;
  menuText += `*!meumatch* - Encontra match perfeito\n`;
  menuText += `*!avd @usuario* - Advertência falsa\n`;
  menuText += `*!bam @usuario* - Ban falso\n`;
  menuText += `*!revomer @usuario* - Remoção falsa\n\n`;

  // Informações importantes
  menuText += `⚠️ *INFORMAÇÕES IMPORTANTES*\n\n`;
  menuText += `🔐 Comandos de administração precisam de permissão de admin\n`;
  menuText += `⏱️ Alguns comandos têm cooldown para evitar spam\n`;
  menuText += `💬 Use @amanda para conversar naturalmente\n`;
  menuText += `🔍 Use !buscar para encontrar comandos específicos\n`;
  menuText += `❓ Reaja com ❓ em mensagens para ver perfis\n`;
  menuText += `🚫 Sistema de blacklist impede uso de comandos\n\n`;

  menuText += `🎯 *DICAS EXTRAS:*\n`;
  menuText += `• Use !menu2 para ver categorias organizadas\n`;
  menuText += `• Use !estatisticas para ver dados do sistema\n`;
  menuText += `• Use !person para ver todas as personalidades\n`;
  menuText += `• Use !ping para testar conectividade\n\n`;

  menuText += `❓ *AINDA TEM DÚVIDAS?*\n`;
  menuText += `Entre no nosso grupo de suporte:\n`;
  menuText += `https://chat.whatsapp.com/Ij8jDYWl8646xwp8n60NQs\n\n`;

  menuText += `🤖 *Amanda - Sua assistente inteligente!*\n`;
  menuText += `💻 Desenvolvido com ❤️ por Wellington`;

  return menuText;
}
