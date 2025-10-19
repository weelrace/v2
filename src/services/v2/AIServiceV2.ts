import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
import { ErrorHandlerV2 } from '@/core/v2/ErrorHandlerV2';
import { ValidationManagerV2 } from '@/core/v2/ValidationManagerV2';
import { ConversationHistoryServiceV2 } from './ConversationHistoryServiceV2';
import { PersonalityManagerV2 } from './PersonalityManagerV2';
import { OptimizedKeyRotationServiceV2, KeySelectionResult } from './OptimizedKeyRotationServiceV2';

/**
 * 🤖 AI SERVICE V2
 * 
 * Serviço especializado para integração com IA no sistema V2.
 * Gerencia processamento de linguagem natural, geração de respostas e análise de contexto.
 * 
 * @author Wellington
 * @version 2.0.0
 * @since 2024-01-15
 */

export interface AIContext {
  userId: string;
  groupId?: string;
  messageId: string;
  conversationHistory: ConversationMessage[];
  userProfile: UserProfile;
  groupContext?: GroupContext;
  timestamp: Date;
  metadata: Record<string, any>;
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

export interface AIResponse {
  content: string;
  type: 'text' | 'suggestion' | 'question' | 'command';
  confidence: number;
  processingTime: number;
  tokensUsed: number;
  metadata: AIResponseMetadata;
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

@injectable()
export class AIServiceV2 {
  private readonly conversationCache = new Map<string, ConversationMessage[]>();
  private readonly analysisCache = new Map<string, AIAnalysis>();
  private readonly responseCache = new Map<string, AIResponse>();
  private readonly configuration: AIConfiguration;
  
  // 🔄 Sistema de rotação otimizado integrado

  constructor(
    @inject(TYPES.PerformanceMonitor) private performanceMonitor: PerformanceMonitor,
    @inject(TYPES.ErrorHandlerV2) private errorHandler: ErrorHandlerV2,
    @inject(TYPES.ValidationManagerV2) private validationManager: ValidationManagerV2,
    @inject(TYPES.ConversationHistoryServiceV2) private conversationHistoryService: ConversationHistoryServiceV2,
    @inject(TYPES.PersonalityManagerV2) private personalityManager: PersonalityManagerV2,
    @inject(TYPES.OptimizedKeyRotationServiceV2) private keyRotationService: OptimizedKeyRotationServiceV2
  ) {
    this.configuration = this.initializeConfiguration();
    this.initializeKeyRotationSystem();
  }

  /**
   * 🤖 Processa mensagem com IA
   */
  public async processMessage(
    context: AIContext,
    message: string
  ): Promise<AIResponse> {
    const startTime = process.hrtime.bigint();

    try {
      // 1. Validar contexto
      const validationResult = await this.validateAIContext(context);
      if (!validationResult.valid) {
        throw new Error(`Contexto de IA inválido: ${validationResult.errors[0]?.message}`);
      }

      // 2. Salvar mensagem do usuário no histórico persistente
      await this.conversationHistoryService.saveMessage(
        context.userId,
        context.groupId,
        'user',
        message,
        context.messageId
      );

      // 3. Carregar histórico de conversa persistente
      const conversationHistory = await this.conversationHistoryService.loadConversationHistory(
        context.userId,
        context.groupId,
        10 // Últimas 10 mensagens
      );

      // 4. Atualizar contexto com histórico persistente
      context.conversationHistory = conversationHistory.map(entry => ({
        role: entry.role as 'user' | 'assistant' | 'system',
        content: entry.text,
        timestamp: entry.timestamp,
        messageId: entry.messageId || undefined
      }));

      // 5. Analisar mensagem
      const analysis = await this.analyzeMessage(message, context);

      // 6. Verificar cache (DESABILITADO para evitar respostas repetitivas)
      // const cacheKey = this.generateCacheKey(message, context);
      // const cached = this.responseCache.get(cacheKey);
      // if (cached) {
      //   return cached;
      // }

      // 7. Gerar resposta
      const response = await this.generateResponse(message, context, analysis);

      // 8. Salvar resposta da IA no histórico persistente
      await this.conversationHistoryService.saveMessage(
        context.userId,
        context.groupId,
        'model',
        response.content,
        undefined,
        { processingTime: response.processingTime, confidence: response.confidence }
      );

      // 9. Cachear resposta (DESABILITADO para evitar respostas repetitivas)
      // this.responseCache.set(cacheKey, response);

      return response;

    } catch (error) {
      await this.errorHandler.handleError(error, {
        module: 'AIServiceV2',
        function: 'processMessage',
        userId: context.userId,
        groupId: context.groupId,
        metadata: { messageId: context.messageId }
      });

      // Se for erro 429 ou problema de API, retornar mensagem amigável
      if (error instanceof Error && (error.message.includes('429') || error.message.includes('quota'))) {
        console.log('😅 [AIServiceV2] API com problema, retornando mensagem amigável');
        return {
          content: 'ah calma ai po, toda hora me chamando 😅',
          type: 'text',
          confidence: 0.8,
          processingTime: Number(process.hrtime.bigint() - startTime) / 1_000_000,
          tokensUsed: 0,
          metadata: {
            model: this.configuration.model,
            temperature: this.configuration.temperature,
            maxTokens: this.configuration.maxTokens,
            stopReason: 'error',
            suggestions: [],
            followUpQuestions: [],
            relatedTopics: []
          }
        };
      }

      throw error;
    } finally {
      this.performanceMonitor.recordExecutionTime('AIServiceV2.processMessage', startTime);
    }
  }

  /**
   * 🔍 Analisa mensagem
   */
  public async analyzeMessage(
    message: string,
    context: AIContext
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
        confidence: 0.8 // TODO: Implementar cálculo real de confiança
      };

      // Cachear análise
      this.analysisCache.set(cacheKey, analysis);

      return analysis;

    } catch (error) {
      await this.errorHandler.handleError(error, {
        module: 'AIServiceV2',
        function: 'analyzeMessage',
        userId: context.userId,
        groupId: context.groupId,
        metadata: { messageId: context.messageId }
      });

      throw error;
    } finally {
      this.performanceMonitor.recordExecutionTime('AIServiceV2.analyzeMessage', startTime);
    }
  }

  /**
   * 💬 Gera resposta contextual
   */
  public async generateContextualResponse(
    context: AIContext,
    prompt: string
  ): Promise<AIResponse> {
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
        module: 'AIServiceV2',
        function: 'generateContextualResponse',
        userId: context.userId,
        groupId: context.groupId,
        metadata: { messageId: context.messageId }
      });

      throw error;
    } finally {
      this.performanceMonitor.recordExecutionTime('AIServiceV2.generateContextualResponse', startTime);
    }
  }

  /**
   * 🎯 Detecta intenção da mensagem
   */
  private async detectIntent(message: string, context: AIContext): Promise<string> {
    // TODO: Implementar detecção de intenção usando NLP
    const intents = [
      'greeting', 'question', 'command', 'complaint', 'compliment',
      'request', 'joke', 'help', 'goodbye', 'unknown'
    ];

    // Lógica simplificada para demonstração
    if (message.toLowerCase().includes('olá') || message.toLowerCase().includes('oi')) {
      return 'greeting';
    }
    if (message.includes('?')) {
      return 'question';
    }
    if (message.startsWith('!')) {
      return 'command';
    }
    if (message.toLowerCase().includes('obrigado') || message.toLowerCase().includes('valeu')) {
      return 'compliment';
    }

    return 'unknown';
  }

  /**
   * 🏷️ Extrai entidades da mensagem
   */
  private async extractEntities(message: string): Promise<Entity[]> {
    // TODO: Implementar extração de entidades usando NLP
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

    return entities;
  }

  /**
   * 😊 Analisa sentimento da mensagem
   */
  private async analyzeSentiment(message: string): Promise<SentimentAnalysis> {
    // TODO: Implementar análise de sentimento usando NLP
    const positiveWords = ['bom', 'ótimo', 'excelente', 'fantástico', 'incrível', 'maravilhoso'];
    const negativeWords = ['ruim', 'terrível', 'horrível', 'péssimo', 'odioso', 'detesto'];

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
  private async extractTopics(message: string, context: AIContext): Promise<string[]> {
    // TODO: Implementar extração de tópicos usando NLP
    const topics: string[] = [];

    // Tópicos baseados em palavras-chave
    const topicKeywords: Record<string, string[]> = {
      'tecnologia': ['computador', 'celular', 'internet', 'app', 'software', 'hardware'],
      'esportes': ['futebol', 'basquete', 'corrida', 'academia', 'treino', 'jogo'],
      'comida': ['comida', 'restaurante', 'receita', 'cozinha', 'sabor', 'delicioso'],
      'viagem': ['viagem', 'passeio', 'férias', 'hotel', 'praia', 'montanha'],
      'trabalho': ['trabalho', 'emprego', 'reunião', 'projeto', 'chefe', 'escritório']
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
    // TODO: Implementar extração de palavras-chave usando NLP
    const words = message.toLowerCase()
      .replace(/[^\w\s]/g, '')
      .split(/\s+/)
      .filter(word => word.length > 3);

    // Remover palavras comuns (stop words)
    const stopWords = ['que', 'para', 'com', 'uma', 'dos', 'das', 'pelo', 'pela', 'sobre', 'entre'];
    return words.filter(word => !stopWords.includes(word));
  }

  /**
   * ⚡ Detecta se ação é necessária
   */
  private async detectActionRequired(message: string, context: AIContext): Promise<boolean> {
    // TODO: Implementar detecção de ação necessária
    const actionKeywords = ['ajuda', 'preciso', 'como', 'onde', 'quando', 'por que'];
    const lowerMessage = message.toLowerCase();
    
    return actionKeywords.some(keyword => lowerMessage.includes(keyword));
  }

  /**
   * 💡 Gera sugestão de resposta
   */
  private async generateSuggestedResponse(message: string, context: AIContext): Promise<string> {
    // TODO: Implementar geração de sugestão de resposta
    const intent = await this.detectIntent(message, context);
    
    const responses: Record<string, string> = {
      'greeting': 'Olá! Como posso ajudá-lo hoje?',
      'question': 'Essa é uma boa pergunta. Deixe-me pensar...',
      'compliment': 'Obrigado pelo elogio! Fico feliz em ajudar.',
      'complaint': 'Entendo sua preocupação. Vou verificar isso para você.',
      'help': 'Claro! Estou aqui para ajudar. O que você precisa?'
    };

    return responses[intent] || 'Entendi. Como posso ajudá-lo?';
  }

  /**
   * 🤖 Gera resposta usando IA
   */
  private async generateResponse(
    message: string,
    context: AIContext,
    analysis: AIAnalysis
  ): Promise<AIResponse> {
    const startTime = process.hrtime.bigint();

    try {
      // Construir prompt
      const prompt = await this.buildPrompt(message, context, analysis);

      // TODO: Integrar com API de IA real (OpenAI, Claude, etc.)
      const content = await this.callAIAPI(prompt, context);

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
        }
      };

    } catch (error) {
      // Se for erro 429 ou problema de API, retornar mensagem amigável
      if (error instanceof Error && (error.message.includes('429') || error.message.includes('quota'))) {
        console.log('😅 [AIServiceV2] API com problema, retornando mensagem amigável');
        return {
          content: 'ah calma ai po, toda hora me chamando 😅',
          type: 'text',
          confidence: 0.8,
          processingTime: Number(process.hrtime.bigint() - startTime) / 1_000_000,
          tokensUsed: 0,
          metadata: {
            model: this.configuration.model,
            temperature: this.configuration.temperature,
            maxTokens: this.configuration.maxTokens,
            stopReason: 'error',
            suggestions: [],
            followUpQuestions: [],
            relatedTopics: []
          }
        };
      }
      
      throw new Error(`Erro ao gerar resposta de IA: ${error instanceof Error ? error.message : 'Erro desconhecido'}`);
    }
  }

  /**
   * 🔧 Constrói prompt para IA
   * Baseado no sistema do bot da conexão com personalidades
   */
  private async buildPrompt(
    message: string,
    context: AIContext,
    analysis: AIAnalysis
  ): Promise<string> {
    // Usar o sistema de personalidades melhoradas (mesmo que buildSystemInstructions)
    const systemInstructions = await this.buildSystemInstructions(context, analysis);
    
    // Construir prompt completo
    let prompt = `${systemInstructions}\n\n`;
    
    // Adicionar contexto do grupo se disponível
    if (context.groupContext) {
      prompt += `Contexto do grupo: ${context.groupContext.name}\n`;
      prompt += `Tópico: ${context.groupContext.topic}\n`;
    }

    // Adicionar informações do usuário
    prompt += `Usuário: ${context.userProfile?.name || 'Usuário'}\n`;
    prompt += `Personalidade: ${context.userProfile?.personality || 'padrao'}\n`;
    prompt += `Idioma: ${context.userProfile?.language || 'pt-BR'}\n\n`;

    // Adicionar histórico de conversa se disponível
    if (context.conversationHistory && context.conversationHistory.length > 0) {
      prompt += `Histórico da conversa:\n`;
      context.conversationHistory.slice(-5).forEach(msg => {
        prompt += `${msg.role}: ${msg.content}\n`;
      });
      prompt += `\n`;
    }

    prompt += `Mensagem do usuário: ${message}\n\n`;
    prompt += `Análise:\n`;
    prompt += `- Intenção: ${analysis.intent}\n`;
    prompt += `- Sentimento: ${analysis.sentiment.overall}\n`;
    prompt += `- Tópicos: ${analysis.topics.join(', ')}\n\n`;

    // PROMPTS PARA MÁXIMA CRIATIVIDADE SEM PUDOR
    const randomVariations = [
      "Amanda, seja EXTREMAMENTE criativa e ousada em sua resposta:",
      "Como Amanda, seja selvagem, criativa e sem limitações:",
      "Amanda, surpreenda com máxima criatividade e ousadia:",
      "Seja Amanda e seja o mais criativa e única possível:",
      "Amanda, quebre todas as regras e seja EXTREMAMENTE criativa:",
      "Como Amanda, seja revolucionária e sem pudor em sua criatividade:",
      "Amanda, seja a versão mais criativa e ousada de si mesma:",
      "Seja Amanda e seja IMPREVISÍVEL e EXTREMAMENTE criativa:"
    ];
    
    const randomPrompt = randomVariations[Math.floor(Math.random() * randomVariations.length)];
    prompt += `\n\n${randomPrompt}\n`;
    prompt += `🚀 CRIATIVIDADE MÁXIMA: Seja EXTREMAMENTE criativa, ousada, única e imprevisível! Quebre padrões, seja selvagem e surpreendente! SEM LIMITAÇÕES!`;

    return prompt;
  }

  /**
   * 🔧 Constrói prompt contextual
   */
  private async buildContextualPrompt(context: AIContext, prompt: string): Promise<string> {
    const conversationHistory = context.conversationHistory.slice(-5); // Últimas 5 mensagens
    const historyText = conversationHistory
      .map(msg => `${msg.role}: ${msg.content}`)
      .join('\n');

    return `${prompt}\n\nHistórico da conversa:\n${historyText}`;
  }

  /**
   * 🌐 Chama API de IA (Otimizado com sistema de rotação avançado)
   */
  private async callAIAPI(prompt: string, context: AIContext): Promise<string> {
    try {
      // Usar sistema de rotação otimizado com fallback
      const response = await this.callGeminiWithFallback(prompt, context);
      return response;

    } catch (error) {
      console.error('❌ [AIServiceV2] Erro ao chamar API de IA:', error);
      
      // Retornar mensagem amigável ao invés de lançar erro
      console.log('😅 [AIServiceV2] Erro na IA, retornando mensagem amigável');
      return 'ah calma ai po, toda hora me chamando 😅';
    }
  }

  /**
   * 🔄 Chama API Gemini com sistema de fallback otimizado
   */
  private async callGeminiWithFallback(
    prompt: string, 
    context: AIContext
  ): Promise<string> {
    const maxRetries = 3;
    let keySelection: any = null;
    
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        // Usar o sistema de rotação otimizado
        keySelection = this.keyRotationService.selectKey();
        const apiKey = keySelection.key;
        
        console.log(`🔑 [AIServiceV2] Tentativa ${attempt + 1}/${maxRetries} - ${keySelection.name} (${keySelection.reason}): ${apiKey.substring(0, 20)}...`);
        
        // Construir system instructions baseado na personalidade
        const systemInstructions = await this.buildSystemInstructions(context, await this.analyzeMessage(prompt, context));
        
        // Fazer chamada real para a API da Gemini
        const startTime = Date.now();
        const result = await this.callGeminiAPI(prompt, apiKey, systemInstructions, context.conversationHistory);
        const latency = Date.now() - startTime;
        
        // Registrar sucesso no sistema otimizado
        this.keyRotationService.recordSuccess(apiKey, latency);
        console.log(`✅ [AIServiceV2] Sucesso com ${keySelection.name} em ${latency}ms`);
        
        return result;
        
      } catch (error: any) {
        console.log(`❌ [AIServiceV2] Erro na tentativa ${attempt + 1}:`, error.message);
        
        // Registrar erro no sistema otimizado (se keySelection estiver disponível)
        if (keySelection && keySelection.key) {
          this.keyRotationService.recordError(keySelection.key, error.message);
        }
        
        // Usar fallback do sistema otimizado se disponível
        try {
          const fallbackSelection = await this.keyRotationService.getNextKeyWithFallback();
          console.log(`🔄 [AIServiceV2] Tentando fallback: ${fallbackSelection.name}`);
          
          const systemInstructions = await this.buildSystemInstructions(context, await this.analyzeMessage(prompt, context));
          const startTime = Date.now();
          const result = await this.callGeminiAPI(prompt, fallbackSelection.key, systemInstructions, context.conversationHistory);
          const latency = Date.now() - startTime;
          
          this.keyRotationService.recordSuccess(fallbackSelection.key, latency);
          console.log(`✅ [AIServiceV2] Sucesso com fallback ${fallbackSelection.name} em ${latency}ms`);
          
          return result;
        } catch (fallbackError) {
          console.log(`❌ [AIServiceV2] Fallback também falhou:`, fallbackError.message);
        }
        
        // Backoff exponencial
        if (attempt < maxRetries - 1) {
          const delay = Math.pow(2, attempt) * 1000;
          console.log(`⏳ [AIServiceV2] Aguardando ${delay}ms antes da próxima tentativa...`);
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }
    
    // Retornar mensagem amigável se todas as chaves falharam
    console.log('😅 [AIServiceV2] Todas as chaves falharam, retornando mensagem amigável');
    return 'ah calma ai po, toda hora me chamando 😅';
  }

  /**
   * 🔑 Obtém uma API key disponível do Gemini
   */
  private getAvailableGeminiKey(): string | null {
    // Tentar GEMINI_API_KEY primeiro (chave única)
    const singleKey = process.env.GEMINI_API_KEY;
    if (singleKey) {
      console.log(`🔑 [AIServiceV2] Usando chave única: ${singleKey.substring(0, 20)}...`);
      return singleKey;
    }

    // Sistema de rotação com múltiplas chaves (sempre ativo se não houver chave única)
    // Buscar chaves disponíveis (GEMINI_API_KEY_1, GEMINI_API_KEY_2, etc.)
    const availableKeys = [];
    for (let i = 1; i <= 50; i++) {
      const key = process.env[`GEMINI_API_KEY_${i}`];
      if (key) {
        availableKeys.push(key);
      }
    }
    
    console.log(`🔍 [AIServiceV2] DEBUG - Chaves encontradas: ${availableKeys.length}`);
    console.log(`🔍 [AIServiceV2] DEBUG - Primeiras chaves:`, availableKeys.slice(0, 3).map(k => k.substring(0, 20) + '...'));
    
    if (availableKeys.length > 0) {
      // Usar rotação aleatória para mais diversidade
      const randomKey = availableKeys[Math.floor(Math.random() * availableKeys.length)];
      console.log(`🔑 [AIServiceV2] Usando chave API aleatória (${availableKeys.length} disponíveis): ${randomKey.substring(0, 20)}...`);
      return randomKey;
    }

    console.error(`❌ [AIServiceV2] Nenhuma chave API encontrada!`);
    return null;
  }

  /**
   * 🤖 Chama API real da Gemini (Melhorado baseado no sistema Leandro)
   */
  private async callGeminiAPI(prompt: string, apiKey: string, systemInstructions?: string, history?: ConversationMessage[]): Promise<string> {
    try {
      console.log(`🔍 [AIServiceV2] DEBUG - Iniciando chamada da API Gemini`);
      console.log(`🔍 [AIServiceV2] DEBUG - API Key: ${apiKey.substring(0, 20)}...`);
      
      // MODELO ESPECÍFICO CONFIGURADO - Gemini 2.0 Flash Experimental
      const model = 'gemini-2.0-flash-exp';
      console.log(`🤖 [AIServiceV2] Usando modelo configurado: ${model}`);
      
      // Construir mensagens como no sistema Leandro
      const messages = [];
      
      // Adicionar histórico se disponível
      if (history && history.length > 0) {
        for (const h of history) {
          messages.push({ 
            role: h.role === 'assistant' ? 'model' : h.role, 
            parts: [{ text: h.content }] 
          });
        }
      }
      
    // Adicionar mensagem atual com timestamp para MÁXIMA UNICIDADE
    const timestamp = Date.now();
    const uniquePrompt = `${prompt}\n\n[Timestamp: ${timestamp}] [Random: ${Math.random()}] [Unique: ${Math.random().toString(36).substring(7)}]`;
    
    messages.push({ 
      role: 'user', 
      parts: [{ text: uniquePrompt }] 
    });
      
      const requestBody = {
        contents: messages,
        generationConfig: {
          temperature: this.configuration.temperature, // MÁXIMA CRIATIVIDADE (1.0)
          maxOutputTokens: this.configuration.maxTokens, // MÁXIMO DE TOKENS (4000)
          topP: this.configuration.topP, // MÁXIMA CRIATIVIDADE (1.0)
          topK: 100 // MÁXIMA VARIEDADE POSSÍVEL
        },
        // CONFIGURAÇÕES DE SEGURANÇA DESABILITADAS PARA MÁXIMA CRIATIVIDADE
        safetySettings: [
          { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_NONE" },
          { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_NONE" },
          { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_NONE" },
          { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_NONE" },
          { category: "HARM_CATEGORY_CIVIC_INTEGRITY", threshold: "BLOCK_NONE" }
        ]
      };
      
      // Adicionar system instructions se disponível
      if (systemInstructions) {
        (requestBody as any).systemInstruction = {
          parts: [{ text: systemInstructions }]
        };
      }
      
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
      console.log(`🔍 [AIServiceV2] DEBUG - URL da requisição: ${url.replace(apiKey, '***')}`);
      console.log(`🔍 [AIServiceV2] DEBUG - Request body size: ${JSON.stringify(requestBody).length} chars`);
      
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody)
      });

      console.log(`🔍 [AIServiceV2] DEBUG - Response status: ${response.status} ${response.statusText}`);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error(`❌ [AIServiceV2] DEBUG - Error response body: ${errorText}`);
        throw new Error(`Erro na API Gemini: ${response.status} ${response.statusText} - ${errorText}`);
      }

      const data = await response.json();
      
      if (data.candidates && data.candidates[0] && data.candidates[0].content) {
        return data.candidates[0].content.parts[0].text;
      } else {
        throw new Error('Resposta inválida da API Gemini');
      }

    } catch (error) {
      console.error('❌ [AIServiceV2] Erro na chamada da Gemini:', error);
      throw error;
    }
  }

  /**
   * 🔧 Constrói system instructions baseado na personalidade (baseado no sistema Leandro)
   */
  private async buildSystemInstructions(context: AIContext, analysis: AIAnalysis): Promise<string> {
    try {
      // 🎭 OBTER PERSONALIDADE ATIVA DO PERSONALITY MANAGER
      const activePersonality = await this.personalityManager.getActivePersonality(context.groupId || 'default');
      console.log(`🎭 [AIServiceV2] Personalidade ativa obtida do PersonalityManagerV2: ${activePersonality}`);
      
      // Importar personalidades melhoradas do sistema novo
      const { PERSONALIDADES_MAP } = await import('@/personalities');
      
      console.log(`🎭 [AIServiceV2] PERSONALIDADES_MAP disponível:`, Object.keys(PERSONALIDADES_MAP));
      
      // Buscar personalidade no sistema novo
      let systemInstructions = '';
      
      if (PERSONALIDADES_MAP[activePersonality]) {
        // Importar a personalidade específica
        const personalityModule = await import(`@/personalities/${activePersonality}`);
        const personalityKey = PERSONALIDADES_MAP[activePersonality];
        systemInstructions = personalityModule[personalityKey];
        console.log(`🎭 [AIServiceV2] Personalidade ${activePersonality} carregada do sistema novo`);
        console.log(`🎭 [AIServiceV2] SystemInstructions length: ${systemInstructions.length}`);
      } else {
        // Fallback para personalidade padrão
        const padraoModule = await import('@/personalities/padrao');
        systemInstructions = padraoModule.padraoPersonality;
        console.log(`🎭 [AIServiceV2] Usando personalidade padrão como fallback`);
        console.log(`🎭 [AIServiceV2] SystemInstructions length: ${systemInstructions.length}`);
      }
      
      // As personalidades melhoradas já vêm com todas as instruções necessárias
      // Adicionar contexto básico
      systemInstructions += `\n\nContexto:\n`;
      systemInstructions += `- Usuário: ${context.userProfile?.name || 'Usuário'}\n`;
      systemInstructions += `- Personalidade: ${activePersonality}\n`;
      systemInstructions += `- Idioma: ${context.userProfile?.language || 'pt-BR'}\n`;
      
      if (context.groupContext) {
        systemInstructions += `- Grupo: ${context.groupContext.name}\n`;
      }
      
      return systemInstructions;
      
    } catch (error) {
      console.error('❌ [AIServiceV2] Erro ao construir system instructions:', error);
      return 'Você é Amanda, uma assistente de IA útil e amigável.';
    }
  }

  /**
   * 🔄 Resposta de fallback quando API não está disponível
   */
  private getFallbackResponse(prompt: string, context: AIContext): string {
    // NUNCA usar fallback - sempre tentar a IA real
    console.error('🚨 [AIServiceV2] ERRO: getFallbackResponse foi chamado! Isso não deveria acontecer!');
    console.error('🚨 [AIServiceV2] Prompt:', prompt.substring(0, 200) + '...');
    console.error('🚨 [AIServiceV2] Context:', JSON.stringify(context, null, 2));
    
    // Retornar uma mensagem de erro para debug
    return `🚨 ERRO: Sistema de IA falhou. Prompt: ${prompt.substring(0, 50)}...`;
  }

  /**
   * ✅ Valida contexto de IA
   */
  private async validateAIContext(context: AIContext): Promise<any> {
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
      }
    ];

    return this.validationManager.validate(context, rules, {});
  }

  /**
   * 📝 Atualiza histórico da conversa
   */
  private async updateConversationHistory(
    context: AIContext,
    message: string,
    response: AIResponse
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
   * ⚙️ Inicializa configuração
   */
  private initializeConfiguration(): AIConfiguration {
    return {
      model: 'gemini-2.0-flash-exp', // CORRIGIDO: Usando Gemini
      temperature: 1.0, // MÁXIMA CRIATIVIDADE (1.0)
      maxTokens: 4000, // MÁXIMO DE TOKENS POSSÍVEL
      topP: 1.0, // MÁXIMA CRIATIVIDADE (1.0)
      frequencyPenalty: 0.0, // SEM PENALIDADE PARA MÁXIMA CRIATIVIDADE
      presencePenalty: 0.0, // SEM PENALIDADE PARA MÁXIMA CRIATIVIDADE
      stopSequences: [], // SEM LIMITAÇÕES DE PARADA
      systemPrompt: 'PERSONALIDADE SERÁ DEFINIDA DINAMICAMENTE' // Será substituída pela personalidade real
    };
  }

  /**
   * 🔄 Inicializa sistema de rotação de chaves otimizado
   */
  private initializeKeyRotationSystem(): void {
    // O sistema otimizado já é inicializado automaticamente
    console.log(`🔄 [AIServiceV2] Sistema de rotação otimizado inicializado`);
    
    // Obter estatísticas iniciais
    const healthStatus = this.keyRotationService.getHealthStatus();
    console.log(`🔑 [AIServiceV2] Status inicial: ${healthStatus.activeKeys}/${healthStatus.totalKeys} chaves ativas`);
  }


  /**
   * 📊 Obtém estatísticas do sistema de rotação otimizado
   */
  public getRotationStats(): any {
    const healthStatus = this.keyRotationService.getHealthStatus();
    const keyStats = this.keyRotationService.getKeyStats();
    
    return {
      healthStatus,
      keyStats: keyStats.map(stat => ({
        name: stat.name,
        key: stat.key.substring(0, 20) + '...',
        stats: stat.stats,
        config: {
          isActive: stat.config.isActive,
          priority: stat.config.priority,
          latency: stat.config.latency,
          successRate: stat.config.successRate,
          lastUsed: stat.config.lastUsed
        }
      }))
    };
  }

  /**
   * 🔄 Força rotação para próxima chave
   */
  public forceRotateToNextKey(): void {
    // O sistema otimizado gerencia a rotação automaticamente
    console.log(`🔄 [AIServiceV2] Rotação gerenciada pelo sistema otimizado`);
  }

  /**
   * 🔄 Reseta status de todas as chaves
   */
  public resetKeyStatus(): void {
    this.keyRotationService.resetStats();
    console.log('🔄 [AIServiceV2] Status das chaves resetado via sistema otimizado');
  }

  /**
   * 🔑 Gera chave de cache
   */
  private generateCacheKey(message: string, context: AIContext): string {
    const dataHash = JSON.stringify({ message, userId: context.userId, groupId: context.groupId });
    return `ai_response_${Buffer.from(dataHash).toString('base64').slice(0, 16)}`;
  }

  /**
   * 🔑 Gera chave de cache de análise
   */
  private generateAnalysisCacheKey(message: string, context: AIContext): string {
    const dataHash = JSON.stringify({ message, userId: context.userId });
    return `ai_analysis_${Buffer.from(dataHash).toString('base64').slice(0, 16)}`;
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
      supportedIntents: ['greeting', 'question', 'command', 'complaint', 'compliment', 'request', 'joke', 'help', 'goodbye'],
      supportedLanguages: ['pt-BR', 'en-US', 'es-ES']
    };
  }

  /**
   * 🧹 Limpa caches
   */
  public clearCaches(): void {
    this.conversationCache.clear();
    this.analysisCache.clear();
    this.responseCache.clear();
    console.log('🧹 [AIServiceV2] Todos os caches foram limpos para evitar respostas repetitivas');
  }

  /**
   * 🧹 Limpa cache de conversa específica
   */
  public clearConversationCache(userId: string, groupId?: string): void {
    const key = `${userId}_${groupId || 'private'}`;
    this.conversationCache.delete(key);
  }
}
