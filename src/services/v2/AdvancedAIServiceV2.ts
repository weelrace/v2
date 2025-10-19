import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { GoogleGenerativeAI, HarmCategory, HarmBlockThreshold } from '@google/generative-ai';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
import { ErrorHandlerV2 } from '@/core/v2/ErrorHandlerV2';
import { ValidationManagerV2 } from '@/core/v2/ValidationManagerV2';
import { CacheService } from '@/services/CacheService';
import { GenerativeAICallerV2 } from './GenerativeAICallerV2';
import * as crypto from 'crypto';

/**
 * 🤖 ADVANCED AI SERVICE V2
 * 
 * Sistema de IA avançado com integração Google Gemini, múltiplas personalidades,
 * sistema de fallback robusto, rate limiting inteligente e cache avançado.
 * 
 * @author Wellington
 * @version 2.0.0
 * @since 2024-01-15
 */

export interface AdvancedAIContext {
  userId: string;
  groupId?: string;
  messageId: string;
  conversationHistory: ConversationMessage[];
  userProfile: UserProfile;
  groupContext?: GroupContext;
  timestamp: Date;
  metadata: Record<string, any>;
  personality: string;
  sentiment?: SentimentAnalysis;
  intent?: string;
}

export interface ConversationMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  messageId: string;
  metadata?: Record<string, any>;
}

export interface UserProfile {
  name: string;
  personality: string;
  preferences: AIPreferences;
  history: ConversationHistory;
  level: string;
  language: string;
}

export interface AIPreferences {
  responseStyle: 'formal' | 'casual' | 'friendly' | 'professional';
  humorLevel: 'none' | 'low' | 'medium' | 'high';
  technicalLevel: 'beginner' | 'intermediate' | 'advanced';
  topics: string[];
  avoidTopics: string[];
  maxResponseLength: number;
  useEmojis: boolean;
  useSlang: boolean;
}

export interface GroupContext {
  name: string;
  topic: string;
  rules: string[];
  members: GroupMember[];
  settings: GroupAISettings;
}

export interface GroupMember {
  userId: string;
  name: string;
  role: string;
  isActive: boolean;
}

export interface GroupAISettings {
  aiEnabled: boolean;
  personality: string;
  responseFrequency: 'low' | 'medium' | 'high';
  contextAwareness: boolean;
  moderationEnabled: boolean;
  learningEnabled: boolean;
}

export interface ConversationHistory {
  totalMessages: number;
  averageLength: number;
  topics: string[];
  sentiment: SentimentAnalysis;
  lastActivity: Date;
  favoriteTopics: string[];
}

export interface SentimentAnalysis {
  positive: number;
  negative: number;
  neutral: number;
  overall: 'positive' | 'negative' | 'neutral';
  confidence: number;
}

export interface AdvancedAIResponse {
  content: string;
  type: 'text' | 'suggestion' | 'question' | 'command';
  confidence: number;
  processingTime: number;
  tokensUsed: number;
  metadata: AIResponseMetadata;
  personality: string;
  model: string;
  apiKey: string;
  cacheHit: boolean;
  contextUsed: boolean;
  sentiment: string;
  intent: string;
}

export interface AIResponseMetadata {
  model: string;
  temperature: number;
  maxTokens: number;
  stopReason: string;
  suggestions: string[];
  followUpQuestions: string[];
  relatedTopics: string[];
}

export interface AIAnalysis {
  intent: string;
  entities: Entity[];
  sentiment: SentimentAnalysis;
  topics: string[];
  keywords: string[];
  actionRequired: boolean;
  suggestedResponse: string;
  confidence: number;
}

export interface Entity {
  type: 'person' | 'location' | 'organization' | 'date' | 'time' | 'number' | 'url' | 'email';
  value: string;
  confidence: number;
  startIndex: number;
  endIndex: number;
}

export interface AIConfiguration {
  model: string;
  temperature: number;
  maxTokens: number;
  topP: number;
  frequencyPenalty: number;
  presencePenalty: number;
  stopSequences: string[];
  systemPrompt: string;
}

export interface PerformanceMetrics {
  averageResponseTime: number;
  successRate: number;
  cacheHitRate: number;
  errorRate: number;
  requestsPerMinute: number;
}

export interface KeyHealthStats {
  successes: number;
  failures: number;
  lastUsed: number;
  isAvailable?: boolean;
  rateLimitedUntil?: number;
}

@injectable()
export class AdvancedAIServiceV2 {
  private readonly conversationCache = new Map<string, ConversationMessage[]>();
  private readonly analysisCache = new Map<string, AIAnalysis>();
  private readonly responseCache = new Map<string, AdvancedAIResponse>();
  private readonly configuration: AIConfiguration;
  
  // Sistema de chaves API e rotação
  private readonly apiKeys: string[] = [];
  private readonly availableKeys: string[] = [];
  private readonly keyHealthStats = new Map<string, KeyHealthStats>();
  private readonly apiKeyFailures = new Map<string, number>();
  private roundRobinIndex = 0;
  
  // Sistema de rate limiting
  private readonly requestQueue: Array<() => Promise<any>> = [];
  private isProcessing = false;
  
  // Sistema de cache avançado
  private readonly memoryCache = new Map<string, any>();
  private readonly cacheTTL = new Map<string, number>();
  
  // Métricas de performance
  private readonly metrics: PerformanceMetrics = {
    averageResponseTime: 0,
    successRate: 0,
    cacheHitRate: 0,
    errorRate: 0,
    requestsPerMinute: 0
  };
  
  // Configurações de segurança do Gemini
  private readonly safetySettings = [
    {
      category: HarmCategory.HARM_CATEGORY_HARASSMENT,
      threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
    },
    {
      category: HarmCategory.HARM_CATEGORY_HATE_SPEECH,
      threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
    },
    {
      category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT,
      threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
    },
    {
      category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
      threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
    }
  ];

  constructor(
    @inject(TYPES.PerformanceMonitor) private performanceMonitor: PerformanceMonitor,
    @inject(TYPES.ErrorHandlerV2) private errorHandler: ErrorHandlerV2,
    @inject(TYPES.ValidationManagerV2) private validationManager: ValidationManagerV2,
    @inject(TYPES.CacheService) private cacheService: CacheService,
    @inject(TYPES.GenerativeAICallerV2) private generativeCaller: GenerativeAICallerV2
  ) {
    this.configuration = this.initializeConfiguration();
    this.initializeApiKeys();
    this.startHealthMonitoring();
  }

  /**
   * 🤖 Processa mensagem com IA avançada
   */
  public async processMessage(
    context: AdvancedAIContext,
    message: string
  ): Promise<AdvancedAIResponse> {
    const startTime = process.hrtime.bigint();

    try {
      // 1. Validar contexto
      const validationResult = await this.validateAIContext(context);
      if (!validationResult.valid) {
        throw new Error(`Contexto de IA inválido: ${validationResult.errors[0]?.message}`);
      }

      // 2. Analisar mensagem
      const analysis = await this.analyzeMessage(message, context);

      // 3. Verificar cache
      const cacheKey = this.generateCacheKey(message, context);
      const cached = await this.getCachedResponse(cacheKey);
      if (cached) {
        this.metrics.cacheHitRate = (this.metrics.cacheHitRate + 1) / 2;
        return cached;
      }

      // 4. Gerar resposta
      const response = await this.generateResponse(message, context, analysis);

      // 5. Cachear resposta
      await this.setCachedResponse(cacheKey, response, 300); // 5 minutos

      // 6. Atualizar histórico
      await this.updateConversationHistory(context, message, response);

      // 7. Atualizar métricas
      const processingTime = Number(process.hrtime.bigint() - startTime) / 1_000_000;
      this.updatePerformanceMetrics(processingTime, true);

      return response;

    } catch (error) {
      await this.errorHandler.handleError(error, {
        module: 'AdvancedAIServiceV2',
        function: 'processMessage',
        userId: context.userId,
        groupId: context.groupId,
        metadata: { messageId: context.messageId }
      });

      this.updatePerformanceMetrics(0, false);
      throw error;
    } finally {
      this.performanceMonitor.recordExecutionTime('AdvancedAIServiceV2.processMessage', startTime);
    }
  }

  /**
   * 🔍 Analisa mensagem com IA avançada
   */
  public async analyzeMessage(
    message: string,
    context: AdvancedAIContext
  ): Promise<AIAnalysis> {
    const startTime = process.hrtime.bigint();

    try {
      // Verificar cache
      const cacheKey = this.generateAnalysisCacheKey(message, context);
      const cached = this.analysisCache.get(cacheKey);
      if (cached) {
        return cached;
      }

      // Realizar análise
      const analysis: AIAnalysis = {
        intent: await this.detectIntent(message, context),
        entities: await this.extractEntities(message),
        sentiment: await this.analyzeSentiment(message),
        topics: await this.extractTopics(message, context),
        keywords: await this.extractKeywords(message),
        actionRequired: await this.detectActionRequired(message, context),
        suggestedResponse: await this.generateSuggestedResponse(message, context),
        confidence: await this.calculateConfidence(message, context)
      };

      // Cachear análise
      this.analysisCache.set(cacheKey, analysis);

      return analysis;

    } catch (error) {
      await this.errorHandler.handleError(error, {
        module: 'AdvancedAIServiceV2',
        function: 'analyzeMessage',
        userId: context.userId,
        groupId: context.groupId,
        metadata: { messageId: context.messageId }
      });

      throw error;
    } finally {
      this.performanceMonitor.recordExecutionTime('AdvancedAIServiceV2.analyzeMessage', startTime);
    }
  }

  /**
   * 💬 Gera resposta contextual avançada
   */
  public async generateContextualResponse(
    context: AdvancedAIContext,
    prompt: string
  ): Promise<AdvancedAIResponse> {
    const startTime = process.hrtime.bigint();

    try {
      // Construir prompt contextual
      const contextualPrompt = await this.buildContextualPrompt(context, prompt);

      // Analisar prompt
      const analysis = await this.analyzeMessage(prompt, context);

      // Gerar resposta
      const response = await this.generateResponse(contextualPrompt, context, analysis);

      return response;

    } catch (error) {
      await this.errorHandler.handleError(error, {
        module: 'AdvancedAIServiceV2',
        function: 'generateContextualResponse',
        userId: context.userId,
        groupId: context.groupId,
        metadata: { messageId: context.messageId }
      });

      throw error;
    } finally {
      this.performanceMonitor.recordExecutionTime('AdvancedAIServiceV2.generateContextualResponse', startTime);
    }
  }

  /**
   * 🎯 Detecta intenção da mensagem
   */
  private async detectIntent(message: string, context: AdvancedAIContext): Promise<string> {
    const intents = [
      'greeting', 'question', 'command', 'complaint', 'compliment',
      'request', 'joke', 'help', 'goodbye', 'flirt', 'insult', 'unknown'
    ];

    const lowerMessage = message.toLowerCase();
    
    // Análise de intenção baseada em padrões
    if (lowerMessage.includes('olá') || lowerMessage.includes('oi') || lowerMessage.includes('e aí')) {
      return 'greeting';
    }
    if (lowerMessage.includes('?')) {
      return 'question';
    }
    if (lowerMessage.startsWith('!') || lowerMessage.startsWith('/')) {
      return 'command';
    }
    if (lowerMessage.includes('obrigado') || lowerMessage.includes('valeu') || lowerMessage.includes('obrigada')) {
      return 'compliment';
    }
    if (lowerMessage.includes('ajuda') || lowerMessage.includes('help')) {
      return 'help';
    }
    if (lowerMessage.includes('tchau') || lowerMessage.includes('até logo')) {
      return 'goodbye';
    }
    if (lowerMessage.includes('gost') || lowerMessage.includes('amor') || lowerMessage.includes('linda')) {
      return 'flirt';
    }
    if (lowerMessage.includes('idiota') || lowerMessage.includes('burro') || lowerMessage.includes('estúpido')) {
      return 'insult';
    }

    return 'unknown';
  }

  /**
   * 🏷️ Extrai entidades da mensagem
   */
  private async extractEntities(message: string): Promise<Entity[]> {
    const entities: Entity[] = [];

    // Detectar URLs
    const urlRegex = /https?:\/\/[^\s]+/g;
    const urls = message.match(urlRegex);
    if (urls) {
      urls.forEach(url => {
        entities.push({
          type: 'url',
          value: url,
          confidence: 0.9,
          startIndex: message.indexOf(url),
          endIndex: message.indexOf(url) + url.length
        });
      });
    }

    // Detectar emails
    const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g;
    const emails = message.match(emailRegex);
    if (emails) {
      emails.forEach(email => {
        entities.push({
          type: 'email',
          value: email,
          confidence: 0.9,
          startIndex: message.indexOf(email),
          endIndex: message.indexOf(email) + email.length
        });
      });
    }

    // Detectar números
    const numberRegex = /\b\d+\b/g;
    const numbers = message.match(numberRegex);
    if (numbers) {
      numbers.forEach(number => {
        entities.push({
          type: 'number',
          value: number,
          confidence: 0.8,
          startIndex: message.indexOf(number),
          endIndex: message.indexOf(number) + number.length
        });
      });
    }

    return entities;
  }

  /**
   * 😊 Analisa sentimento da mensagem
   */
  private async analyzeSentiment(message: string): Promise<SentimentAnalysis> {
    const positiveWords = [
      'bom', 'ótimo', 'excelente', 'fantástico', 'incrível', 'maravilhoso',
      'perfeito', 'lindo', 'linda', 'amor', 'gost', 'feliz', 'alegre',
      'divertido', 'legal', 'bacana', 'show', 'top', 'massa'
    ];
    
    const negativeWords = [
      'ruim', 'terrível', 'horrível', 'péssimo', 'odioso', 'detesto',
      'chato', 'boring', 'triste', 'deprimido', 'raiva', 'ódio',
      'nojento', 'nojo', 'repugnante', 'asqueroso'
    ];

    const lowerMessage = message.toLowerCase();
    let positive = 0;
    let negative = 0;

    positiveWords.forEach(word => {
      if (lowerMessage.includes(word)) positive++;
    });

    negativeWords.forEach(word => {
      if (lowerMessage.includes(word)) negative++;
    });

    const total = positive + negative;
    const positiveScore = total > 0 ? positive / total : 0.5;
    const negativeScore = total > 0 ? negative / total : 0.5;
    const neutralScore = 1 - positiveScore - negativeScore;

    return {
      positive: positiveScore,
      negative: negativeScore,
      neutral: Math.max(0, neutralScore),
      overall: positiveScore > negativeScore ? 'positive' : negativeScore > positiveScore ? 'negative' : 'neutral',
      confidence: Math.max(positiveScore, negativeScore, neutralScore)
    };
  }

  /**
   * 🏷️ Extrai tópicos da mensagem
   */
  private async extractTopics(message: string, context: AdvancedAIContext): Promise<string[]> {
    const topics: string[] = [];

    const topicKeywords: Record<string, string[]> = {
      'tecnologia': ['computador', 'celular', 'internet', 'app', 'software', 'hardware', 'programação'],
      'esportes': ['futebol', 'basquete', 'corrida', 'academia', 'treino', 'jogo', 'esporte'],
      'comida': ['comida', 'restaurante', 'receita', 'cozinha', 'sabor', 'delicioso', 'comer'],
      'viagem': ['viagem', 'passeio', 'férias', 'hotel', 'praia', 'montanha', 'turismo'],
      'trabalho': ['trabalho', 'emprego', 'reunião', 'projeto', 'chefe', 'escritório', 'carreira'],
      'amor': ['amor', 'namoro', 'relacionamento', 'casal', 'paixão', 'romance', 'coração'],
      'família': ['família', 'pai', 'mãe', 'irmão', 'irmã', 'filho', 'filha', 'parentes'],
      'saúde': ['saúde', 'médico', 'hospital', 'doença', 'tratamento', 'cuidado', 'bem-estar'],
      'dinheiro': ['dinheiro', 'salário', 'investimento', 'economia', 'finanças', 'gastos', 'poupança'],
      'entretenimento': ['filme', 'série', 'música', 'jogo', 'diversão', 'festa', 'show']
    };

    const lowerMessage = message.toLowerCase();
    Object.entries(topicKeywords).forEach(([topic, keywords]) => {
      if (keywords.some(keyword => lowerMessage.includes(keyword))) {
        topics.push(topic);
      }
    });

    return topics;
  }

  /**
   * 🔑 Extrai palavras-chave da mensagem
   */
  private async extractKeywords(message: string): Promise<string[]> {
    const words = message.toLowerCase()
      .replace(/[^\w\s]/g, '')
      .split(/\s+/)
      .filter(word => word.length > 3);

    const stopWords = [
      'que', 'para', 'com', 'uma', 'dos', 'das', 'pelo', 'pela', 'sobre', 'entre',
      'isso', 'aqui', 'ali', 'onde', 'quando', 'como', 'porque', 'então', 'mas',
      'porém', 'contudo', 'todavia', 'assim', 'dessa', 'desse', 'deste', 'desta'
    ];
    
    return words.filter(word => !stopWords.includes(word));
  }

  /**
   * ⚡ Detecta se ação é necessária
   */
  private async detectActionRequired(message: string, context: AdvancedAIContext): Promise<boolean> {
    const actionKeywords = [
      'ajuda', 'preciso', 'como', 'onde', 'quando', 'por que', 'pode',
      'consegue', 'sabe', 'faz', 'cria', 'gera', 'mostra', 'explica'
    ];
    
    const lowerMessage = message.toLowerCase();
    return actionKeywords.some(keyword => lowerMessage.includes(keyword));
  }

  /**
   * 💡 Gera sugestão de resposta
   */
  private async generateSuggestedResponse(message: string, context: AdvancedAIContext): Promise<string> {
    const intent = await this.detectIntent(message, context);
    
    const responses: Record<string, string> = {
      'greeting': 'Olá! Como posso ajudá-lo hoje?',
      'question': 'Essa é uma boa pergunta. Deixe-me pensar...',
      'compliment': 'Obrigado pelo elogio! Fico feliz em ajudar.',
      'complaint': 'Entendo sua preocupação. Vou verificar isso para você.',
      'help': 'Claro! Estou aqui para ajudar. O que você precisa?',
      'flirt': 'Que gentil! 😊 Como posso ajudá-lo?',
      'insult': 'Vamos manter o respeito, ok? Como posso ajudá-lo?'
    };

    return responses[intent] || 'Entendi. Como posso ajudá-lo?';
  }

  /**
   * 🧮 Calcula confiança da análise
   */
  private async calculateConfidence(message: string, context: AdvancedAIContext): Promise<number> {
    let confidence = 0.5; // Base

    // Aumentar confiança baseado em fatores
    if (message.length > 10) confidence += 0.1;
    if (message.includes('?')) confidence += 0.1;
    if (context.conversationHistory.length > 0) confidence += 0.1;
    if (context.sentiment && context.sentiment.confidence > 0.7) confidence += 0.1;

    return Math.min(1.0, confidence);
  }

  /**
   * 🤖 Gera resposta usando IA
   */
  private async generateResponse(
    message: string,
    context: AdvancedAIContext,
    analysis: AIAnalysis
  ): Promise<AdvancedAIResponse> {
    const startTime = process.hrtime.bigint();

    try {
      // Construir prompt
      const prompt = await this.buildPrompt(message, context, analysis);

      // Chamar API Gemini
      const content = await this.callGeminiAPI(prompt, context);

      const processingTime = Number(process.hrtime.bigint() - startTime) / 1_000_000;

      return {
        content,
        type: 'text',
        confidence: analysis.confidence,
        processingTime,
        tokensUsed: 0, // TODO: Implementar contagem de tokens
        metadata: {
          model: this.configuration.model,
          temperature: this.configuration.temperature,
          maxTokens: this.configuration.maxTokens,
          stopReason: 'stop',
          suggestions: [],
          followUpQuestions: [],
          relatedTopics: analysis.topics
        },
        personality: context.personality,
        model: this.configuration.model,
        apiKey: this.getCurrentApiKey(),
        cacheHit: false,
        contextUsed: true,
        sentiment: analysis.sentiment.overall,
        intent: analysis.intent
      };

    } catch (error) {
      throw new Error(`Erro ao gerar resposta de IA: ${error instanceof Error ? error.message : 'Erro desconhecido'}`);
    }
  }

  /**
   * 🔧 Constrói prompt para IA
   */
  private async buildPrompt(
    message: string,
    context: AdvancedAIContext,
    analysis: AIAnalysis
  ): Promise<string> {
    const systemPrompt = await this.getPersonalityContent(context.personality);
    const userProfile = context.userProfile;
    const groupContext = context.groupContext;

    let prompt = `${systemPrompt}\n\n`;
    
    if (groupContext) {
      prompt += `Contexto do grupo: ${groupContext.name}\n`;
      prompt += `Tópico: ${groupContext.topic}\n`;
    }

    prompt += `Usuário: ${userProfile.name}\n`;
    prompt += `Personalidade: ${userProfile.personality}\n`;
    prompt += `Estilo de resposta: ${userProfile.preferences.responseStyle}\n`;
    prompt += `Idioma: ${userProfile.language}\n\n`;

    prompt += `Mensagem do usuário: ${message}\n\n`;
    prompt += `Análise:\n`;
    prompt += `- Intenção: ${analysis.intent}\n`;
    prompt += `- Sentimento: ${analysis.sentiment.overall}\n`;
    prompt += `- Tópicos: ${analysis.topics.join(', ')}\n\n`;

    prompt += `Responda de forma natural e útil:`;

    return prompt;
  }

  /**
   * 🔧 Constrói prompt contextual
   */
  private async buildContextualPrompt(context: AdvancedAIContext, prompt: string): Promise<string> {
    const conversationHistory = context.conversationHistory.slice(-5); // Últimas 5 mensagens
    const historyText = conversationHistory
      .map(msg => `${msg.role}: ${msg.content}`)
      .join('\n');

    return `${prompt}\n\nHistórico da conversa:\n${historyText}`;
  }

  /**
   * 🌐 Chama API de IA com sistema de rotação avançado
   */
  private async callGeminiAPI(prompt: string, context: AdvancedAIContext): Promise<string> {
    try {
      console.log('🤖 [AdvancedAIServiceV2] Iniciando chamada com sistema de rotação avançado...');
      
      // Usar o novo sistema de rotação
      const result = await this.generativeCaller.callGenerativeAPI(
        prompt,
        await this.getPersonalityContent(context.personality),
        context.conversationHistory
      );
      
      if (result.success) {
        console.log(`✅ [AdvancedAIServiceV2] Sucesso em ${result.responseTime}ms com ${result.attempts} tentativas`);
        return result.data;
      } else {
        console.warn(`⚠️ [AdvancedAIServiceV2] Falha após ${result.rounds} rodadas e ${result.attempts} tentativas`);
        
        // Marcar como erro de quota se foi erro 429
        const isQuotaError = result.error && (
          result.error.status === 429 || 
          result.error.message?.includes('429') || 
          result.error.message?.includes('quota') ||
          result.error.message?.includes('Too Many Requests')
        );
        
        if (isQuotaError) {
          context.metadata = { ...context.metadata, isQuotaError: true };
        }
        
        return this.getFallbackResponse(prompt, context);
      }
      
    } catch (error: any) {
      console.error('❌ [AdvancedAIServiceV2] Erro no sistema de rotação:', error);
      
      // Fallback para sistema antigo em caso de erro
      return await this.fallbackToLegacyAPI(prompt, context);
    }
  }

  /**
   * 🔑 Obtém próxima chave API usando round-robin
   */
  private getNextApiKeyRoundRobin(): string | null {
    this.updateAvailableKeys();
    
    if (this.availableKeys.length === 0) {
      console.log('[AdvancedAIServiceV2] ⚠️ Nenhuma chave disponível, usando todas as chaves (modo emergência)');
      this.availableKeys.push(...this.apiKeys);
    }
    
    const selectedKey = this.availableKeys[this.roundRobinIndex % this.availableKeys.length];
    this.roundRobinIndex++;
    
    return selectedKey;
  }

  /**
   * 🔄 Fallback para próximo modelo
   */
  private async fallbackToNextModel(prompt: string, context: AdvancedAIContext): Promise<string> {
    const models = ['gemini-2.0-flash-lite', 'gemini-1.5-flash', 'gemini-1.5-pro'];
    
    for (const model of models) {
      // Tentar com todas as chaves disponíveis para este modelo
      for (let i = 0; i < this.apiKeys.length; i++) {
        try {
          const apiKey = this.getNextApiKeyRoundRobin();
          if (!apiKey) continue;
          
          console.log(`[AdvancedAIServiceV2] Tentando modelo ${model} com chave ${i + 1}/${this.apiKeys.length}`);
          
          const genAI = new GoogleGenerativeAI(apiKey);
          const modelInstance = genAI.getGenerativeModel({ 
            model,
            safetySettings: this.safetySettings
          });
          
          const result = await modelInstance.generateContent(prompt);
          const response = await result.response;
          
          // Marcar chave como sucesso
          this.updateKeyHealth(apiKey, true);
          
          return response.text();
        } catch (error: any) {
          console.log(`[AdvancedAIServiceV2] Modelo ${model} com chave ${i + 1} falhou:`, error.message);
          
          // Se é erro 429, marcar chave como rate limited
          if (error.status === 429 || error.message?.includes('429') || error.message?.includes('rate limit')) {
            const currentKey = this.getCurrentApiKey();
            if (currentKey) {
              this.markKeyAsRateLimited(currentKey);
            }
          }
          
          continue;
        }
      }
    }
    
    // Se todos os modelos e chaves falharam, usar resposta de fallback
    console.warn('[AdvancedAIServiceV2] Todos os modelos e chaves falharam, usando resposta de fallback');
    return this.getFallbackResponse(prompt, context);
  }

  /**
   * 🔄 Resposta de fallback quando API não está disponível
   */
  private getFallbackResponse(prompt: string, context: AdvancedAIContext): string {
    // Respostas divertidas para erro 429 (quota exceeded)
    const quotaExceededResponses = [
      'Ah calma aí po, toda hora me chamando 😅',
      'Nossa, que puxação! Deixa eu descansar um pouquinho 😴',
      'Eita, tô cansada! Me dá um tempo aí, beleza? 😮‍💨',
      'Poxa, tô sobrecarregada! Me chama daqui a pouco 😊',
      'Nossa, que movimento! Deixa eu respirar um pouquinho 😅',
      'Eita, tô no limite! Me chama depois, ok? 😉',
      'Poxa, tô exausta! Me dá um tempo pra descansar 😴',
      'Nossa, que puxação! Me chama daqui a pouco 😅',
      'Eita, tô cansada! Deixa eu descansar um pouquinho 😮‍💨',
      'Poxa, tô sobrecarregada! Me chama depois, beleza? 😊'
    ];

    // Respostas normais para outros casos
    const normalResponses = [
      'Oi! Como posso te ajudar hoje? 😊',
      'Interessante! Me conta mais sobre isso...',
      'Entendi! Vamos conversar sobre isso.',
      'Que legal! Eu adoro conversar com você.',
      'Perfeito! Estou aqui para te ajudar.',
      'Opa! Como você está? 😉',
      'Oi baby! Tudo bem? 💋',
      'E aí, cria! O que tá rolando? 🔥'
    ];

    // Verificar se é erro de quota (429) baseado no contexto
    const isQuotaError = context.metadata?.isQuotaError || false;
    
    if (isQuotaError) {
      // Usar respostas divertidas para erro 429
      return quotaExceededResponses[Math.floor(Math.random() * quotaExceededResponses.length)];
    }

    // Usar personalidade baseada no contexto
    if (context.personality === 'padrao') {
      return normalResponses[Math.floor(Math.random() * normalResponses.length)];
    }

    return normalResponses[0]; // Resposta padrão
  }

  /**
   * 🎭 Obtém conteúdo da personalidade
   */
  private async getPersonalityContent(personality: string): Promise<string> {
    try {
      // Importar personalidade dinamicamente
      const personalityModule = await import(`@/personalities/${personality}`);
      return personalityModule[`${personality}Personality`] || personalityModule.default;
    } catch (error) {
      console.warn(`[AdvancedAIServiceV2] Personalidade ${personality} não encontrada, usando padrão`);
      return await this.getPersonalityContent('padrao');
    }
  }

  /**
   * 🔑 Obtém chave API atual
   */
  private getCurrentApiKey(): string {
    return this.availableKeys[this.roundRobinIndex % this.availableKeys.length] || '';
  }

  /**
   * 📊 Atualiza saúde da chave API
   */
  private updateKeyHealth(apiKey: string, success: boolean): void {
    const stats = this.keyHealthStats.get(apiKey) || { successes: 0, failures: 0, lastUsed: 0 };
    
    if (success) {
      stats.successes++;
      stats.isAvailable = true;
    } else {
      stats.failures++;
      this.apiKeyFailures.set(apiKey, Date.now());
    }
    
    stats.lastUsed = Date.now();
    this.keyHealthStats.set(apiKey, stats);
  }

  /**
   * 🚫 Marca chave como rate limited por 5 minutos
   */
  private markKeyAsRateLimited(apiKey: string): void {
    const stats = this.keyHealthStats.get(apiKey);
    if (stats) {
      stats.lastUsed = Date.now();
      stats.failures++;
      // Marcar como indisponível por 5 minutos
      stats.isAvailable = false;
      stats.rateLimitedUntil = Date.now() + (5 * 60 * 1000);
    }
  }

  /**
   * 🔄 Atualiza chaves disponíveis
   */
  private updateAvailableKeys(): void {
    const now = Date.now();
    this.availableKeys.length = 0;
    
    for (const key of this.apiKeys) {
      const failureTime = this.apiKeyFailures.get(key) || 0;
      const timeSinceFailure = now - failureTime;
      const stats = this.keyHealthStats.get(key);
      
      // Verificar se chave está rate limited
      const isRateLimited = stats?.rateLimitedUntil && now < stats.rateLimitedUntil;
      
      // Chave disponível se:
      // 1. Não falhou recentemente (30 segundos)
      // 2. Não está rate limited
      // 3. Está marcada como disponível (ou não tem stats)
      if (timeSinceFailure > 30000 && !isRateLimited && (stats?.isAvailable !== false)) {
        this.availableKeys.push(key);
      }
    }
    
    console.log(`[AdvancedAIServiceV2] ${this.availableKeys.length}/${this.apiKeys.length} chaves disponíveis`);
  }

  /**
   * ⚙️ Inicializa configuração
   */
  private initializeConfiguration(): AIConfiguration {
    return {
      model: process.env.GEMINI_MODELS?.split(',')[0] || 'gemini-2.0-flash-lite',
      temperature: 0.7,
      maxTokens: 1000,
      topP: 0.9,
      frequencyPenalty: 0.1,
      presencePenalty: 0.1,
      stopSequences: ['\n\n', 'Human:', 'Assistant:'],
      systemPrompt: 'Você é Amanda, uma assistente de IA útil e amigável. Responda de forma clara e concisa, sempre tentando ajudar o usuário.'
    };
  }

  /**
   * 🔑 Inicializa chaves API
   */
  private initializeApiKeys(): void {
    // Buscar chaves do ambiente
    for (let i = 1; i <= 50; i++) {
      const key = process.env[`GEMINI_API_KEY_${i}`];
      if (key) {
        this.apiKeys.push(key);
      }
    }
    
    // Adicionar chave única se disponível
    const singleKey = process.env.GEMINI_API_KEY;
    if (singleKey && !this.apiKeys.includes(singleKey)) {
      this.apiKeys.unshift(singleKey);
    }
    
    console.log(`🔑 [AdvancedAIServiceV2] ${this.apiKeys.length} chaves API carregadas`);
  }

  /**
   * 🏥 Inicia monitoramento de saúde
   */
  private startHealthMonitoring(): void {
    setInterval(() => {
      this.checkSystemHealth();
    }, 30000); // Verificar a cada 30 segundos
  }

  /**
   * 🏥 Verifica saúde do sistema
   */
  private checkSystemHealth(): void {
    const metrics = this.getPerformanceMetrics();
    
    // Alerta de alta taxa de erro
    if (metrics.errorRate > 0.1) {
      console.error('[AdvancedAIServiceV2] 🚨 ALERTA: Taxa de erro alta:', metrics.errorRate);
    }
    
    // Alerta de tempo de resposta alto
    if (metrics.averageResponseTime > 5000) {
      console.warn('[AdvancedAIServiceV2] ⚠️ ALERTA: Tempo de resposta alto:', metrics.averageResponseTime);
    }
    
    // Alerta de baixa taxa de cache
    if (metrics.cacheHitRate < 0.3) {
      console.warn('[AdvancedAIServiceV2] ⚠️ ALERTA: Taxa de cache baixa:', metrics.cacheHitRate);
    }
  }

  /**
   * 📊 Atualiza métricas de performance
   */
  private updatePerformanceMetrics(responseTime: number, success: boolean): void {
    this.metrics.averageResponseTime = 
      (this.metrics.averageResponseTime + responseTime) / 2;
    
    if (success) {
      this.metrics.successRate = (this.metrics.successRate + 1) / 2;
    } else {
      this.metrics.errorRate = (this.metrics.errorRate + 1) / 2;
    }
  }

  /**
   * 🔑 Gera chave de cache
   */
  private generateCacheKey(message: string, context: AdvancedAIContext): string {
    const dataHash = JSON.stringify({ 
      message, 
      userId: context.userId, 
      groupId: context.groupId,
      personality: context.personality
    });
    return `ai_response_${crypto.createHash('md5').update(dataHash).digest('hex').slice(0, 16)}`;
  }

  /**
   * 🔑 Gera chave de cache de análise
   */
  private generateAnalysisCacheKey(message: string, context: AdvancedAIContext): string {
    const dataHash = JSON.stringify({ message, userId: context.userId });
    return `ai_analysis_${crypto.createHash('md5').update(dataHash).digest('hex').slice(0, 16)}`;
  }

  /**
   * 💾 Obtém resposta do cache
   */
  private async getCachedResponse(cacheKey: string): Promise<AdvancedAIResponse | null> {
    // Verificar cache em memória
    let value = this.memoryCache.get(cacheKey);
    if (value) {
      const ttl = this.cacheTTL.get(cacheKey) || 0;
      if (Date.now() < ttl) {
        return value;
      } else {
        this.memoryCache.delete(cacheKey);
        this.cacheTTL.delete(cacheKey);
      }
    }
    
    // Verificar cache Redis
    try {
      value = await this.cacheService.get(cacheKey);
      if (value) {
        this.memoryCache.set(cacheKey, value);
        return value;
      }
    } catch (error) {
      console.warn('[AdvancedAIServiceV2] Erro ao acessar cache Redis:', error);
    }
    
    return null;
  }

  /**
   * 💾 Define resposta no cache
   */
  private async setCachedResponse(cacheKey: string, value: AdvancedAIResponse, ttl: number): Promise<void> {
    const expiryTime = Date.now() + (ttl * 1000);
    
    // Salvar em cache em memória
    this.memoryCache.set(cacheKey, value);
    this.cacheTTL.set(cacheKey, expiryTime);
    
    // Salvar em cache Redis
    try {
      await this.cacheService.set(cacheKey, value, { ttl });
    } catch (error) {
      console.warn('[AdvancedAIServiceV2] Erro ao salvar no cache Redis:', error);
    }
  }

  /**
   * ✅ Valida contexto de IA
   */
  private async validateAIContext(context: AdvancedAIContext): Promise<any> {
    const rules = [
      {
        field: 'userId',
        required: true,
        type: 'string' as const,
        pattern: /^\d+@s\.whatsapp\.net$|^[a-zA-Z0-9]+@lid(\.whatsapp\.net)?$/
      },
      {
        field: 'messageId',
        required: true,
        type: 'string' as const,
        minLength: 1
      },
      {
        field: 'conversationHistory',
        required: true,
        type: 'array' as const
      },
      {
        field: 'userProfile',
        required: true,
        type: 'object' as const
      },
      {
        field: 'personality',
        required: true,
        type: 'string' as const
      }
    ];

    return this.validationManager.validate(context, rules, {});
  }

  /**
   * 📝 Atualiza histórico da conversa
   */
  private async updateConversationHistory(
    context: AdvancedAIContext,
    message: string,
    response: AdvancedAIResponse
  ): Promise<void> {
    const conversationKey = `${context.userId}_${context.groupId || 'private'}`;
    const history = this.conversationCache.get(conversationKey) || [];

    // Adicionar mensagem do usuário
    history.push({
      role: 'user',
      content: message,
      timestamp: new Date(),
      messageId: context.messageId
    });

    // Adicionar resposta da IA
    history.push({
      role: 'assistant',
      content: response.content,
      timestamp: new Date(),
      messageId: `ai_${Date.now()}`
    });

    // Manter apenas as últimas 50 mensagens
    if (history.length > 50) {
      history.splice(0, history.length - 50);
    }

    this.conversationCache.set(conversationKey, history);
  }

  /**
   * 📊 Obtém estatísticas do serviço
   */
  public getServiceStats(): any {
    return {
      activeConversations: this.conversationCache.size,
      cachedAnalyses: this.analysisCache.size,
      cachedResponses: this.responseCache.size,
      configuration: this.configuration,
      apiKeysCount: this.apiKeys.length,
      availableKeysCount: this.availableKeys.length,
      metrics: this.getPerformanceMetrics(),
      supportedIntents: ['greeting', 'question', 'command', 'complaint', 'compliment', 'request', 'joke', 'help', 'goodbye', 'flirt', 'insult'],
      supportedLanguages: ['pt-BR', 'en-US', 'es-ES']
    };
  }

  /**
   * 📊 Obtém métricas de performance
   */
  public getPerformanceMetrics(): PerformanceMetrics {
    return { ...this.metrics };
  }

  /**
   * 🏥 Verifica se sistema está saudável
   */
  public isHealthy(): boolean {
    const metrics = this.getPerformanceMetrics();
    return metrics.errorRate < 0.1 && metrics.averageResponseTime < 5000;
  }

  /**
   * 🔑 Obtém status das chaves API
   */
  public getApiKeysStatus(): any {
    const status = [];
    
    for (const [key, stats] of this.keyHealthStats.entries()) {
      status.push({
        key: key.slice(-6), // Últimos 6 caracteres
        successes: stats.successes,
        failures: stats.failures,
        lastUsed: new Date(stats.lastUsed).toISOString(),
        isAvailable: this.availableKeys.includes(key)
      });
    }
    
    return status;
  }

  /**
   * 🧹 Limpa caches
   */
  public clearCaches(): void {
    this.conversationCache.clear();
    this.analysisCache.clear();
    this.responseCache.clear();
    this.memoryCache.clear();
    this.cacheTTL.clear();
  }

  /**
   * 🧹 Limpa cache de conversa específica
   */
  public clearConversationCache(userId: string, groupId?: string): void {
    const key = `${userId}_${groupId || 'private'}`;
    this.conversationCache.delete(key);
  }

  /**
   * ⏱️ Delay helper para retry
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * 🔄 Fallback para sistema legado
   */
  private async fallbackToLegacyAPI(prompt: string, context: AdvancedAIContext): Promise<string> {
    console.log('🔄 [AdvancedAIServiceV2] Usando fallback para sistema legado...');
    
    try {
      // Usar sistema antigo como fallback
      const apiKey = this.getNextApiKeyRoundRobin();
      if (!apiKey) {
        return this.getFallbackResponse(prompt, context);
      }

      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({ 
        model: this.configuration.model,
        safetySettings: this.safetySettings
      });
      
      const result = await model.generateContent(prompt);
      const response = await result.response;
      
      this.updateKeyHealth(apiKey, true);
      return response.text();
      
    } catch (error: any) {
      console.error('❌ [AdvancedAIServiceV2] Erro no fallback legado:', error);
      return this.getFallbackResponse(prompt, context);
    }
  }
}
