/**
 * Menu Detalhado da Amanda v4.0.0
 * Sistema completo organizado por prioridades e categorias
 */

export interface CommandInfo {
  name: string;
  description: string;
  usage: string;
  aliases: string[];
  category: string;
  priority: number; // 1 = MÁXIMA, 5 = MÍNIMA
  cooldown: number;
  permissions: 'member' | 'admin' | 'owner';
  examples: string[];
  related: string[];
}

export const COMMANDS_CATALOG: CommandInfo[] = [
  // PRIORIDADE MÁXIMA - COMANDOS ESSENCIAIS
  {
    name: 'menu',
    description: 'Lista TODOS os comandos disponíveis em um único menu completo',
    usage: '!menu',
    aliases: ['help', 'ajuda', 'comandos'],
    category: 'Informação',
    priority: 1,
    cooldown: 10,
    permissions: 'member',
    examples: ['!menu', '!ajuda'],
    related: ['menu2', 'status', 'ping']
  },
  {
    name: 'menu2',
    description: 'Menu premium com submenus organizados por categoria',
    usage: '!menu2 [número]',
    aliases: ['submenus', 'categorias'],
    category: 'Informação',
    priority: 1,
    cooldown: 10,
    permissions: 'member',
    examples: ['!menu2', '!menu2.1', '!submenus'],
    related: ['menu', 'status']
  },
  {
    name: 'ping',
    description: 'Testa a latência do bot',
    usage: '!ping',
    aliases: ['pong', 'latencia'],
    category: 'Informação',
    priority: 1,
    cooldown: 5,
    permissions: 'member',
    examples: ['!ping'],
    related: ['status', 'menu']
  },
  {
    name: 'status',
    description: 'Mostra o status do bot',
    usage: '!status',
    aliases: ['info', 'botinfo'],
    category: 'Informação',
    priority: 1,
    cooldown: 10,
    permissions: 'member',
    examples: ['!status'],
    related: ['ping', 'menu']
  },

  // PRIORIDADE ALTA - ADMINISTRAÇÃO ESSENCIAL
  {
    name: 'banir',
    description: 'Bane um usuário do grupo e adiciona à blacklist',
    usage: '!banir @usuario [motivo]',
    aliases: ['ban'],
    category: 'Administração',
    priority: 2,
    cooldown: 10,
    permissions: 'admin',
    examples: ['!banir @usuario', '!ban @usuario spam'],
    related: ['desbanir', 'remover', 'blacklist']
  },
  {
    name: 'remover',
    description: 'Remove um usuário do grupo (sem blacklist)',
    usage: '!remover @usuario',
    aliases: ['remove', 'kick'],
    category: 'Administração',
    priority: 2,
    cooldown: 10,
    permissions: 'admin',
    examples: ['!remover @usuario'],
    related: ['banir', 'promover', 'rebaixar']
  },
  {
    name: 'silenciar',
    description: 'Restringe mensagens (só admins podem falar)',
    usage: '!silenciar',
    aliases: ['mute', 'mutar'],
    category: 'Administração',
    priority: 2,
    cooldown: 10,
    permissions: 'admin',
    examples: ['!silenciar'],
    related: ['liberar', 'mutar']
  },
  {
    name: 'liberar',
    description: 'Libera mensagens (todos podem falar)',
    usage: '!liberar',
    aliases: ['unmute', 'desmutar'],
    category: 'Administração',
    priority: 2,
    cooldown: 10,
    permissions: 'admin',
    examples: ['!liberar'],
    related: ['silenciar', 'mutar']
  },

  // PRIORIDADE ALTA - DIVERSÃO POPULAR
  {
    name: 'par',
    description: 'Marca 2 pessoas aleatórias para formar um par',
    usage: '!par',
    aliases: ['couple'],
    category: 'Relacionamentos',
    priority: 2,
    cooldown: 30,
    permissions: 'member',
    examples: ['!par'],
    related: ['casal', 'menage', 'dupla']
  },
  {
    name: 'bafometro',
    description: 'Mede seu nível de álcool aleatório',
    usage: '!bafometro',
    aliases: ['bafo'],
    category: 'Diversão',
    priority: 2,
    cooldown: 10,
    permissions: 'member',
    examples: ['!bafometro'],
    related: ['gaydometro', 'cornometro', 'sexyometro']
  },
  {
    name: 'gaydometro',
    description: 'Mede quanto por cento gay você é',
    usage: '!gaydometro',
    aliases: ['gay'],
    category: 'Diversão',
    priority: 2,
    cooldown: 10,
    permissions: 'member',
    examples: ['!gaydometro'],
    related: ['bafometro', 'cornometro', 'sexyometro']
  },

  // PRIORIDADE MÉDIA - MÍDIA E STICKERS
  {
    name: 's',
    description: 'Cria sticker de imagem/vídeo',
    usage: '!s [responda a uma mídia]',
    aliases: ['sticker'],
    category: 'Mídia',
    priority: 3,
    cooldown: 10,
    permissions: 'member',
    examples: ['!s (com foto)', '!sticker (com vídeo)'],
    related: ['ssf', 'emojimix']
  },
  {
    name: 'play',
    description: 'Baixa música do YouTube',
    usage: '!play [nome/URL]',
    aliases: ['music'],
    category: 'Música',
    priority: 3,
    cooldown: 30,
    permissions: 'member',
    examples: ['!play despacito', '!play https://youtube.com/...'],
    related: ['yt', 'letra', 'qualmusica']
  },

  // PRIORIDADE MÉDIA - UTILITÁRIOS
  {
    name: 'tempo',
    description: 'Previsão do tempo',
    usage: '!tempo [cidade]',
    aliases: ['clima', 'weather'],
    category: 'Utilitários',
    priority: 3,
    cooldown: 10,
    permissions: 'member',
    examples: ['!tempo Rio de Janeiro', '!clima São Paulo'],
    related: ['status', 'ping']
  },
  {
    name: 'perfil',
    description: 'Cria/atualiza seu perfil pessoal',
    usage: '!perfil [texto]',
    aliases: ['bio', 'profile'],
    category: 'Utilitários',
    priority: 3,
    cooldown: 10,
    permissions: 'member',
    examples: ['!perfil Sou linda e gostosa', '!bio Estudante de medicina'],
    related: ['perfilstats', 'meusdados']
  },

  // PRIORIDADE BAIXA - COMANDOS ESPECÍFICOS
  {
    name: 'animes',
    description: 'Busca informações sobre animes',
    usage: '!animes [nome]',
    aliases: ['anime'],
    category: 'Entretenimento',
    priority: 4,
    cooldown: 10,
    permissions: 'member',
    examples: ['!animes naruto', '!anime one piece'],
    related: ['mangas', 'filmes', 'series']
  },
  {
    name: 'roletarussa',
    description: 'Teste sua sorte na roleta russa!',
    usage: '!roletarussa',
    aliases: ['roleta', 'russa'],
    category: 'Diversão',
    priority: 4,
    cooldown: 5,
    permissions: 'member',
    examples: ['!roletarussa'],
    related: ['ppp', 'sorte']
  },


  // COMANDOS ADICIONAIS - ADMINISTRAÇÃO
  {
    name: 'promover',
    description: 'Promove um usuário a administrador',
    usage: '!promover @usuario',
    aliases: ['promote'],
    category: 'Administração',
    priority: 2,
    cooldown: 10,
    permissions: 'admin',
    examples: ['!promover @usuario'],
    related: ['rebaixar', 'admins']
  },
  {
    name: 'rebaixar',
    description: 'Remove privilégios de administrador',
    usage: '!rebaixar @usuario',
    aliases: ['demote'],
    category: 'Administração',
    priority: 2,
    cooldown: 10,
    permissions: 'admin',
    examples: ['!rebaixar @usuario'],
    related: ['promover', 'admins']
  },
  {
    name: 'desbanir',
    description: 'Remove ban de um usuário',
    usage: '!desbanir @usuario',
    aliases: ['unban'],
    category: 'Administração',
    priority: 2,
    cooldown: 10,
    permissions: 'admin',
    examples: ['!desbanir @usuario'],
    related: ['banir', 'blacklist']
  },
  {
    name: 'todos',
    description: 'Marca todos os membros do grupo',
    usage: '!todos [mensagem]',
    aliases: ['cornos', 'todes', 'mt', 'marcartodos', 'all'],
    category: 'Administração',
    priority: 1,
    cooldown: 0,
    permissions: 'admin',
    examples: ['!todos', '!todos Atenção pessoal!', '!mt Teste'],
    related: ['mm', 'adms', 'admins']
  },
  {
    name: 'mm',
    description: 'Marca apenas os membros comuns do grupo (exclui administradores)',
    usage: '!mm [mensagem]',
    aliases: ['marcarmembros', 'membros', 'members'],
    category: 'Administração',
    priority: 1,
    cooldown: 30,
    permissions: 'admin',
    examples: ['!mm', '!mm Atenção membros!', '!membros Teste'],
    related: ['todos', 'adms', 'admins']
  },
  {
    name: 'adms',
    description: 'Marca apenas os administradores do grupo',
    usage: '!adms [mensagem]',
    aliases: ['marcaradmins', 'administradores'],
    category: 'Administração',
    priority: 1,
    cooldown: 30,
    permissions: 'admin',
    examples: ['!adms', '!adms Reunião de admins!', '!administradores Teste'],
    related: ['todos', 'mm', 'admins']
  },
  {
    name: 'apagar',
    description: 'Apaga mensagens do grupo',
    usage: '!apagar [quantidade]',
    aliases: ['delete'],
    category: 'Administração',
    priority: 2,
    cooldown: 10,
    permissions: 'admin',
    examples: ['!apagar', '!apagar 5'],
    related: ['silenciar', 'liberar']
  },
  {
    name: 'revelar',
    description: 'Sistema de revelar mensagens apagadas',
    usage: '!revelar [on/off/status]',
    aliases: ['reveal', 'showdeleted'],
    category: 'Administração',
    priority: 2,
    cooldown: 30,
    permissions: 'admin',
    examples: ['!revelar on', '!revelar off', '!revelar status'],
    related: ['apagar', 'silenciar']
  },

  // COMANDOS ADICIONAIS - RELACIONAMENTOS
  {
    name: 'casal',
    description: 'Marca 2 pessoas aleatórias para formar um casal',
    usage: '!casal',
    aliases: ['couple'],
    category: 'Relacionamentos',
    priority: 2,
    cooldown: 30,
    permissions: 'member',
    examples: ['!casal'],
    related: ['par', 'menage', 'dupla']
  },
  {
    name: 'menage',
    description: 'Marca 3 pessoas aleatórias para um ménage',
    usage: '!menage',
    aliases: ['threesome'],
    category: 'Relacionamentos',
    priority: 2,
    cooldown: 30,
    permissions: 'member',
    examples: ['!menage'],
    related: ['casal', 'suruba', 'poliamor']
  },
  {
    name: 'suruba',
    description: 'Marca 5 pessoas aleatórias para transar',
    usage: '!suruba',
    aliases: ['orgy'],
    category: 'Relacionamentos',
    priority: 2,
    cooldown: 30,
    permissions: 'member',
    examples: ['!suruba'],
    related: ['menage', 'poliamor', 'amantes']
  },
  {
    name: 'bff',
    description: 'Escolhe seu melhor amigo',
    usage: '!bff',
    aliases: ['melhoramigo'],
    category: 'Relacionamentos',
    priority: 2,
    cooldown: 30,
    permissions: 'member',
    examples: ['!bff'],
    related: ['par', 'rival', 'inimigo']
  },
  {
    name: 'rival',
    description: 'Escolhe seu rival divertido',
    usage: '!rival',
    aliases: ['competidor'],
    category: 'Relacionamentos',
    priority: 2,
    cooldown: 30,
    permissions: 'member',
    examples: ['!rival'],
    related: ['bff', 'inimigo', 'par']
  },

  // COMANDOS ADICIONAIS - DIVERSÃO
  {
    name: 'cornometro',
    description: 'Mede nível de corno aleatório',
    usage: '!cornometro',
    aliases: ['corno'],
    category: 'Diversão',
    priority: 2,
    cooldown: 10,
    permissions: 'member',
    examples: ['!cornometro'],
    related: ['bafometro', 'gaydometro', 'sexyometro']
  },
  {
    name: 'sexyometro',
    description: 'Mede nível de sexy aleatório',
    usage: '!sexyometro',
    aliases: ['sexy'],
    category: 'Diversão',
    priority: 2,
    cooldown: 10,
    permissions: 'member',
    examples: ['!sexyometro'],
    related: ['gaydometro', 'cornometro', 'gatoometro']
  },
  {
    name: 'crushometro',
    description: 'Mede chance com crush',
    usage: '!crushometro @usuario',
    aliases: ['crush'],
    category: 'Diversão',
    priority: 2,
    cooldown: 10,
    permissions: 'member',
    examples: ['!crushometro @usuario'],
    related: ['sexyometro', 'gatoometro', 'par']
  },
  {
    name: 'nerdometro',
    description: 'Mede nível de nerd aleatório',
    usage: '!nerdometro',
    aliases: ['nerd'],
    category: 'Diversão',
    priority: 2,
    cooldown: 10,
    permissions: 'member',
    examples: ['!nerdometro'],
    related: ['bafometro', 'gaydometro', 'cornometro']
  },
  {
    name: 'idademental',
    description: 'Mede idade mental aleatória',
    usage: '!idademental',
    aliases: ['velhaometro'],
    category: 'Diversão',
    priority: 2,
    cooldown: 10,
    permissions: 'member',
    examples: ['!idademental'],
    related: ['nerdometro', 'egoometro', 'santometro']
  },

  // COMANDOS ADICIONAIS - MÍDIA
  {
    name: 'ssf',
    description: 'Remove fundo automaticamente e cria sticker',
    usage: '!ssf [responda a uma imagem]',
    aliases: ['stickerfundo'],
    category: 'Mídia',
    priority: 3,
    cooldown: 10,
    permissions: 'member',
    examples: ['!ssf (com foto)'],
    related: ['s', 'emojimix']
  },
  {
    name: 'emojimix',
    description: 'Mistura dois emojis em sticker',
    usage: '!emojimix 😀+😍',
    aliases: ['mix'],
    category: 'Mídia',
    priority: 3,
    cooldown: 10,
    permissions: 'member',
    examples: ['!emojimix 😀+😍', '!mix 🎉+💕'],
    related: ['s', 'ssf']
  },
  {
    name: 'yt',
    description: 'Baixa vídeo do YouTube',
    usage: '!yt [nome/URL]',
    aliases: ['youtube'],
    category: 'Música',
    priority: 3,
    cooldown: 30,
    permissions: 'member',
    examples: ['!yt despacito', '!youtube https://youtube.com/...'],
    related: ['play', 'letra', 'qualmusica']
  },
  {
    name: 'letra',
    description: 'Busca letra de música',
    usage: '!letra [nome da música]',
    aliases: ['lyrics'],
    category: 'Música',
    priority: 3,
    cooldown: 10,
    permissions: 'member',
    examples: ['!letra despacito', '!lyrics shape of you'],
    related: ['play', 'yt', 'qualmusica']
  },

  // COMANDOS ADICIONAIS - UTILITÁRIOS
  {
    name: 'lembrete',
    description: 'Configura lembretes',
    usage: '!lembrete [texto]',
    aliases: ['reminder'],
    category: 'Utilitários',
    priority: 3,
    cooldown: 5,
    permissions: 'member',
    examples: ['!lembrete estudar matemática', '!reminder reunião 15h'],
    related: ['tempo', 'status']
  },
  {
    name: 'teste',
    description: 'Testa funcionalidades do bot',
    usage: '!teste',
    aliases: ['test'],
    category: 'Utilitários',
    priority: 3,
    cooldown: 5,
    permissions: 'member',
    examples: ['!teste'],
    related: ['ping', 'status']
  },
  {
    name: 'coinflip',
    description: 'Joga cara ou coroa',
    usage: '!coinflip',
    aliases: ['moeda', 'caraoucoroa'],
    category: 'Utilitários',
    priority: 3,
    cooldown: 5,
    permissions: 'member',
    examples: ['!coinflip', '!moeda'],
    related: ['sorte', 'roletarussa']
  },
  {
    name: 'sorte',
    description: 'Dá um conselho ou sorte do dia',
    usage: '!sorte',
    aliases: ['luck'],
    category: 'Utilitários',
    priority: 3,
    cooldown: 10,
    permissions: 'member',
    examples: ['!sorte'],
    related: ['coinflip', 'roletarussa']
  },

  // COMANDOS ADICIONAIS - ENTERTENIMENTO
  {
    name: 'mangas',
    description: 'Busca informações sobre mangás',
    usage: '!mangas [nome]',
    aliases: ['manga'],
    category: 'Entretenimento',
    priority: 4,
    cooldown: 10,
    permissions: 'member',
    examples: ['!mangas naruto', '!manga one piece'],
    related: ['animes', 'filmes', 'series']
  },
  {
    name: 'filmes',
    description: 'Busca informações sobre filmes',
    usage: '!filmes [nome]',
    aliases: ['filme', 'movie'],
    category: 'Entretenimento',
    priority: 4,
    cooldown: 10,
    permissions: 'member',
    examples: ['!filmes vingadores', '!movie titanic'],
    related: ['animes', 'mangas', 'series']
  },
  {
    name: 'series',
    description: 'Busca informações sobre séries',
    usage: '!series [nome]',
    aliases: ['serie', 'tv'],
    category: 'Entretenimento',
    priority: 4,
    cooldown: 10,
    permissions: 'member',
    examples: ['!series breaking bad', '!tv friends'],
    related: ['animes', 'mangas', 'filmes']
  },

  // COMANDOS ADICIONAIS - DIVERSÃO AVANÇADA
  {
    name: 'ppp',
    description: 'Pega, pensa e passa (sorteia 3 pessoas)',
    usage: '!ppp',
    aliases: ['pegapensapassa'],
    category: 'Diversão',
    priority: 4,
    cooldown: 30,
    permissions: 'member',
    examples: ['!ppp'],
    related: ['roletarussa', 'sorte']
  },
  {
    name: 'fodeousome',
    description: 'Modo hardcore: pergunta quente para um alvo',
    usage: '!fodeousome [@user]',
    aliases: ['fodeu'],
    category: 'Diversão',
    priority: 4,
    cooldown: 30,
    permissions: 'member',
    examples: ['!fodeousome @usuario'],
    related: ['meumatch']
  },
  {
    name: 'brincadeira',
    description: 'Ativa brincadeiras (15 tipos)',
    usage: '!brincadeira',
    aliases: ['brincadeiras'],
    category: 'Diversão',
    priority: 4,
    cooldown: 30,
    permissions: 'member',
    examples: ['!brincadeira'],
    related: ['ppp', 'fodeousome']
  },

  // COMANDOS ADICIONAIS - SISTEMA
  {
    name: 'usuarios',
    description: 'Gerencia usuários do sistema',
    usage: '!usuarios [comando]',
    aliases: ['users'],
    category: 'Sistema',
    priority: 5,
    cooldown: 10,
    permissions: 'owner',
    examples: ['!usuarios', '!users stats'],
    related: ['dono', 'sync']
  },
  {
    name: 'sync',
    description: 'Sincroniza todos os grupos',
    usage: '!sync',
    aliases: ['sincronizar'],
    category: 'Sistema',
    priority: 5,
    cooldown: 300,
    permissions: 'owner',
    examples: ['!sync'],
    related: ['dono', 'usuarios']
  }
];

export function getMenuDetalhado(isPrivate: boolean = false): string {
  let menuText = `🧸 *AMANDA BOT v5.0.0 - MENU PRINCIPAL*\n\n` +
                 `👨‍💻 *Criado por Wellington*\n` +
                 `📱 @weelrib | 📞 (21) 96723-3931\n\n` +
                 `❓ *PRECISA DE AJUDA?*\n` +
                 `Grupo de suporte:\n` +
                 `https://chat.whatsapp.com/Ij8jDYWl8646xwp8n60NQs\n\n` +
                 `💼 Serviços: Bots WhatsApp | 🙇‍♀️ Sua assistente inteligente!\n\n`;

  // Comandos por prioridade
  const commandsByPriority = COMMANDS_CATALOG.reduce((acc, cmd) => {
    if (!acc[cmd.priority]) acc[cmd.priority] = [];
    acc[cmd.priority].push(cmd);
    return acc;
  }, {} as Record<number, CommandInfo[]>);

  // PRIORIDADE MÁXIMA (1)
  if (commandsByPriority[1]) {
    menuText += `🔥 *PRIORIDADE MÁXIMA - COMANDOS ESSENCIAIS*\n`;
    commandsByPriority[1].forEach(cmd => {
      menuText += `• *${cmd.name}* - ${cmd.description}\n`;
      menuText += `  Uso: \`${cmd.usage}\`\n`;
      if (cmd.aliases.length > 0) {
        menuText += `  Aliases: ${cmd.aliases.join(', ')}\n`;
      }
      menuText += `  Exemplos: ${cmd.examples.join(', ')}\n`;
      menuText += `  Cooldown: ${cmd.cooldown}s | Permissão: ${cmd.permissions}\n\n`;
    });
  }

  // PRIORIDADE ALTA (2) - ADMINISTRAÇÃO
  const adminCommands = commandsByPriority[2]?.filter(cmd => cmd.category === 'Administração') || [];
  if (adminCommands.length > 0) {
    menuText += `⚡ *PRIORIDADE ALTA - ADMINISTRAÇÃO*\n`;
    adminCommands.forEach(cmd => {
      menuText += `• *${cmd.name}* - ${cmd.description}\n`;
      menuText += `  Uso: \`${cmd.usage}\`\n`;
      if (cmd.aliases.length > 0) {
        menuText += `  Aliases: ${cmd.aliases.join(', ')}\n`;
      }
      menuText += `  Exemplos: ${cmd.examples.join(', ')}\n`;
      menuText += `  Cooldown: ${cmd.cooldown}s | Permissão: ${cmd.permissions}\n\n`;
    });
  }

  // PRIORIDADE ALTA (2) - DIVERSÃO
  const funCommands = commandsByPriority[2]?.filter(cmd => cmd.category === 'Diversão' || cmd.category === 'Relacionamentos') || [];
  if (funCommands.length > 0) {
    menuText += `🎉 *PRIORIDADE ALTA - DIVERSÃO E RELACIONAMENTOS*\n`;
    funCommands.forEach(cmd => {
      menuText += `• *${cmd.name}* - ${cmd.description}\n`;
      menuText += `  Uso: \`${cmd.usage}\`\n`;
      if (cmd.aliases.length > 0) {
        menuText += `  Aliases: ${cmd.aliases.join(', ')}\n`;
      }
      menuText += `  Exemplos: ${cmd.examples.join(', ')}\n`;
      menuText += `  Cooldown: ${cmd.cooldown}s | Permissão: ${cmd.permissions}\n\n`;
    });
  }

  // Resumo de todas as categorias
  const categories = [...new Set(COMMANDS_CATALOG.map(cmd => cmd.category))];
  menuText += `\n📋 *CATEGORIAS DISPONÍVEIS:*\n`;
  categories.forEach(cat => {
    const count = COMMANDS_CATALOG.filter(cmd => cmd.category === cat).length;
    menuText += `• ${cat}: ${count} comandos\n`;
  });

  menuText += `\n💡 *DICAS DE USO:*\n`;
  menuText += `• Use !menu2 [número] para ver categorias específicas\n`;
  menuText += `• Comandos admin precisam de permissão de administrador\n`;
  menuText += `• Alguns comandos têm cooldown para evitar spam\n`;
  menuText += `• Use @amanda para conversar naturalmente\n\n`;
  menuText += `_Amanda - Sua assistente inteligente!_ ✨`;

  return menuText;
}

export function getMenuByCategory(category: string): string {
  const categoryCommands = COMMANDS_CATALOG.filter(cmd => 
    cmd.category.toLowerCase() === category.toLowerCase()
  );

  if (categoryCommands.length === 0) {
    return `❌ *Categoria "${category}" não encontrada!*\n\nUse !menu para ver todas as categorias.`;
  }

  let menuText = `📂 *${category.toUpperCase()}*\n\n`;
  
  categoryCommands.forEach(cmd => {
    menuText += `• *${cmd.name}* - ${cmd.description}\n`;
    menuText += `  Uso: \`${cmd.usage}\`\n`;
    if (cmd.aliases.length > 0) {
      menuText += `  Aliases: ${cmd.aliases.join(', ')}\n`;
    }
    menuText += `  Exemplos: ${cmd.examples.join(', ')}\n`;
    menuText += `  Cooldown: ${cmd.cooldown}s | Permissão: ${cmd.permissions}\n\n`;
  });

  return menuText;
}
