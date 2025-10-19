import { injectable } from 'inversify';
import { TYPES } from '@/config/container-v2';

/**
 * 😊 SENTIMENT ANALYSIS SERVICE V2
 * 
 * Sistema avançado de análise de sentimento com múltiplos algoritmos,
 * aprendizado contínuo e detecção de emoções.
 * 
 * @author Wellington
 * @version 2.0.0
 * @since 2024-01-15
 */

export interface SentimentResult {
  positive: number;
  negative: number;
  neutral: number;
  overall: 'positive' | 'negative' | 'neutral';
  confidence: number;
  emotions: EmotionAnalysis;
  intensity: number;
  language: string;
  processedAt: Date;
}

export interface EmotionAnalysis {
  joy: number;
  anger: number;
  fear: number;
  sadness: number;
  surprise: number;
  disgust: number;
  dominant: string;
}

export interface SentimentConfig {
  algorithm: 'lexicon' | 'ml' | 'hybrid';
  language: string;
  enableEmotions: boolean;
  enableIntensity: boolean;
  confidenceThreshold: number;
}

export interface SentimentStats {
  totalAnalyses: number;
  averageConfidence: number;
  positiveRate: number;
  negativeRate: number;
  neutralRate: number;
  topEmotions: Array<{ emotion: string; count: number }>;
}

@injectable()
export class SentimentAnalysisServiceV2 {
  private readonly config: SentimentConfig = {
    algorithm: 'hybrid',
    language: 'pt-BR',
    enableEmotions: true,
    enableIntensity: true,
    confidenceThreshold: 0.7
  };

  private readonly stats = {
    totalAnalyses: 0,
    totalConfidence: 0,
    positiveCount: 0,
    negativeCount: 0,
    neutralCount: 0,
    emotionCounts: new Map<string, number>()
  };

  // Dicionários de sentimento
  private readonly positiveWords = new Set([
    'bom', 'ótimo', 'excelente', 'fantástico', 'incrível', 'maravilhoso',
    'perfeito', 'lindo', 'linda', 'amor', 'gost', 'feliz', 'alegre',
    'divertido', 'legal', 'bacana', 'show', 'top', 'massa', 'incrível',
    'espetacular', 'magnífico', 'sublime', 'formidável', 'extraordinário',
    'excepcional', 'notável', 'brilhante', 'genial', 'fantástico',
    'adoro', 'amei', 'perfeito', 'lindo', 'maravilhoso', 'incrível',
    'sensacional', 'espetacular', 'magnífico', 'sublime', 'formidável'
  ]);

  private readonly negativeWords = new Set([
    'ruim', 'terrível', 'horrível', 'péssimo', 'odioso', 'detesto',
    'chato', 'boring', 'triste', 'deprimido', 'raiva', 'ódio',
    'nojento', 'nojo', 'repugnante', 'asqueroso', 'desprezível',
    'abominável', 'execrável', 'detestável', 'odioso', 'repulsivo',
    'nojento', 'asqueroso', 'repugnante', 'desprezível', 'abominável',
    'execrável', 'detestável', 'odioso', 'repulsivo', 'horrível',
    'terrível', 'péssimo', 'ruim', 'chato', 'boring', 'triste'
  ]);

  private readonly neutralWords = new Set([
    'ok', 'tudo', 'bem', 'normal', 'regular', 'assim', 'então',
    'tipo', 'tipo assim', 'né', 'sabe', 'entende', 'compreende',
    'percebe', 'vê', 'olha', 'escuta', 'ouve', 'fala', 'diz',
    'comenta', 'menciona', 'cita', 'referencia', 'alude'
  ]);

  // Dicionários de emoções
  private readonly emotionWords = {
    joy: new Set([
      'alegre', 'feliz', 'contente', 'radiante', 'eufórico', 'animado',
      'empolgado', 'entusiasmado', 'jubiloso', 'exultante', 'alegre',
      'feliz', 'contente', 'radiante', 'eufórico', 'animado', 'empolgado',
      'entusiasmado', 'jubiloso', 'exultante', 'alegre', 'feliz'
    ]),
    anger: new Set([
      'raiva', 'fúria', 'ira', 'ódio', 'irritado', 'furioso', 'irado',
      'enraivecido', 'exasperado', 'indignado', 'revoltado', 'irritado',
      'furioso', 'irado', 'enraivecido', 'exasperado', 'indignado', 'revoltado'
    ]),
    fear: new Set([
      'medo', 'pavor', 'terror', 'ansiedade', 'angústia', 'preocupação',
      'inquietação', 'nervosismo', 'tensão', 'stress', 'estresse',
      'medo', 'pavor', 'terror', 'ansiedade', 'angústia', 'preocupação'
    ]),
    sadness: new Set([
      'triste', 'deprimido', 'melancólico', 'abatido', 'desanimado',
      'desolado', 'aflito', 'angustiado', 'pesaroso', 'lamentoso',
      'triste', 'deprimido', 'melancólico', 'abatido', 'desanimado'
    ]),
    surprise: new Set([
      'surpreso', 'espantado', 'admirado', 'impressionado', 'chocado',
      'atônito', 'pasmo', 'estupefato', 'boquiaberto', 'deslumbrado',
      'surpreso', 'espantado', 'admirado', 'impressionado', 'chocado'
    ]),
    disgust: new Set([
      'nojo', 'repugnância', 'aversão', 'repulsa', 'desgosto', 'asco',
      'repugnância', 'aversão', 'repulsa', 'desgosto', 'asco', 'nojo'
    ])
  };

  // Intensificadores
  private readonly intensifiers = new Set([
    'muito', 'super', 'mega', 'ultra', 'hiper', 'extremamente',
    'completamente', 'totalmente', 'absolutamente', 'definitivamente',
    'certamente', 'realmente', 'verdadeiramente', 'genuinamente'
  ]);

  // Negadores
  private readonly negators = new Set([
    'não', 'nunca', 'jamais', 'nem', 'tampouco', 'também não',
    'de forma alguma', 'de jeito nenhum', 'nada', 'nenhum', 'nenhuma'
  ]);

  constructor() {
    console.log('[SentimentAnalysisServiceV2] Serviço de análise de sentimento inicializado');
  }

  /**
   * 😊 Analisa sentimento de um texto
   */
  public async analyzeSentiment(text: string, options?: Partial<SentimentConfig>): Promise<SentimentResult> {
    const startTime = process.hrtime.bigint();
    
    try {
      const config = { ...this.config, ...options };
      const processedText = this.preprocessText(text);
      
      let result: SentimentResult;
      
      switch (config.algorithm) {
        case 'lexicon':
          result = await this.analyzeWithLexicon(processedText);
          break;
        case 'ml':
          result = await this.analyzeWithML(processedText);
          break;
        case 'hybrid':
          result = await this.analyzeWithHybrid(processedText);
          break;
        default:
          result = await this.analyzeWithHybrid(processedText);
      }
      
      // Atualizar estatísticas
      this.updateStats(result);
      
      return result;
      
    } catch (error) {
      console.error('[SentimentAnalysisServiceV2] Erro na análise de sentimento:', error);
      return this.getDefaultResult();
    } finally {
      const processingTime = Number(process.hrtime.bigint() - startTime) / 1_000_000;
      console.log(`[SentimentAnalysisServiceV2] Análise concluída em ${processingTime.toFixed(2)}ms`);
    }
  }

  /**
   * 😊 Analisa sentimento com dicionário
   */
  private async analyzeWithLexicon(text: string): Promise<SentimentResult> {
    const words = text.toLowerCase().split(/\s+/);
    let positive = 0;
    let negative = 0;
    let neutral = 0;
    
    for (let i = 0; i < words.length; i++) {
      const word = words[i];
      const prevWord = i > 0 ? words[i - 1] : '';
      const nextWord = i < words.length - 1 ? words[i + 1] : '';
      
      let score = 0;
      let isNegated = false;
      
      // Verificar se palavra está negada
      if (this.negators.has(prevWord)) {
        isNegated = true;
      }
      
      // Verificar intensificadores
      let intensity = 1;
      if (this.intensifiers.has(prevWord)) {
        intensity = 2;
      }
      
      // Analisar palavra
      if (this.positiveWords.has(word)) {
        score = isNegated ? -1 : 1;
      } else if (this.negativeWords.has(word)) {
        score = isNegated ? 1 : -1;
      } else if (this.neutralWords.has(word)) {
        score = 0;
      }
      
      // Aplicar intensidade
      score *= intensity;
      
      if (score > 0) {
        positive += score;
      } else if (score < 0) {
        negative += Math.abs(score);
      } else {
        neutral += 1;
      }
    }
    
    const total = positive + negative + neutral;
    const positiveScore = total > 0 ? positive / total : 0.33;
    const negativeScore = total > 0 ? negative / total : 0.33;
    const neutralScore = total > 0 ? neutral / total : 0.34;
    
    return {
      positive: positiveScore,
      negative: negativeScore,
      neutral: neutralScore,
      overall: this.determineOverall(positiveScore, negativeScore, neutralScore),
      confidence: Math.max(positiveScore, negativeScore, neutralScore),
      emotions: this.analyzeEmotions(text),
      intensity: this.calculateIntensity(text),
      language: this.detectLanguage(text),
      processedAt: new Date()
    };
  }

  /**
   * 😊 Analisa sentimento com ML (simulado)
   */
  private async analyzeWithML(text: string): Promise<SentimentResult> {
    // Simulação de análise com ML
    // Em produção, aqui seria integrado com um modelo de ML real
    
    const features = this.extractFeatures(text);
    const weights = this.getMLWeights();
    
    let positive = 0;
    let negative = 0;
    let neutral = 0;
    
    for (const feature of features) {
      positive += feature.value * weights.positive[feature.type] || 0;
      negative += feature.value * weights.negative[feature.type] || 0;
      neutral += feature.value * weights.neutral[feature.type] || 0;
    }
    
    // Normalizar
    const total = positive + negative + neutral;
    if (total > 0) {
      positive /= total;
      negative /= total;
      neutral /= total;
    } else {
      positive = negative = neutral = 0.33;
    }
    
    return {
      positive,
      negative,
      neutral,
      overall: this.determineOverall(positive, negative, neutral),
      confidence: Math.max(positive, negative, neutral),
      emotions: this.analyzeEmotions(text),
      intensity: this.calculateIntensity(text),
      language: this.detectLanguage(text),
      processedAt: new Date()
    };
  }

  /**
   * 😊 Analisa sentimento com abordagem híbrida
   */
  private async analyzeWithHybrid(text: string): Promise<SentimentResult> {
    const lexiconResult = await this.analyzeWithLexicon(text);
    const mlResult = await this.analyzeWithML(text);
    
    // Combinar resultados com pesos
    const lexiconWeight = 0.6;
    const mlWeight = 0.4;
    
    return {
      positive: lexiconResult.positive * lexiconWeight + mlResult.positive * mlWeight,
      negative: lexiconResult.negative * lexiconWeight + mlResult.negative * mlWeight,
      neutral: lexiconResult.neutral * lexiconWeight + mlResult.neutral * mlWeight,
      overall: this.determineOverall(
        lexiconResult.positive * lexiconWeight + mlResult.positive * mlWeight,
        lexiconResult.negative * lexiconWeight + mlResult.negative * mlWeight,
        lexiconResult.neutral * lexiconWeight + mlResult.neutral * mlWeight
      ),
      confidence: Math.max(lexiconResult.confidence, mlResult.confidence),
      emotions: this.analyzeEmotions(text),
      intensity: this.calculateIntensity(text),
      language: this.detectLanguage(text),
      processedAt: new Date()
    };
  }

  /**
   * 😊 Analisa emoções no texto
   */
  private analyzeEmotions(text: string): EmotionAnalysis {
    const words = text.toLowerCase().split(/\s+/);
    const emotions = {
      joy: 0,
      anger: 0,
      fear: 0,
      sadness: 0,
      surprise: 0,
      disgust: 0
    };
    
    for (const word of words) {
      for (const [emotion, wordSet] of Object.entries(this.emotionWords)) {
        if (wordSet.has(word)) {
          (emotions as any)[emotion]++;
        }
      }
    }
    
    const total = Object.values(emotions).reduce((sum, count) => sum + count, 0);
    
    if (total > 0) {
      for (const emotion in emotions) {
        (emotions as any)[emotion] /= total;
      }
    }
    
    const dominant = Object.entries(emotions)
      .sort(([, a], [, b]) => b - a)[0][0];
    
    return {
      ...emotions,
      dominant
    };
  }

  /**
   * 😊 Calcula intensidade do sentimento
   */
  private calculateIntensity(text: string): number {
    const words = text.toLowerCase().split(/\s+/);
    let intensity = 0;
    
    for (const word of words) {
      if (this.intensifiers.has(word)) {
        intensity += 0.2;
      }
    }
    
    // Verificar pontuação
    const exclamationCount = (text.match(/!/g) || []).length;
    const questionCount = (text.match(/\?/g) || []).length;
    
    intensity += exclamationCount * 0.1;
    intensity += questionCount * 0.05;
    
    return Math.min(1, intensity);
  }

  /**
   * 😊 Detecta idioma do texto
   */
  private detectLanguage(text: string): string {
    // Análise simples de idioma baseada em palavras comuns
    const portugueseWords = ['que', 'para', 'com', 'uma', 'dos', 'das', 'pelo', 'pela'];
    const englishWords = ['the', 'and', 'for', 'with', 'from', 'this', 'that', 'they'];
    const spanishWords = ['que', 'para', 'con', 'una', 'los', 'las', 'por', 'por'];
    
    const words = text.toLowerCase().split(/\s+/);
    let ptScore = 0;
    let enScore = 0;
    let esScore = 0;
    
    for (const word of words) {
      if (portugueseWords.includes(word)) ptScore++;
      if (englishWords.includes(word)) enScore++;
      if (spanishWords.includes(word)) esScore++;
    }
    
    if (ptScore > enScore && ptScore > esScore) return 'pt-BR';
    if (enScore > ptScore && enScore > esScore) return 'en-US';
    if (esScore > ptScore && esScore > enScore) return 'es-ES';
    
    return 'pt-BR'; // Default
  }

  /**
   * 😊 Pré-processa texto
   */
  private preprocessText(text: string): string {
    return text
      .toLowerCase()
      .replace(/[^\w\s]/g, ' ') // Remove pontuação
      .replace(/\s+/g, ' ') // Normaliza espaços
      .trim();
  }

  /**
   * 😊 Determina sentimento geral
   */
  private determineOverall(positive: number, negative: number, neutral: number): 'positive' | 'negative' | 'neutral' {
    if (positive > negative && positive > neutral) return 'positive';
    if (negative > positive && negative > neutral) return 'negative';
    return 'neutral';
  }

  /**
   * 😊 Extrai features para ML
   */
  private extractFeatures(text: string): Array<{ type: string; value: number }> {
    const features = [];
    const words = text.toLowerCase().split(/\s+/);
    
    // Features de palavras
    features.push({
      type: 'word_count',
      value: words.length
    });
    
    // Features de sentimento
    let positiveCount = 0;
    let negativeCount = 0;
    
    for (const word of words) {
      if (this.positiveWords.has(word)) positiveCount++;
      if (this.negativeWords.has(word)) negativeCount++;
    }
    
    features.push({
      type: 'positive_words',
      value: positiveCount
    });
    
    features.push({
      type: 'negative_words',
      value: negativeCount
    });
    
    // Features de emoção
    for (const [emotion, wordSet] of Object.entries(this.emotionWords)) {
      let count = 0;
      for (const word of words) {
        if (wordSet.has(word)) count++;
      }
      features.push({
        type: `emotion_${emotion}`,
        value: count
      });
    }
    
    return features;
  }

  /**
   * 😊 Obtém pesos do modelo ML
   */
  private getMLWeights(): any {
    // Pesos simulados para o modelo ML
    return {
      positive: {
        word_count: 0.1,
        positive_words: 0.8,
        negative_words: -0.6,
        emotion_joy: 0.7,
        emotion_anger: -0.5,
        emotion_fear: -0.3,
        emotion_sadness: -0.4,
        emotion_surprise: 0.2,
        emotion_disgust: -0.3
      },
      negative: {
        word_count: 0.05,
        positive_words: -0.6,
        negative_words: 0.8,
        emotion_joy: -0.5,
        emotion_anger: 0.7,
        emotion_fear: 0.4,
        emotion_sadness: 0.6,
        emotion_surprise: -0.1,
        emotion_disgust: 0.5
      },
      neutral: {
        word_count: 0.2,
        positive_words: 0.1,
        negative_words: 0.1,
        emotion_joy: 0.1,
        emotion_anger: 0.1,
        emotion_fear: 0.1,
        emotion_sadness: 0.1,
        emotion_surprise: 0.1,
        emotion_disgust: 0.1
      }
    };
  }

  /**
   * 😊 Atualiza estatísticas
   */
  private updateStats(result: SentimentResult): void {
    this.stats.totalAnalyses++;
    this.stats.totalConfidence += result.confidence;
    
    if (result.overall === 'positive') {
      this.stats.positiveCount++;
    } else if (result.overall === 'negative') {
      this.stats.negativeCount++;
    } else {
      this.stats.neutralCount++;
    }
    
    // Atualizar contadores de emoção
    for (const [emotion, value] of Object.entries(result.emotions)) {
      if (emotion !== 'dominant') {
        const current = this.stats.emotionCounts.get(emotion) || 0;
        this.stats.emotionCounts.set(emotion, current + value);
      }
    }
  }

  /**
   * 😊 Obtém resultado padrão
   */
  private getDefaultResult(): SentimentResult {
    return {
      positive: 0.33,
      negative: 0.33,
      neutral: 0.34,
      overall: 'neutral',
      confidence: 0.5,
      emotions: {
        joy: 0.2,
        anger: 0.2,
        fear: 0.2,
        sadness: 0.2,
        surprise: 0.1,
        disgust: 0.1,
        dominant: 'joy'
      },
      intensity: 0.5,
      language: 'pt-BR',
      processedAt: new Date()
    };
  }

  /**
   * 😊 Obtém estatísticas do serviço
   */
  public getStats(): SentimentStats {
    const total = this.stats.totalAnalyses;
    const averageConfidence = total > 0 ? this.stats.totalConfidence / total : 0;
    const positiveRate = total > 0 ? this.stats.positiveCount / total : 0;
    const negativeRate = total > 0 ? this.stats.negativeCount / total : 0;
    const neutralRate = total > 0 ? (total - this.stats.positiveCount - this.stats.negativeCount) / total : 0;
    
    const topEmotions = Array.from(this.stats.emotionCounts.entries())
      .map(([emotion, count]) => ({ emotion, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
    
    return {
      totalAnalyses: total,
      averageConfidence,
      positiveRate,
      negativeRate,
      neutralRate,
      topEmotions
    };
  }

  /**
   * 😊 Limpa estatísticas
   */
  public clearStats(): void {
    this.stats.totalAnalyses = 0;
    this.stats.totalConfidence = 0;
    this.stats.positiveCount = 0;
    this.stats.negativeCount = 0;
    this.stats.neutralCount = 0;
    this.stats.emotionCounts.clear();
  }
}
