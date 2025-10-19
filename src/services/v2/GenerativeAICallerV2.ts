import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { KeyRotationManagerV2 } from './KeyRotationManagerV2';
import { GoogleGenerativeAI, HarmCategory, HarmBlockThreshold } from '@google/generative-ai';
import axios, { AxiosResponse } from 'axios';

/**
 * 🤖 GENERATIVE AI CALLER V2
 * 
 * Sistema avançado de chamadas para API Gemini com:
 * - Rotação automática de chaves
 * - Fallback inteligente
 * - Backoff exponencial
 * - Monitoramento de métricas
 * - Suporte a multi-instância
 * 
 * @author Wellington
 * @version 2.0.0
 * @since 2024-01-15
 */

export interface CallConfig {
  model: string;
  temperature: number;
  maxTokens: number;
  timeoutMs: number;
  maxRounds: number;
  retryOnNetworkError: boolean;
  retryOnServerError: boolean;
}

export interface CallResult {
  success: boolean;
  data?: any;
  error?: any;
  keyUsed?: string;
  responseTime: number;
  attempts: number;
  rounds: number;
}

export interface RetryAfterInfo {
  retryAfter: number;
  retryAfterMs: number;
  source: 'header' | 'body' | 'default';
}

@injectable()
export class GenerativeAICallerV2 {
  private readonly config: CallConfig;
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
    @inject(TYPES.KeyRotationManagerV2) private keyManager: KeyRotationManagerV2
  ) {
    this.config = this.initializeConfig();
  }

  /**
   * ⚙️ Inicializa configuração
   */
  private initializeConfig(): CallConfig {
    return {
      model: process.env.GEMINI_MODEL || 'gemini-2.0-flash-exp',
      temperature: parseFloat(process.env.GEMINI_TEMPERATURE || '0.7'),
      maxTokens: parseInt(process.env.GEMINI_MAX_TOKENS || '1000'),
      timeoutMs: parseInt(process.env.GEMINI_TIMEOUT_MS || '20000'),
      maxRounds: parseInt(process.env.GEMINI_MAX_ROUNDS || '3'),
      retryOnNetworkError: process.env.GEMINI_RETRY_NETWORK === 'true',
      retryOnServerError: process.env.GEMINI_RETRY_SERVER === 'true'
    };
  }

  /**
   * 🤖 Chama API Gemini com rotação de chaves
   */
  public async callGenerativeAPI(
    prompt: string,
    systemInstructions?: string,
    history?: any[]
  ): Promise<CallResult> {
    const startTime = Date.now();
    let attempts = 0;
    let rounds = 0;
    let lastError: any = null;

    console.log(`🤖 [GenerativeAICallerV2] Iniciando chamada para modelo ${this.config.model}`);

    while (rounds < this.config.maxRounds) {
      rounds++;
      console.log(`🔄 [GenerativeAICallerV2] Rodada ${rounds}/${this.config.maxRounds}`);

      // Tentar todas as chaves disponíveis nesta rodada
      const triedKeys = new Set<string>();

      for (let i = 0; i < this.keyManager['keys'].length; i++) {
        const key = await this.keyManager.getNextAvailableKey();
        
        if (!key) {
          console.log(`⚠️ [GenerativeAICallerV2] Nenhuma chave disponível, aguardando...`);
          const waitTime = this.calculateWaitTime();
          await this.sleep(waitTime);
          continue;
        }

        if (triedKeys.has(key)) {
          console.log(`⚠️ [GenerativeAICallerV2] Chave já tentada nesta rodada, pulando...`);
          continue;
        }

        triedKeys.add(key);
        attempts++;

        try {
          console.log(`🔑 [GenerativeAICallerV2] Tentativa ${attempts} com chave ${key.slice(-6)}`);
          
          const result = await this.makeAPICall(key, prompt, systemInstructions, history);
          
          // Sucesso!
          const responseTime = Date.now() - startTime;
          await this.keyManager.markKeySuccess(key, responseTime);
          await this.keyManager.rotateToNext();
          
          console.log(`✅ [GenerativeAICallerV2] Sucesso em ${responseTime}ms`);
          
          return {
            success: true,
            data: result,
            keyUsed: key,
            responseTime,
            attempts,
            rounds
          };

        } catch (error: any) {
          lastError = error;
          console.error(`❌ [GenerativeAICallerV2] Erro na tentativa ${attempts}:`, error.message);
          
          await this.handleError(key, error);
          
          // Pequeno delay antes da próxima tentativa
          await this.sleep(this.getMinSwitchDelay());
        }
      }

      // Se chegou aqui, uma rodada foi concluída sem sucesso
      if (rounds < this.config.maxRounds) {
        const backoffDelay = this.keyManager.calculateBackoffDelay(rounds);
        console.log(`⏳ [GenerativeAICallerV2] Backoff de ${backoffDelay}ms antes da próxima rodada`);
        await this.sleep(backoffDelay);
      }
    }

    // Todas as rodadas falharam
    const responseTime = Date.now() - startTime;
    console.error(`💥 [GenerativeAICallerV2] Todas as tentativas falharam após ${rounds} rodadas`);
    
    return {
      success: false,
      error: lastError,
      responseTime,
      attempts,
      rounds
    };
  }

  /**
   * 🔧 Faz chamada para API Gemini
   */
  private async makeAPICall(
    key: string,
    prompt: string,
    systemInstructions?: string,
    history?: any[]
  ): Promise<any> {
    const genAI = new GoogleGenerativeAI(key);
    const model = genAI.getGenerativeModel({
      model: this.config.model,
      safetySettings: this.safetySettings,
      generationConfig: {
        temperature: this.config.temperature,
        maxOutputTokens: this.config.maxTokens,
      }
    });

    // Construir prompt com instruções do sistema
    let fullPrompt = prompt;
    if (systemInstructions) {
      fullPrompt = `${systemInstructions}\n\n${prompt}`;
    }

    // Adicionar histórico se fornecido
    if (history && history.length > 0) {
      const historyText = history
        .map(msg => `${msg.role}: ${msg.content}`)
        .join('\n');
      fullPrompt = `${fullPrompt}\n\nHistórico da conversa:\n${historyText}`;
    }

    const result = await model.generateContent(fullPrompt);
    const response = await result.response;
    
    return response.text();
  }

  /**
   * 🚨 Trata erros e bloqueia chaves conforme necessário
   */
  private async handleError(key: string, error: any): Promise<void> {
    await this.keyManager.markKeyFailure(key, error);

    if (error.status === 429) {
      // Erro de quota - bloquear chave
      const retryAfter = this.extractRetryAfter(error);
      await this.keyManager.markKeyBlocked(key, undefined, retryAfter.retryAfterMs);
      
      console.log(`🚫 [GenerativeAICallerV2] Chave bloqueada por quota (${retryAfter.source})`);
      
    } else if (error.status >= 500 && this.config.retryOnServerError) {
      // Erro do servidor - bloqueio curto
      await this.keyManager.markKeyBlocked(key, 60000); // 1 minuto
      console.log(`🚫 [GenerativeAICallerV2] Chave bloqueada por erro do servidor (1min)`);
      
    } else if (error.code === 'ECONNABORTED' || error.code === 'ENOTFOUND') {
      // Erro de rede - bloqueio curto
      await this.keyManager.markKeyBlocked(key, 30000); // 30 segundos
      console.log(`🚫 [GenerativeAICallerV2] Chave bloqueada por erro de rede (30s)`);
      
    } else if (error.status === 401 || error.status === 403) {
      // Chave inválida - bloqueio longo
      await this.keyManager.markKeyBlocked(key, 3600000); // 1 hora
      console.log(`🚫 [GenerativeAICallerV2] Chave bloqueada por ser inválida (1h)`);
    }
  }

  /**
   * ⏱️ Extrai Retry-After do erro
   */
  private extractRetryAfter(error: any): RetryAfterInfo {
    // Tentar extrair do header
    if (error.response?.headers?.['retry-after']) {
      const retryAfter = parseInt(error.response.headers['retry-after']);
      if (!isNaN(retryAfter)) {
        return {
          retryAfter,
          retryAfterMs: retryAfter * 1000,
          source: 'header'
        };
      }
    }

    // Tentar extrair do body (JSON)
    if (error.response?.data?.retryAfter) {
      const retryAfter = parseInt(error.response.data.retryAfter);
      if (!isNaN(retryAfter)) {
        return {
          retryAfter,
          retryAfterMs: retryAfter * 1000,
          source: 'body'
        };
      }
    }

    // Usar valor padrão
    return {
      retryAfter: 3600, // 1 hora
      retryAfterMs: 3600000,
      source: 'default'
    };
  }

  /**
   * ⏱️ Calcula tempo de espera quando não há chaves disponíveis
   */
  private calculateWaitTime(): number {
    // Verificar se há chaves que serão desbloqueadas em breve
    const now = Date.now();
    let minWaitTime = 30000; // 30 segundos mínimo
    
    // TODO: Implementar lógica para calcular tempo até próxima chave disponível
    // Por enquanto, usar delay fixo
    return minWaitTime;
  }

  /**
   * ⏱️ Obtém delay mínimo entre tentativas
   */
  private getMinSwitchDelay(): number {
    return 500 + Math.floor(Math.random() * 200); // 500-700ms
  }

  /**
   * 😴 Sleep helper
   */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * 📊 Obtém estatísticas do sistema
   */
  public async getStats(): Promise<any> {
    const keyStatus = await this.keyManager.getKeysStatus();
    const metrics = this.keyManager.getMetrics();
    
    return {
      config: this.config,
      keyStatus,
      metrics,
      detailedStats: this.keyManager.getDetailedStats()
    };
  }

  /**
   * 🔄 Reseta todas as chaves
   */
  public async resetAllKeys(): Promise<void> {
    await this.keyManager.resetAllKeys();
    console.log('🔄 [GenerativeAICallerV2] Todas as chaves foram resetadas');
  }

  /**
   * 🧹 Limpa cache expirado
   */
  public clearExpiredCache(): void {
    this.keyManager.clearExpiredCache();
  }
}
