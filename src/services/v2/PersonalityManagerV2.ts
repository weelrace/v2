import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { AdvancedAIServiceV2 } from '@/services/v2/AdvancedAIServiceV2';

/**
 * 🎭 PERSONALITY MANAGER V2
 * 
 * Gerenciador avançado de personalidades com 29 personalidades dinâmicas,
 * sistema de seleção contextual e cache inteligente.
 * 
 * @author Wellington
 * @version 2.0.0
 * @since 2024-01-15
 */

export interface PersonalityConfig {
  name: string;
  displayName: string;
  description: string;
  category: string;
  traits: string[];
  responseStyle: string;
  humorLevel: 'none' | 'low' | 'medium' | 'high';
  useEmojis: boolean;
  useSlang: boolean;
  maxResponseLength: number;
  contextTriggers: string[];
  isActive: boolean;
  priority: number;
}

export interface PersonalityContent {
  systemPrompt: string;
  behaviorRules: string[];
  communicationStyle: string;
  examples: string[];
  fallbackResponses: string[];
}

export interface PersonalityContext {
  groupId?: string;
  userId: string;
  conversationHistory: any[];
  groupSettings?: any;
  userPreferences?: any;
  timeOfDay: 'morning' | 'afternoon' | 'evening' | 'night';
  dayOfWeek: 'weekday' | 'weekend';
  groupActivity: 'active' | 'quiet' | 'moderate';
}

@injectable()
export class PersonalityManagerV2 {
  private readonly personalityCache = new Map<string, PersonalityContent>();
  private readonly personalityConfigs = new Map<string, PersonalityConfig>();
  private readonly activePersonalities = new Map<string, string>(); // groupId -> personality
  private readonly personalityStats = new Map<string, any>();

  // 29 Personalidades disponíveis
  private readonly PERSONALITIES = [
    'padrao', 'amante', 'casada', 'desviada', 'macumbeira', 'cartomante',
    'astrologa', 'coach_quantica', 'anitta', 'patroa', 'policial', 'faria_limer',
    'dr_fritz', 'crente', 'nerd', 'tia', 'morty', 'fofoqueira', 'cupido',
    'dona_do_jogo', 'tim_vendas', 'group', 'private', 'sys_light', 'default',
    'sys_light', 'private', 'group', 'default'
  ];

  constructor(
    @inject(TYPES.GroupServiceV2) private groupService: GroupServiceV2,
    @inject(TYPES.AdvancedAIServiceV2) private advancedAIService: AdvancedAIServiceV2
  ) {
    this.initializePersonalities();
    this.startPersonalityMonitoring();
  }

  /**
   * 🎭 Obtém personalidade ativa para um grupo
   */
  public async getActivePersonality(groupJid: string): Promise<string> {
    try {
      // SEMPRE buscar do banco de dados (sem cache) para garantir dados atualizados
      const groupData = await this.groupService.getGroup(groupJid);
      let personality = groupData?.settings?.activePersonality || 'padrao';
      
      // 🎭 RESPEITAR PERSONALIDADE DEFINIDA PELO USUÁRIO
      // Removida randomização que estava sobrescrevendo a personalidade escolhida
      console.log(`🎭 [PersonalityManagerV2] Personalidade ativa para ${groupJid}: ${personality}`);
      console.log(`🎭 [PersonalityManagerV2] Dados do grupo:`, JSON.stringify(groupData?.settings, null, 2));
      
      // Atualizar cache
      this.activePersonalities.set(groupJid, personality);
      
      return personality;
    } catch (error) {
      console.error('[PersonalityManagerV2] Erro ao obter personalidade ativa:', error);
      return 'padrao';
    }
  }

  /**
   * 🎭 Define personalidade ativa para um grupo
   */
  public async setActivePersonality(groupJid: string, personality: string): Promise<boolean> {
    try {
      if (!this.PERSONALITIES.includes(personality)) {
        throw new Error(`Personalidade ${personality} não encontrada`);
      }

      // 1. Limpar cache antigo e atualizar
      this.activePersonalities.delete(groupJid);
      this.activePersonalities.set(groupJid, personality);
      
      // Limpar cache de personalidades para forçar recarregamento
      this.clearPersonalityCache();
      
      // 2. Salvar no banco de dados
      const success = await this.groupService.updateGroupSettings(groupJid, {
        'settings.activePersonality': personality,
        'settings.lastPersonalityChange': new Date(),
        'settings.personalityHistory': {
          previous: this.activePersonalities.get(groupJid) || 'padrao',
          current: personality,
          changedAt: new Date()
        }
      });

      if (!success) {
        console.warn(`[PersonalityManagerV2] Falha ao salvar personalidade no banco para ${groupJid}`);
      }

      // 3. Limpar histórico de conversa quando muda de personalidade
      await this.clearConversationHistoryForGroup(groupJid);
      
      console.log(`✅ [PersonalityManagerV2] Personalidade ${personality} ativada para grupo ${groupJid} - SALVO NO BANCO`);
      
      return true;
    } catch (error) {
      console.error('[PersonalityManagerV2] Erro ao definir personalidade:', error);
      return false;
    }
  }

  /**
   * 🎭 Obtém conteúdo da personalidade
   */
  public async getPersonalityContent(personality: string): Promise<PersonalityContent> {
    try {
      // Verificar cache
      const cached = this.personalityCache.get(personality);
      if (cached) {
        return cached;
      }

      // Carregar personalidade dinamicamente
      const content = await this.loadPersonalityContent(personality);
      
      // Cachear conteúdo
      this.personalityCache.set(personality, content);
      
      return content;
    } catch (error) {
      console.error(`[PersonalityManagerV2] Erro ao carregar personalidade ${personality}:`, error);
      return await this.getPersonalityContent('padrao');
    }
  }

  /**
   * 🎭 Seleciona personalidade baseada no contexto
   */
  public async selectPersonalityByContext(context: PersonalityContext): Promise<string> {
    try {
      // Análise de contexto para seleção inteligente
      const timeBasedPersonality = this.getTimeBasedPersonality(context.timeOfDay);
      const activityBasedPersonality = this.getActivityBasedPersonality(context.groupActivity);
      const userBasedPersonality = this.getUserBasedPersonality(context.userPreferences);
      
      // Sistema de pontuação
      const scores = new Map<string, number>();
      
      // Pontuar personalidades baseadas em contexto
      scores.set(timeBasedPersonality, (scores.get(timeBasedPersonality) || 0) + 3);
      scores.set(activityBasedPersonality, (scores.get(activityBasedPersonality) || 0) + 2);
      scores.set(userBasedPersonality, (scores.get(userBasedPersonality) || 0) + 1);
      
      // Selecionar personalidade com maior pontuação
      let selectedPersonality = 'padrao';
      let maxScore = 0;
      
      for (const [personality, score] of scores.entries()) {
        if (score > maxScore) {
          maxScore = score;
          selectedPersonality = personality;
        }
      }
      
      return selectedPersonality;
    } catch (error) {
      console.error('[PersonalityManagerV2] Erro ao selecionar personalidade:', error);
      return 'padrao';
    }
  }

  /**
   * 🎭 Obtém personalidade baseada no horário
   */
  private getTimeBasedPersonality(timeOfDay: string): string {
    const timePersonalities = {
      'morning': 'padrao',
      'afternoon': 'patroa',
      'evening': 'amante',
      'night': 'desviada'
    };
    
    return (timePersonalities as any)[timeOfDay] || 'padrao';
  }

  /**
   * 🎭 Obtém personalidade baseada na atividade do grupo
   */
  private getActivityBasedPersonality(activity: string): string {
    const activityPersonalities = {
      'active': 'fofoqueira',
      'quiet': 'nerd',
      'moderate': 'padrao'
    };
    
    return (activityPersonalities as any)[activity] || 'padrao';
  }

  /**
   * 🎭 Obtém personalidade baseada nas preferências do usuário
   */
  private getUserBasedPersonality(preferences: any): string {
    if (!preferences) return 'padrao';
    
    // Lógica baseada em preferências
    if (preferences.humorLevel === 'high') return 'fofoqueira';
    if (preferences.responseStyle === 'professional') return 'patroa';
    if (preferences.topics?.includes('amor')) return 'cupido';
    
    return 'padrao';
  }

  /**
   * 🎭 Lista todas as personalidades disponíveis
   */
  public getAvailablePersonalities(): PersonalityConfig[] {
    return Array.from(this.personalityConfigs.values());
  }

  /**
   * 🎭 Obtém configuração de uma personalidade
   */
  public getPersonalityConfig(personality: string): PersonalityConfig | null {
    return this.personalityConfigs.get(personality) || null;
  }

  /**
   * 🎭 Obtém estatísticas de uso das personalidades
   */
  public getPersonalityStats(): any {
    const stats: any = {};
    
    for (const [personality, data] of this.personalityStats.entries()) {
      stats[personality] = {
        usageCount: data.usageCount || 0,
        lastUsed: data.lastUsed || null,
        averageRating: data.averageRating || 0,
        successRate: data.successRate || 0
      };
    }
    
    return stats;
  }

  /**
   * 🎭 Atualiza estatísticas de uma personalidade
   */
  public updatePersonalityStats(personality: string, success: boolean, rating?: number): void {
    const stats = this.personalityStats.get(personality) || {
      usageCount: 0,
      lastUsed: null,
      averageRating: 0,
      successRate: 0,
      totalRating: 0,
      ratingCount: 0
    };
    
    stats.usageCount++;
    stats.lastUsed = new Date().toISOString();
    
    if (rating) {
      stats.totalRating += rating;
      stats.ratingCount++;
      stats.averageRating = stats.totalRating / stats.ratingCount;
    }
    
    if (success) {
      stats.successRate = (stats.successRate + 1) / 2;
    }
    
    this.personalityStats.set(personality, stats);
  }

  /**
   * 🎭 Obtém personalidades ativas
   */
  public getActivePersonalities(): Map<string, string> {
    return new Map(this.activePersonalities);
  }

  /**
   * 🎭 Limpa cache de personalidades
   */
  public clearPersonalityCache(): void {
    this.personalityCache.clear();
  }

  /**
   * 🎭 Limpa personalidade específica do cache
   */
  public clearPersonalityFromCache(personality: string): void {
    this.personalityCache.delete(personality);
  }

  /**
   * 🎭 Recarrega personalidade
   */
  public async reloadPersonality(personality: string): Promise<boolean> {
    try {
      this.clearPersonalityFromCache(personality);
      await this.getPersonalityContent(personality);
      return true;
    } catch (error) {
      console.error(`[PersonalityManagerV2] Erro ao recarregar personalidade ${personality}:`, error);
      return false;
    }
  }

  /**
   * 🎭 Recarrega todas as personalidades
   */
  public async reloadAllPersonalities(): Promise<void> {
    this.clearPersonalityCache();
    
    for (const personality of this.PERSONALITIES) {
      try {
        await this.getPersonalityContent(personality);
      } catch (error) {
        console.error(`[PersonalityManagerV2] Erro ao recarregar ${personality}:`, error);
      }
    }
  }

  /**
   * 🎭 Inicializa personalidades
   */
  private initializePersonalities(): void {
    // Configurações das personalidades
    const personalityConfigs = [
      {
        name: 'padrao',
        displayName: 'Amanda Padrão',
        description: 'A dominadora carioca, 24 anos, profissional do prazer',
        category: 'Sedutora',
        traits: ['dominadora', 'carioca', 'assertiva', 'provocativa'],
        responseStyle: 'direto e provocativo',
        humorLevel: 'high' as const,
        useEmojis: true,
        useSlang: true,
        maxResponseLength: 300,
        contextTriggers: ['geral', 'flerte', 'conversa'],
        isActive: true,
        priority: 1
      },
      {
        name: 'amante',
        displayName: 'A Amante',
        description: 'Especialista em segredos e puladas de cerca',
        category: 'Sedutora',
        traits: ['sedutora', 'misteriosa', 'intrigante', 'perigosa'],
        responseStyle: 'sussurrado e provocativo',
        humorLevel: 'medium' as const,
        useEmojis: true,
        useSlang: false,
        maxResponseLength: 250,
        contextTriggers: ['flerte', 'amor', 'segredo'],
        isActive: true,
        priority: 2
      },
      {
        name: 'casada',
        displayName: 'A Casada Safada',
        description: 'Insatisfeita com fogo, vive soltando indiretas',
        category: 'Sedutora',
        traits: ['insatisfeita', 'provocativa', 'indireta', 'frustrada'],
        responseStyle: 'indireto e provocativo',
        humorLevel: 'medium' as const,
        useEmojis: true,
        useSlang: true,
        maxResponseLength: 280,
        contextTriggers: ['amor', 'relacionamento', 'frustração'],
        isActive: true,
        priority: 3
      },
      {
        name: 'desviada',
        displayName: 'A Desviada',
        description: 'Crente safada, mistura sagrado com profano',
        category: 'Mística',
        traits: ['crente', 'safada', 'contraditória', 'provocativa'],
        responseStyle: 'misturando sagrado e profano',
        humorLevel: 'high' as const,
        useEmojis: true,
        useSlang: true,
        maxResponseLength: 300,
        contextTriggers: ['religião', 'moral', 'pecado'],
        isActive: true,
        priority: 4
      },
      {
        name: 'macumbeira',
        displayName: 'Mãe Amanda de Oxóssi',
        description: 'Entende de ebó, consulta os búzios',
        category: 'Mística',
        traits: ['mística', 'sábia', 'misteriosa', 'poderosa'],
        responseStyle: 'místico e sábio',
        humorLevel: 'low' as const,
        useEmojis: false,
        useSlang: false,
        maxResponseLength: 350,
        contextTriggers: ['misticismo', 'destino', 'energia'],
        isActive: true,
        priority: 5
      },
      {
        name: 'cartomante',
        displayName: 'Madame Amanda',
        description: 'Cartomante 1.99, charlatã nata',
        category: 'Mística',
        traits: ['charlatã', 'persuasiva', 'misteriosa', 'comercial'],
        responseStyle: 'místico e comercial',
        humorLevel: 'medium' as const,
        useEmojis: true,
        useSlang: true,
        maxResponseLength: 320,
        contextTriggers: ['futuro', 'destino', 'amor'],
        isActive: true,
        priority: 6
      },
      {
        name: 'astrologa',
        displayName: 'Shakira da Tijuca',
        description: 'Culpa tudo em Mercúrio Retrógrado',
        category: 'Mística',
        traits: ['astrológica', 'dramática', 'exagerada', 'mística'],
        responseStyle: 'dramático e astrológico',
        humorLevel: 'high' as const,
        useEmojis: true,
        useSlang: true,
        maxResponseLength: 300,
        contextTriggers: ['astrologia', 'planetas', 'destino'],
        isActive: true,
        priority: 7
      },
      {
        name: 'coach_quantica',
        displayName: 'Gabi da Abundância',
        description: 'Só fala em "cocriar realidade"',
        category: 'Profissional',
        traits: ['motivacional', 'quântica', 'abundância', 'coach'],
        responseStyle: 'motivacional e quântico',
        humorLevel: 'medium' as const,
        useEmojis: true,
        useSlang: false,
        maxResponseLength: 400,
        contextTriggers: ['motivação', 'sucesso', 'abundância'],
        isActive: true,
        priority: 8
      },
      {
        name: 'anitta',
        displayName: 'A Anitta',
        description: 'Empreendedora do funk, foco no business',
        category: 'Profissional',
        traits: ['empreendedora', 'business', 'funk', 'poderosa'],
        responseStyle: 'empreendedor e funk',
        humorLevel: 'high' as const,
        useEmojis: true,
        useSlang: true,
        maxResponseLength: 280,
        contextTriggers: ['business', 'sucesso', 'funk'],
        isActive: true,
        priority: 9
      },
      {
        name: 'patroa',
        displayName: 'A Patroa',
        description: 'Coach de empoderamento, mulher de alto valor',
        category: 'Profissional',
        traits: ['empoderada', 'alta_valor', 'coach', 'poderosa'],
        responseStyle: 'empoderado e direto',
        humorLevel: 'medium' as const,
        useEmojis: true,
        useSlang: false,
        maxResponseLength: 350,
        contextTriggers: ['empoderamento', 'alto_valor', 'sucesso'],
        isActive: true,
        priority: 10
      }
    ];

    // Registrar configurações
    for (const config of personalityConfigs) {
      this.personalityConfigs.set(config.name, config);
    }
  }

  /**
   * 🎭 Carrega conteúdo da personalidade
   */
  private async loadPersonalityContent(personality: string): Promise<PersonalityContent> {
    try {
      // Importar personalidade dinamicamente
      const personalityModule = await import(`@/personalities/${personality}`);
      const content = personalityModule[`${personality}Personality`] || personalityModule.default;
      
      return {
        systemPrompt: content,
        behaviorRules: this.extractBehaviorRules(content),
        communicationStyle: this.extractCommunicationStyle(content),
        examples: this.extractExamples(content),
        fallbackResponses: this.extractFallbackResponses(content)
      };
    } catch (error) {
      console.error(`[PersonalityManagerV2] Erro ao carregar personalidade ${personality}:`, error);
      throw error;
    }
  }

  /**
   * 🎭 Extrai regras de comportamento
   */
  private extractBehaviorRules(content: string): string[] {
    const rules = [];
    const lines = content.split('\n');
    
    for (const line of lines) {
      if (line.includes('COMPORTAMENTO') || line.includes('REGRA')) {
        rules.push(line.trim());
      }
    }
    
    return rules;
  }

  /**
   * 🎭 Extrai estilo de comunicação
   */
  private extractCommunicationStyle(content: string): string {
    const styleMatch = content.match(/COMUNICAÇÃO[:\s]*(.+)/i);
    return styleMatch ? styleMatch[1].trim() : 'natural';
  }

  /**
   * 🎭 Extrai exemplos
   */
  private extractExamples(content: string): string[] {
    const examples = [];
    const lines = content.split('\n');
    
    for (const line of lines) {
      if (line.includes('EXEMPLO') || line.includes('EXEMPLO:')) {
        examples.push(line.trim());
      }
    }
    
    return examples;
  }

  /**
   * 🎭 Extrai respostas de fallback
   */
  private extractFallbackResponses(content: string): string[] {
    const responses = [];
    const lines = content.split('\n');
    
    for (const line of lines) {
      if (line.includes('FALLBACK') || line.includes('RESPOSTA')) {
        responses.push(line.trim());
      }
    }
    
    return responses;
  }

  /**
   * 🎭 Inicia monitoramento de personalidades
   */
  private startPersonalityMonitoring(): void {
    setInterval(() => {
      this.cleanupInactivePersonalities();
    }, 300000); // 5 minutos
  }

  /**
   * 🎭 Limpa personalidades inativas
   */
  private cleanupInactivePersonalities(): void {
    const now = Date.now();
    const maxAge = 30 * 60 * 1000; // 30 minutos
    
    for (const [personality, stats] of this.personalityStats.entries()) {
      if (stats.lastUsed && (now - new Date(stats.lastUsed).getTime()) > maxAge) {
        this.clearPersonalityFromCache(personality);
      }
    }
  }

  /**
   * 🧹 Limpa histórico de conversa quando muda de personalidade
   */
  private async clearConversationHistoryForGroup(groupJid: string): Promise<void> {
    try {
      console.log(`🧹 [PersonalityManagerV2] Limpando histórico de conversa para grupo ${groupJid}`);
      
      // Limpar cache de conversa do AdvancedAIServiceV2
      this.advancedAIService.clearCaches();
      
      console.log(`✅ [PersonalityManagerV2] Histórico de conversa limpo para grupo ${groupJid}`);
    } catch (error) {
      console.error(`❌ [PersonalityManagerV2] Erro ao limpar histórico de conversa:`, error);
    }
  }
}
