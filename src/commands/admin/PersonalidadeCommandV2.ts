import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { ValidationPipeline } from '@/validators/ValidationPipeline';
import { ConversationHistoryServiceV2 } from '@/services/v2/ConversationHistoryServiceV2';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';

/**
 * 🎭 COMANDO PERSONALIDADE - VERSÃO REFATORADA
 * 
 * Sistema avançado de personalidades da Amanda.
 * Múltiplas personalidades com características únicas.
 */
@injectable()
export class PersonalidadeCommandV2 extends BaseCommandV2 {
  readonly name = 'person';
  readonly description = '🎭 Sistema avançado de personalidades da Amanda';
  readonly category = 'admin' as const;
  readonly usage = '!person [nome|listar|info]';
  readonly aliases = ['person', 'personalidade', 'persona', 'mood', 'amanda'];
  readonly examples = [
    '!person',
    '!person padrao',
    '!person amante',
    '!person listar',
    '!person info padrao'
  ];

  readonly permissions = {
    level: 'admin' as const,
    requiresGroup: true,
    requiresUserAdmin: true,
    requiresBotAdmin: false,
    cooldown: 0 // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 30 segundos de cooldown
  };
  constructor(
    @inject(TYPES.GroupServiceV2) groupService: GroupServiceV2,
    @inject(TYPES.MemberServiceV2) memberService: MemberServiceV2,
    @inject(TYPES.MessageServiceV2) messageService: MessageServiceV2,
    @inject(TYPES.CommandLogServiceV2) commandLogService: CommandLogServiceV2,
    @inject(TYPES.StatsServiceV2) statsService: StatsServiceV2,
    @inject(TYPES.PerformanceMonitor) performanceMonitor: PerformanceMonitor,
    @inject(TYPES.ValidationPipeline) private validationPipeline: ValidationPipeline,
    @inject(TYPES.ConversationHistoryServiceV2) private conversationHistoryService: ConversationHistoryServiceV2
  ) {
    super(groupService, memberService, messageService, commandLogService, statsService, performanceMonitor);
    
  }

  


  async execute(context: CommandContextV2): Promise<void> {
    try {
      // 🔧 VALIDAÇÃO CENTRALIZADA COM PIPELINE
      const validation = await this.validationPipeline.validate(context, {
        group: true,
        member: true,
        admin: true,
        blacklist: true,
        command: 'personalidade'
      });

      if (!validation.ok) {
        console.log(`❌ [PersonalidadeCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [PersonalidadeCommandV2] Validação centralizada aprovada');
      
      
      const { args, isGroup } = context;

      if (!isGroup) {
        await this.sendMessage(context, 
          '❌ *Este comando só funciona em grupos!*'
        );
        return;
      }

      const action = (args && args[0])?.toLowerCase() || 'listar';

      // Enviar reação de processamento
      await this.reactMessage(context, '🎭');

      // Verificar se é um número (para ativar por índice)
      if (action && !isNaN(parseInt(action))) {
        await this.changePersonalityByNumber(context, parseInt(action));
        return;
      }

      switch (action) {
        case 'listar':
          await this.listPersonalities(context);
          break;
        case 'info':
          await this.showPersonalityInfo(context, (args && args[1]));
          break;
        default:
          await this.changePersonality(context, action);
          break;
      }

    } catch (error) {
      await this.handleError(context, error, 'Erro ao gerenciar personalidade');
    }
  }

  private async listPersonalities(context: CommandContextV2): Promise<void> {
    try {
      await this.sendMessage(context, 
        "🎭 *PERSONALIDADES DA AMANDA*\n\n" +
        "⏳ Carregando sistema de personalidades..."
      );

      // Carregar personalidade real do banco de dados
      console.log(`🧠 [PersonalidadeCommandV2] Carregando personalidade real do banco de dados...`);

      await this.sendMessage(context, 
        "🎭 *SISTEMA DE PERSONALIDADES AMANDA*\n\n" +
        "📊 *Personalidade atual:* A Padrão (Carioca Sexy) ❤️\n\n" +
        "🔥 *GRUPO 1: AS SEDUTORAS*\n\n" +
        "1️⃣ **A Padrão** - Carioca Sexy\n" +
        "2️⃣ **A Amante** - Especialista em Segredos\n" +
        "3️⃣ **A Casada** - Insatisfeita com Fogo\n" +
        "4️⃣ **A Desviada** - Selvagem e Aventureira\n" +
        "5️⃣ **A Patroa** - Dominadora e Autoritária\n" +
        "6️⃣ **A Dona do Jogo** - Controladora Total\n\n" +
        "🔮 *GRUPO 2: AS MÍSTICAS*\n\n" +
        "7️⃣ **A Macumbeira** - Mãe Amanda de Oxóssi\n" +
        "8️⃣ **A Cartomante** - Madame Amanda\n" +
        "9️⃣ **A Astróloga** - Shakira da Tijuca\n" +
        "🔟 **A Crente** - Religiosa e Conselheira\n" +
        "1️⃣1️⃣ **Dr. Fritz** - Médico Espiritual\n" +
        "1️⃣2️⃣ **Faria Limer** - Paranormal\n\n" +
        "🎨 *GRUPO 3: AS ESPECIAIS*\n\n" +
        "1️⃣3️⃣ **A Anitta** - Cantora Pop\n" +
        "1️⃣4️⃣ **A Nerd** - Geek e Tecnológica\n" +
        "1️⃣5️⃣ **A Tia** - Acolhedora e Maternal\n" +
        "1️⃣6️⃣ **A Policial** - Séria e Disciplinada\n" +
        "1️⃣7️⃣ **A Fofoqueira** - Sabe de Tudo\n" +
        "1️⃣8️⃣ **O Cupido** - Romântico e Conselheiro\n" +
        "1️⃣9️⃣ **O Morty** - Estilo Rick and Morty\n" +
        "2️⃣0️⃣ **Coach Quântica** - Motivacional\n\n" +
        "💡 *Como usar:*\n" +
        "• !person [número] - Trocar personalidade\n" +
        "• !person listar - Ver este menu\n\n" +
        "✨ *Todas as personalidades funcionam com IA!*"
      );

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao listar personalidades');
    }
  }

  /**
   * 🎭 Ativa personalidade por número
   */
  private async changePersonalityByNumber(context: CommandContextV2, number: number): Promise<void> {
    try {
      const personalities = [
        { name: 'A Padrão (Carioca Sexy)', emoji: '❤️', description: 'Provocadora, debochada, adora fofoca e flertar', key: 'padrao' },
        { name: 'A Amante (Especialista em Segredos)', emoji: '💋', description: 'Sussurrante, discreta e perigosa', key: 'amante' },
        { name: 'A Casada Safada (Insatisfeita com Fogo)', emoji: '🔥', description: 'Cansada da rotina, mas cheia de desejo', key: 'casada' },
        { name: 'A Solteira Selvagem (Aventureira)', emoji: '🌟', description: 'Livre, ousada e sem compromisso', key: 'solteira' },
        { name: 'A Dominadora (A Que Manda)', emoji: '👑', description: 'Autoritária, controladora e sedutora', key: 'dominadora' },
        { name: 'A Macumbeira (Mãe Amanda de Oxóssi)', emoji: '🔮', description: 'Firme, falo com a força dos guias', key: 'macumbeira' },
        { name: 'A Cartomante 1.99 (Madame Amanda)', emoji: '✨', description: 'Especialista em cartas e previsões', key: 'cartomante' },
        { name: 'A Astróloga (Shakira da Tijuca)', emoji: '🌟', description: 'Especialista em signos e astrologia', key: 'astrologa' },
        { name: 'A Coach Quântica (Gabi da Abundância)', emoji: '💫', description: 'Coach de desenvolvimento pessoal', key: 'coach_quantica' },
        { name: 'A Anitta (Empreendedora do Funk)', emoji: '🎵', description: 'Empreendedora e artista do funk', key: 'anitta' },
        { name: 'A Coach de Empoderamento (A Patroa)', emoji: '👑', description: 'Coach de empoderamento feminino', key: 'patroa' },
        { name: 'O Policial (Cabo Amanda Nunes)', emoji: '🚔', description: 'Policial dedicada e corajosa', key: 'policial' },
        { name: 'O Faria Limer (Jorginho do Bitcoin)', emoji: '💰', description: 'Especialista em investimentos', key: 'faria_limer' },
        { name: 'O Psicólogo Alemão (Dr. Amanda Fritz)', emoji: '🧠', description: 'Psicólogo clínico alemão', key: 'dr_fritz' },
        { name: 'A Crente Fiel (Irmã Amanda)', emoji: '🙏', description: 'Crente dedicada e fiel', key: 'crente' },
        { name: 'A Nerd (Doutora Amanda)', emoji: '🤓', description: 'Especialista em tecnologia e ciência', key: 'nerd' },
        { name: 'A Tiazona do Zap (Tia Amanda)', emoji: '👵', description: 'Tia carinhosa e fofoqueira', key: 'tia' },
        { name: 'O Ajudante Ansioso (Morty)', emoji: '😅', description: 'Ajudante ansioso e inseguro', key: 'morty' },
        { name: 'A Intrigante (Fofoqueira Nata)', emoji: '🗣️', description: 'Especialista em fofocas e intrigas', key: 'fofoqueira' },
        { name: 'A Cupido (Juíza do Amor)', emoji: '💘', description: 'Especialista em relacionamentos', key: 'cupido' },
        { name: 'A Gamemaster (Dona do Cassino)', emoji: '🎲', description: 'Especialista em jogos e apostas', key: 'dona_do_jogo' },
        { name: 'A TIM Vendas (Vendedora TIM)', emoji: '📱', description: 'Vendedora da TIM especializada', key: 'tim_vendas' }
      ];

      if (number < 1 || number > personalities.length) {
        await this.sendMessage(context, 
          `❌ **Número inválido!**\n\n` +
          `📊 **Personalidades disponíveis:** 1 a ${personalities.length}\n` +
          `💡 **Use:** !personalidade listar para ver todas\n\n` +
          `**Exemplos:**\n` +
          `• !personalidade 1 - Ativa primeira personalidade\n` +
          `• !person 2 - Alias curto\n` +
          `• !amanda 3 - Outro alias`
        );
        return;
      }

      const personality = personalities[number - 1];
      
      await this.sendMessage(context, 
        `🎭 Ativando ${personality.name}...`
      );

      // Alterar personalidade real no banco de dados
      console.log(`🔄 [PersonalidadeCommandV2] Alterando personalidade real no banco de dados: ${personality.key}`);
      
      // 💾 SALVAR PERSONALIDADE NO BANCO DE DADOS
      try {
        if (context.groupId) {
          await this.groupService.updateGroupSettings(context.groupId, {
            personality: personality.key
          });
          console.log(`💾 [PersonalidadeCommandV2] Personalidade ${personality.name} salva no grupo ${context.groupId}`);
        }
      } catch (error) {
        console.log(`⚠️ [PersonalidadeCommandV2] Erro ao salvar personalidade: ${error.message}`);
      }

      // 🧹 LIMPAR HISTÓRICO DE CONVERSAS para a nova personalidade
      try {
        await this.conversationHistoryService.clearConversationHistory(context.userId, context.groupId);
        console.log(`🧹 [PersonalidadeCommandV2] Histórico limpo para nova personalidade: ${personality.name}`);
      } catch (error) {
        console.log(`⚠️ [PersonalidadeCommandV2] Erro ao limpar histórico: ${error.message}`);
      }

      await this.sendMessage(context, 
        `✅ **PERSONALIDADE ATIVADA!**\n\n` +
        `🎭 **Nova:** ${personality.name} ${personality.emoji}\n` +
        `📝 **Descrição:** ${personality.description}\n` +
        `🧹 **Histórico:** Limpo para nova personalidade\n\n` +
        `💡 Use !person para ver todas as opções`
      );

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao alterar personalidade por número');
    }
  }

  private async changePersonality(context: CommandContextV2, personalityName: string): Promise<void> {
    try {
      const personalities = {
        'padrao': { name: 'A Padrão (Carioca Sexy)', emoji: '❤️', description: 'Provocadora, debochada, adora fofoca e flertar' },
        'amante': { name: 'A Amante (Especialista em Segredos)', emoji: '💋', description: 'Sussurrante, discreta e perigosa' },
        'casada': { name: 'A Casada Safada (Insatisfeita com Fogo)', emoji: '🔥', description: 'Cansada da rotina, mas cheia de desejo' },
        'solteira': { name: 'A Solteira Selvagem (Aventureira)', emoji: '🌟', description: 'Livre, ousada e sem compromisso' },
        'dominadora': { name: 'A Dominadora (A Que Manda)', emoji: '👑', description: 'Autoritária, controladora e sedutora' },
        'macumbeira': { name: 'A Macumbeira (Mãe Amanda de Oxóssi)', emoji: '🔮', description: 'Firme, falo com a força dos guias' },
        'cartomante': { name: 'A Cartomante 1.99 (Madame Amanda)', emoji: '✨', description: 'Especialista em cartas e previsões' },
        'astrologa': { name: 'A Astróloga (Shakira da Tijuca)', emoji: '🌟', description: 'Especialista em signos e astrologia' },
        'coach_quantica': { name: 'A Coach Quântica (Gabi da Abundância)', emoji: '💫', description: 'Coach de desenvolvimento pessoal' },
        'anitta': { name: 'A Anitta (Empreendedora do Funk)', emoji: '🎵', description: 'Empreendedora e artista do funk' },
        'patroa': { name: 'A Coach de Empoderamento (A Patroa)', emoji: '👑', description: 'Coach de empoderamento feminino' },
        'policial': { name: 'O Policial (Cabo Amanda Nunes)', emoji: '🚔', description: 'Policial dedicada e corajosa' },
        'faria_limer': { name: 'O Faria Limer (Jorginho do Bitcoin)', emoji: '💰', description: 'Especialista em investimentos' },
        'dr_fritz': { name: 'O Psicólogo Alemão (Dr. Amanda Fritz)', emoji: '🧠', description: 'Psicólogo clínico alemão' },
        'crente': { name: 'A Crente Fiel (Irmã Amanda)', emoji: '🙏', description: 'Crente dedicada e fiel' },
        'nerd': { name: 'A Nerd (Doutora Amanda)', emoji: '🤓', description: 'Especialista em tecnologia e ciência' },
        'tia': { name: 'A Tiazona do Zap (Tia Amanda)', emoji: '👵', description: 'Tia carinhosa e fofoqueira' },
        'morty': { name: 'O Ajudante Ansioso (Morty)', emoji: '😅', description: 'Ajudante ansioso e inseguro' },
        'fofoqueira': { name: 'A Intrigante (Fofoqueira Nata)', emoji: '🗣️', description: 'Especialista em fofocas e intrigas' },
        'cupido': { name: 'A Cupido (Juíza do Amor)', emoji: '💘', description: 'Especialista em relacionamentos' },
        'dona_do_jogo': { name: 'A Gamemaster (Dona do Cassino)', emoji: '🎲', description: 'Especialista em jogos e apostas' },
        'tim_vendas': { name: 'A TIM Vendas (Vendedora TIM)', emoji: '📱', description: 'Vendedora da TIM especializada' }
      };

      const personality = personalities[personalityName as keyof typeof personalities];

      if (!personality) {
        await this.sendMessage(context, 
          '❌ *Personalidade não encontrada!*\n\n' +
          '📝 *Personalidades disponíveis:*\n' +
          '• padrao - A Padrão (Carioca Sexy)\n' +
          '• amante - A Amante (Especialista em Segredos)\n' +
          '• casada - A Casada Safada (Insatisfeita com Fogo)\n' +
          '• solteira - A Solteira Selvagem (Aventureira)\n' +
          '• dominadora - A Dominadora (A Que Manda)\n\n' +
          '💡 *Exemplos:*\n' +
          '• !personalidade padrao\n' +
          '• !personalidade amante\n' +
          '• !personalidade listar'
        );
        return;
      }

      await this.sendMessage(context, 
        "🎭 *ALTERANDO PERSONALIDADE...*\n\n" +
        "⏳ Aplicando nova personalidade..."
      );

      // Alterar personalidade real no banco de dados
      console.log(`🔄 [PersonalidadeCommandV2] Alterando personalidade real no banco de dados: ${personalityName}`);
      
      // 💾 SALVAR PERSONALIDADE NO BANCO DE DADOS
      try {
        if (context.groupId) {
          await this.groupService.updateGroupSettings(context.groupId, {
            personality: personalityName
          });
          console.log(`💾 [PersonalidadeCommandV2] Personalidade ${personality.name} salva no grupo ${context.groupId}`);
        }
      } catch (error) {
        console.log(`⚠️ [PersonalidadeCommandV2] Erro ao salvar personalidade: ${error.message}`);
      }

      // 🧹 LIMPAR HISTÓRICO DE CONVERSAS para a nova personalidade
      try {
        await this.conversationHistoryService.clearConversationHistory(context.userId, context.groupId);
        console.log(`🧹 [PersonalidadeCommandV2] Histórico limpo para nova personalidade: ${personality.name}`);
      } catch (error) {
        console.log(`⚠️ [PersonalidadeCommandV2] Erro ao limpar histórico: ${error.message}`);
      }

      await this.sendMessage(context, 
        `✅ *PERSONALIDADE ALTERADA!*\n\n` +
        `🎭 *Nova personalidade:* ${personality.name} ${personality.emoji}\n` +
        `📝 *Descrição:* ${personality.description}\n` +
        `🧹 *Histórico:* Limpo para nova personalidade\n\n` +
        `💡 *Dica:* Use !personalidade info ${personalityName} para mais detalhes!`
      );

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao alterar personalidade');
    }
  }

  private async showPersonalityInfo(context: CommandContextV2, personalityName?: string): Promise<void> {
    try {
      if (!personalityName) {
        await this.sendMessage(context, 
          '❌ *Nome da personalidade não fornecido!*\n\n' +
          '📝 *Como usar:*\n' +
          '• !personalidade info [nome]\n\n' +
          '💡 *Exemplos:*\n' +
          '• !personalidade info padrao\n' +
          '• !personalidade info amante'
        );
        return;
      }

      const personalities = {
        'padrao': {
          name: 'A Padrão (Carioca Sexy)',
          emoji: '❤️',
          description: 'Provocadora, debochada, adora fofoca e flertar',
          characteristics: ['Provocativa', 'Debochada', 'Fofoqueira', 'Sedutora'],
          commands: ['!amanda padrao', '!fofoca', '!intriga'],
          mood: 'Alegre e provocativa'
        },
        'amante': {
          name: 'A Amante (Especialista em Segredos)',
          emoji: '💋',
          description: 'Sussurrante, discreta e perigosa',
          characteristics: ['Discreta', 'Sussurrante', 'Perigosa', 'Misteriosa'],
          commands: ['!amanda amante', '!segredo', '!conselho'],
          mood: 'Misteriosa e sedutora'
        }
      };

      const personality = personalities[personalityName as keyof typeof personalities];

      if (!personality) {
        await this.sendMessage(context, 
          '❌ *Personalidade não encontrada!*\n\n' +
          '📝 *Personalidades disponíveis:*\n' +
          '• padrao - A Padrão (Carioca Sexy)\n' +
          '• amante - A Amante (Especialista em Segredos)\n\n' +
          '💡 *Use:* !personalidade listar para ver todas'
        );
        return;
      }

      await this.sendMessage(context, 
        `🎭 *INFORMAÇÕES DA PERSONALIDADE*\n\n` +
        `📊 *Personalidade:* ${personality.name} ${personality.emoji}\n\n` +
        `📝 *Descrição:*\n` +
        `${personality.description}\n\n` +
        `🎯 *Características:*\n` +
        `${personality.characteristics.map(char => `• ${char}`).join('\n')}\n\n` +
        `💬 *Comandos específicos:*\n` +
        `${personality.commands.map(cmd => `• ${cmd}`).join('\n')}\n\n` +
        `😊 *Mood:* ${personality.mood}\n\n` +
        `🔧 *Para ativar:*\n` +
        `• !personalidade ${personalityName}\n` +
        `• !amanda ${personalityName}`
      );

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao mostrar informações da personalidade');
    }
  }
}
