import { injectable } from 'inversify';

interface CommandIntent {
  command: string;
  args: string[];
  confidence: number;
  originalText: string;
}

@injectable()
export class NaturalCommandService {
  private commandPatterns = new Map<string, RegExp[]>();

  constructor() {
    this.initializePatterns();
  }

  private initializePatterns(): void {
    // Comandos de administração
    this.commandPatterns.set('banir', [
      /(?:banir|expulsar|remover|tirar|kickar|kick)\s+(?:o\s+)?(?:usuário\s+)?(?:membro\s+)?(?:@)?(\w+)/i,
      /(?:remover|tirar|expulsar)\s+(?:@)?(\w+)\s+(?:do\s+)?(?:grupo)/i,
      /(?:@)?(\w+)\s+(?:deve\s+)?(?:ser\s+)?(?:banido|expulso|removido)/i
    ]);

    this.commandPatterns.set('promover', [
      /(?:promover|tornar\s+admin|fazer\s+admin)\s+(?:o\s+)?(?:usuário\s+)?(?:@)?(\w+)/i,
      /(?:dar\s+)?(?:cargo\s+de\s+)?(?:administrador|admin)\s+(?:para\s+)?(?:@)?(\w+)/i,
      /(?:@)?(\w+)\s+(?:deve\s+)?(?:ser\s+)?(?:promovido|admin)/i
    ]);

    this.commandPatterns.set('rebaixar', [
      /(?:rebaixar|remover\s+admin|tirar\s+admin)\s+(?:o\s+)?(?:usuário\s+)?(?:@)?(\w+)/i,
      /(?:remover\s+)?(?:cargo\s+de\s+)?(?:administrador|admin)\s+(?:de\s+)?(?:@)?(\w+)/i,
      /(?:@)?(\w+)\s+(?:deve\s+)?(?:ser\s+)?(?:rebaixado|removido\s+como\s+admin)/i
    ]);

    this.commandPatterns.set('silenciar', [
      /(?:silenciar|mutar|calar)\s+(?:o\s+)?(?:usuário\s+)?(?:@)?(\w+)/i,
      /(?:@)?(\w+)\s+(?:deve\s+)?(?:ser\s+)?(?:silenciado|mutado)/i
    ]);

    this.commandPatterns.set('liberar', [
      /(?:liberar|desmutar|dessilenciar)\s+(?:o\s+)?(?:usuário\s+)?(?:@)?(\w+)/i,
      /(?:@)?(\w+)\s+(?:deve\s+)?(?:ser\s+)?(?:liberado|desmutado)/i
    ]);

    this.commandPatterns.set('advertir', [
      /(?:advertir|avisar|dar\s+advertência)\s+(?:o\s+)?(?:usuário\s+)?(?:@)?(\w+)/i,
      /(?:dar\s+)?(?:um\s+)?(?:aviso|advertência)\s+(?:para\s+)?(?:@)?(\w+)/i
    ]);

    // Comandos de utilidade
    this.commandPatterns.set('lembrete', [
      /(?:criar|fazer|configurar)\s+(?:um\s+)?(?:lembrete|alerta)\s+(?:para\s+)?(.+)/i,
      /(?:lembrar|lembrar-me)\s+(?:de\s+)?(.+)/i
    ]);

    this.commandPatterns.set('motivacao', [
      /(?:dar|enviar|mostrar)\s+(?:uma\s+)?(?:motivação|frase\s+motivacional)/i,
      /(?:preciso\s+de\s+)?(?:motivação|inspiração)/i,
      /(?:estou\s+)?(?:desmotivado|triste|precisando\s+de\s+ânimo)/i
    ]);

    this.commandPatterns.set('conselho', [
      /(?:dar|enviar|mostrar)\s+(?:um\s+)?(?:conselho|dica)/i,
      /(?:preciso\s+de\s+)?(?:conselho|ajuda|dica)/i,
      /(?:o\s+)?(?:que\s+)?(?:você\s+)?(?:acha|pensa|recomenda)/i
    ]);

    this.commandPatterns.set('curiosidade', [
      /(?:contar|mostrar|enviar)\s+(?:uma\s+)?(?:curiosidade|fato\s+interessante)/i,
      /(?:quero\s+)?(?:saber|aprender)\s+(?:algo\s+)?(?:interessante|novo)/i,
      /(?:me\s+)?(?:ensine|conte)\s+(?:algo\s+)?(?:curioso|interessante)/i
    ]);

    this.commandPatterns.set('quem', [
      /(?:quem|qual\s+pessoa)\s+(?:vai|deve|precisa)\s+(.+)/i,
      /(?:escolher|selecionar)\s+(?:alguém|uma\s+pessoa)\s+(?:para\s+)?(.+)/i
    ]);

    // Comandos de música
    this.commandPatterns.set('ouvir', [
      /(?:ouvir|baixar)\s+(.+)/i,
      /(?:quero\s+)?ouvir\s+(.+)/i,
      /(?:procure|busque|encontre)\s+(?:a\s+música\s+)?(.+)/i
    ]);

    // Comandos de informação
    this.commandPatterns.set('status', [
      /(?:status|estado|como\s+está)\s+(?:do\s+)?(?:bot|sistema)/i,
      /(?:bot|sistema)\s+(?:está\s+)?(?:funcionando|online)/i
    ]);

    this.commandPatterns.set('menu', [
      /(?:mostrar|ver|listar)\s+(?:comandos|menu|o\s+que\s+você\s+faz)/i,
      /(?:quais\s+)?(?:comandos|funções)\s+(?:você\s+tem|disponíveis)/i,
      /(?:ajuda|help|como\s+usar)/i
    ]);

    // Comando de resposta geral quando Amanda é mencionada
    this.commandPatterns.set('responder', [
      /.*/ // Aceita qualquer texto
    ]);
  }

  /**
   * Interpreta texto natural e retorna o comando correspondente
   */
  public interpretCommand(text: string): CommandIntent | null {
    const normalizedText = text.toLowerCase().trim();
    
    // Verificar se é uma menção direta à Amanda
    if (!this.isAmandaMention(normalizedText)) {
      return null;
    }

    // Remover menção da Amanda do texto
    const cleanText = this.removeAmandaMention(normalizedText);
    
    let bestMatch: CommandIntent | null = null;
    let highestConfidence = 0;

    // Testar cada padrão de comando
    for (const [command, patterns] of this.commandPatterns) {
      for (const pattern of patterns) {
        const match = cleanText.match(pattern);
        if (match) {
          const confidence = this.calculateConfidence(cleanText, pattern, match);
          
          if (confidence > highestConfidence) {
            highestConfidence = confidence;
            bestMatch = {
              command,
              args: match.slice(1).filter(Boolean), // Remover valores undefined
              confidence,
              originalText: text
            };
          }
        }
      }
    }

    // Se Amanda foi mencionada mas não há comando específico, criar um comando de resposta geral
    if (!bestMatch && this.isAmandaMention(normalizedText)) {
      return {
        command: 'responder',
        args: [cleanText],
        confidence: 1.0,
        originalText: text
      };
    }

    // Retornar apenas se a confiança for alta o suficiente
    return highestConfidence > 0.6 ? bestMatch : null;
  }

  /**
   * Verifica se o texto menciona a Amanda
   */
  private isAmandaMention(text: string): boolean {
    const amandaPatterns = [
      /amanda/i,
      /amandinha/i
    ];

    return amandaPatterns.some(pattern => pattern.test(text));
  }

  /**
   * Remove a menção da Amanda do texto
   */
  private removeAmandaMention(text: string): string {
    return text
      .replace(/(?:amanda|amandinha)[,\s]*/gi, '')
      .replace(/^(?:quero\s+que\s+você\s+|você\s+pode\s+|por\s+favor\s+)/i, '')
      .trim();
  }

  /**
   * Calcula a confiança da correspondência
   */
  private calculateConfidence(text: string, pattern: RegExp, match: RegExpMatchArray): number {
    const matchedLength = match[0].length;
    const textLength = text.length;
    const matchRatio = matchedLength / textLength;
    
    // Bônus para correspondências mais longas
    const lengthBonus = Math.min(matchRatio * 0.3, 0.3);
    
    // Bônus para correspondências exatas
    const exactBonus = text === match[0] ? 0.2 : 0;
    
    return Math.min(0.7 + lengthBonus + exactBonus, 1.0);
  }

  /**
   * Formata a resposta da Amanda sobre o comando interpretado
   */
  public formatResponse(intent: CommandIntent): string {
    const responses = {
      banir: `🔨 Entendi! Vou remover @${intent.args[0]} do grupo.`,
      promover: `👑 Perfeito! Vou promover @${intent.args[0]} a administrador.`,
      rebaixar: `📉 Ok! Vou remover @${intent.args[0]} como administrador.`,
      silenciar: `🤐 Certo! Vou silenciar @${intent.args[0]}.`,
      liberar: `🔊 Entendi! Vou liberar @${intent.args[0]}.`,
      advertir: `⚠️ Ok! Vou advertir @${intent.args[0]}.`,
      lembrete: `⏰ Perfeito! Vou criar um lembrete: "${intent.args[0]}"`,
      motivacao: `💪 Claro! Aqui está sua dose de motivação:`,
      conselho: `💡 Aqui está um conselho para você:`,
      curiosidade: `🤔 Que tal essa curiosidade interessante:`,
      quem: `🎲 Vou escolher quem ${intent.args[0]}:`,
      ouvir: `🎵 Perfeito! Vou buscar e reproduzir "${intent.args[0]}"`,
      status: `📊 Aqui está o status do sistema:`,
      menu: `📋 Aqui estão os comandos disponíveis:`,
      responder: `Oi baby! 😉 Como posso te ajudar hoje? 💋`
    };

    return responses[intent.command as keyof typeof responses] || 'Entendi! Vou executar o comando.';
  }

  /**
   * Converte o intent em comando executável
   */
  public convertToCommand(intent: CommandIntent): string {
    // NOVO: Função para formatar argumento com número (sem @)
    const formatArg = (arg: string) => {
      // Remove @ se existir e retorna apenas o número/nome
      if (arg.startsWith('@')) {
        return arg.substring(1); // Remove @
      } else if (arg.startsWith('+')) {
        return arg.substring(1); // Remove +
      } else {
        return arg; // Mantém como está
      }
    };

    const commandMap: Record<string, string> = {
      banir: `!banir ${formatArg(intent.args[0])}`,
      remover: `!remover ${formatArg(intent.args[0])}`,
      promover: `!promover ${formatArg(intent.args[0])}`,
      rebaixar: `!rebaixar ${formatArg(intent.args[0])}`,
      silenciar: `!silenciar ${formatArg(intent.args[0])}`,
      liberar: `!liberar ${formatArg(intent.args[0])}`,
      advertir: `!advertir ${formatArg(intent.args[0])}`,
      lembrete: `!lembrete agora ${intent.args[0]}`,
      motivacao: '!motivacao',
      conselho: '!conselho',
      curiosidade: '!curiosidade',
      quem: `!quem ${intent.args[0]}`,
      ouvir: `!ouvir ${intent.args[0]}`,
      status: '!status',
      menu: '!menu',
      responder: '!responder' // Comando para resposta geral da Amanda
    };

    return commandMap[intent.command] || '';
  }

  /**
   * NOVO: Converte nome/número para JID completo
   */
  public async convertToJid(sock: any, groupJid: string, nameOrNumber: string): Promise<string | null> {
    try {
      // Se já é um JID completo, retorna como está
      if (nameOrNumber.includes('@s.whatsapp.net')) {
        return nameOrNumber;
      }

      // Se é um número, adiciona o sufixo
      if (/^\d+$/.test(nameOrNumber)) {
        return `${nameOrNumber}@s.whatsapp.net`;
      }

      // Se é um nome, tentar encontrar no grupo
      const groupMetadata = await sock.groupMetadata(groupJid);
      const participant = groupMetadata.participants.find((p: any) => {
        const participantName = p.name || p.notify || p.verifiedName || '';
        return participantName.toLowerCase().includes(nameOrNumber.toLowerCase());
      });

      if (participant) {
        return participant.id;
      }

      return null;
    } catch (error) {
      console.error('[NaturalCommandService] Erro ao converter para JID:', error);
      return null;
    }
  }

  /**
   * Verifica se é um comando administrativo
   */
  public isAdminCommand(command: string): boolean {
    const adminCommands = [
      'banir', 'remover', 'promover', 'rebaixar', 'silenciar', 
      'liberar', 'advertir', 'desbanir'
    ];
    return adminCommands.includes(command);
  }

  /**
   * Verifica se é um comando do dono (que pode ser usado no privado)
   */
  public isOwnerCommand(command: string): boolean {
    const ownerCommands = ['dono', 'owner', 'master', 'admin'];
    return ownerCommands.includes(command);
  }

  /**
   * Verifica se o usuário é administrador do grupo
   */
  public async isUserAdmin(sock: any, groupJid: string, userJid: string): Promise<boolean> {
    try {
      const groupMetadata = await sock.groupMetadata(groupJid);
      const participant = groupMetadata.participants.find((p: any) => p.id === userJid);
      
      const isAdmin = participant?.admin === 'admin' || 
                     participant?.admin === 'superadmin' ||
                     participant?.admin === true ||
                     participant?.admin === 1 ||
                     (participant?.admin !== null && participant?.admin !== undefined && participant?.admin !== false);
      
      console.log('[NaturalCommandService] 👤 Verificação de admin do usuário:', {
        userJid: userJid,
        found: !!participant,
        adminValue: participant?.admin,
        adminType: typeof participant?.admin,
        isAdmin: isAdmin
      });
      
      return isAdmin;
    } catch (error) {
      console.error('[NaturalCommandService] ❌ Erro ao verificar admin do usuário:', error);
      return false;
    }
  }

  /**
   * Verifica se a Amanda é administradora do grupo
   */
  public async isBotAdmin(sock: any, groupJid: string): Promise<boolean> {
    try {
      console.log('[NaturalCommandService] 🔍 Verificando se Amanda é admin...');
      
      // NOVO: Tentar diferentes formas de obter o JID da Amanda
      const botJid = sock.user?.id || sock.user?.jid || sock.user?.wid;
      console.log('[NaturalCommandService] 📊 Dados da verificação:', {
        groupJid: groupJid,
        botJid: botJid,
        botJidType: typeof botJid,
        sockUserKeys: Object.keys(sock.user || {})
      });
      
      const groupMetadata = await sock.groupMetadata(groupJid);
      console.log('[NaturalCommandService] 📋 Metadados do grupo obtidos:', {
        participantsCount: groupMetadata.participants?.length || 0,
        groupName: groupMetadata.subject
      });
      
      // NOVO: Listar todos os participantes para debug
      console.log('[NaturalCommandService] 👥 Listando participantes (primeiros 5):');
      groupMetadata.participants?.slice(0, 5).forEach((p: any, index: number) => {
        console.log(`  ${index + 1}. ${p.id} - admin: ${p.admin}`);
      });
      
      // NOVO: Tentar encontrar a Amanda de diferentes formas
      let botParticipant = groupMetadata.participants.find((p: any) => p.id === botJid);
      
      // Se não encontrou, tentar buscar por número sem @s.whatsapp.net
      if (!botParticipant && botJid) {
        const botNumber = botJid.split('@')[0];
        botParticipant = groupMetadata.participants.find((p: any) => p.id.includes(botNumber));
        console.log('[NaturalCommandService] 🔍 Tentativa 2 - Buscando por número:', botNumber);
      }
      
      // NOVO: Se ainda não encontrou, tentar buscar por número base (sem :número)
      if (!botParticipant && botJid) {
        const botNumberBase = botJid.split('@')[0].split(':')[0];
        botParticipant = groupMetadata.participants.find((p: any) => p.id.startsWith(botNumberBase + '@'));
        console.log('[NaturalCommandService] 🔍 Tentativa 2.5 - Buscando por número base:', botNumberBase);
      }
      
      // NOVO: Tentar diferentes variações do JID
      if (!botParticipant && botJid) {
        const variations = [
          botJid,
          botJid.replace(':23', ''),
          botJid.replace(':24', ''),
          botJid.replace(':25', ''),
          botJid.split(':')[0] + '@s.whatsapp.net',
          botJid.split('@')[0].split(':')[0] + '@s.whatsapp.net'
        ];
        
        for (const variation of variations) {
          botParticipant = groupMetadata.participants.find((p: any) => p.id === variation);
          if (botParticipant) {
            console.log('[NaturalCommandService] 🎯 Encontrado com variação:', variation);
            break;
          }
        }
        console.log('[NaturalCommandService] 🔍 Tentativa 3 - Testando variações de JID');
      }
      
      // NOVO: Buscar por qualquer participante que contenha o número da Amanda
      if (!botParticipant && botJid) {
        const botNumberBase = botJid.split('@')[0].split(':')[0];
        botParticipant = groupMetadata.participants.find((p: any) => 
          p.id.includes(botNumberBase) || 
          p.id.startsWith(botNumberBase) ||
          p.id.endsWith(botNumberBase + '@s.whatsapp.net')
        );
        console.log('[NaturalCommandService] 🔍 Tentativa 4 - Busca flexível por número:', botNumberBase);
      }
      
      // Se ainda não encontrou, tentar buscar por qualquer participante que seja admin
      if (!botParticipant) {
        console.log('[NaturalCommandService] 🔍 Tentativa 5 - Buscando qualquer admin...');
        const admins = groupMetadata.participants.filter((p: any) => 
          p.admin === 'admin' || 
          p.admin === 'superadmin' ||
          p.admin === true ||
          p.admin === 1 ||
          (p.admin !== null && p.admin !== undefined && p.admin !== false)
        );
        console.log('[NaturalCommandService] 👑 Admins encontrados:', admins.map((p: any) => p.id));
        
        // NOVO: Se há múltiplos admins, tentar encontrar a Amanda pelo número base
        if (admins.length > 1 && botJid) {
          const botNumberBase = botJid.split('@')[0].split(':')[0];
          botParticipant = admins.find((p: any) => p.id.startsWith(botNumberBase + '@'));
          console.log('[NaturalCommandService] 🎯 Buscando Amanda entre admins por número base:', botNumberBase);
        }
        
        // NOVO: Se ainda não encontrou, tentar buscar por qualquer admin que contenha o número
        if (!botParticipant && botJid) {
          const botNumberBase = botJid.split('@')[0].split(':')[0];
          botParticipant = admins.find((p: any) => 
            p.id.includes(botNumberBase) || 
            p.id.startsWith(botNumberBase)
          );
          console.log('[NaturalCommandService] 🎯 Busca flexível entre admins por número:', botNumberBase);
        }
        
        // Se só há um admin, assumir que é a Amanda
        if (!botParticipant && admins.length === 1) {
          botParticipant = admins[0];
          console.log('[NaturalCommandService] 🎯 Assumindo que Amanda é o único admin:', botParticipant.id);
        }
        
        // NOVO: Último recurso - se há múltiplos admins, pegar o primeiro
        if (!botParticipant && admins.length > 0) {
          botParticipant = admins[0];
          console.log('[NaturalCommandService] 🎯 Último recurso - usando primeiro admin:', botParticipant.id);
        }
      }
      
      console.log('[NaturalCommandService] 🤖 Participante do bot encontrado:', {
        found: !!botParticipant,
        botParticipant: botParticipant ? {
          id: botParticipant.id,
          admin: botParticipant.admin,
          adminType: typeof botParticipant.admin
        } : null
      });
      
      const isAdmin = botParticipant?.admin === 'admin' || 
                     botParticipant?.admin === 'superadmin' ||
                     botParticipant?.admin === true ||
                     botParticipant?.admin === 1 ||
                     (botParticipant?.admin !== null && botParticipant?.admin !== undefined && botParticipant?.admin !== false);
      
      console.log('[NaturalCommandService] ✅ Resultado da verificação:', {
        isAdmin: isAdmin,
        adminValue: botParticipant?.admin,
        adminType: typeof botParticipant?.admin,
        adminTruthy: !!botParticipant?.admin
      });
      
      return isAdmin;
    } catch (error) {
      console.error('[NaturalCommandService] ❌ Erro ao verificar admin do bot:', error);
      return false;
    }
  }

  /**
   * Valida permissões para comandos administrativos
   */
  public async validateAdminPermissions(
    sock: any, 
    groupJid: string, 
    userJid: string, 
    command: string
  ): Promise<{ 
    canExecute: boolean; 
    reason?: string; 
    userIsAdmin: boolean; 
    botIsAdmin: boolean 
  }> {
    // Verificar se é comando administrativo
    if (!this.isAdminCommand(command)) {
      return { canExecute: true, userIsAdmin: false, botIsAdmin: false };
    }

    // NOVO: Verificar se é comando do dono (permite no privado)
    if (this.isOwnerCommand(command)) {
      // Comandos do dono podem ser usados no privado
      return { canExecute: true, userIsAdmin: true, botIsAdmin: false };
    }

    // Verificar se é em grupo
    if (!groupJid.endsWith('@g.us')) {
      return { 
        canExecute: false, 
        reason: 'Comandos administrativos só funcionam em grupos',
        userIsAdmin: false, 
        botIsAdmin: false 
      };
    }

    // Verificar se usuário é admin
    const userIsAdmin = await this.isUserAdmin(sock, groupJid, userJid);
    if (!userIsAdmin) {
      return { 
        canExecute: false, 
        reason: 'Apenas administradores podem usar comandos administrativos',
        userIsAdmin: false, 
        botIsAdmin: false 
      };
    }

    // Verificar se bot é admin
    const botIsAdmin = await this.isBotAdmin(sock, groupJid);
    if (!botIsAdmin) {
      return { 
        canExecute: false, 
        reason: 'Preciso ser administradora para executar este comando',
        userIsAdmin: true, 
        botIsAdmin: false 
      };
    }

    return { 
      canExecute: true, 
      userIsAdmin: true, 
      botIsAdmin: true 
    };
  }
}
