/**
 * ⌨️ TYPING SIMULATION UTIL
 * 
 * Utilitário para simular digitação no WhatsApp usando Baileys.
 * Implementa simulação de digitação com duração configurável (1-3 segundos).
 * 
 * @author Wellington
 * @version 1.0.0
 * @since 2025-01-05
 */

import { WASocket } from '@whiskeysockets/baileys';

export interface TypingSimulationConfig {
  minDuration: number; // Duração mínima em ms (padrão: 1000)
  maxDuration: number; // Duração máxima em ms (padrão: 3000)
  typingInterval: number; // Intervalo entre sinais de digitação em ms (padrão: 2000)
  enabled: boolean; // Se a simulação está habilitada (padrão: true)
}

export class TypingSimulationUtil {
  private static readonly DEFAULT_CONFIG: TypingSimulationConfig = {
    minDuration: 1000, // 1 segundo
    maxDuration: 3000, // 3 segundos
    typingInterval: 2000, // 2 segundos
    enabled: true
  };

  private static activeTyping = new Map<string, NodeJS.Timeout>();

  /**
   * ⌨️ Simula digitação antes de enviar mensagem
   * 
   * @param sock - Socket do WhatsApp
   * @param chatId - ID do chat (usuário ou grupo)
   * @param config - Configuração opcional da simulação
   * @returns Promise que resolve após a simulação
   */
  public static async simulateTyping(
    sock: WASocket, 
    chatId: string, 
    config: Partial<TypingSimulationConfig> = {}
  ): Promise<void> {
    const finalConfig = { ...this.DEFAULT_CONFIG, ...config };
    
    if (!finalConfig.enabled) {
      console.log('⌨️ [TypingSimulationUtil] Simulação de digitação desabilitada');
      return;
    }

    try {
      // Cancelar digitação anterior se existir
      this.stopTyping(chatId);

      // Calcular duração aleatória entre min e max
      const duration = Math.floor(
        Math.random() * (finalConfig.maxDuration - finalConfig.minDuration + 1)
      ) + finalConfig.minDuration;

      console.log(`⌨️ [TypingSimulationUtil] Iniciando simulação de digitação por ${duration}ms`);

      // Enviar sinal de digitação
      await this.startTyping(sock, chatId);

      // Manter digitação ativa durante a duração
      const typingTimer = setInterval(async () => {
        try {
          await this.startTyping(sock, chatId);
        } catch (error) {
          console.error('❌ [TypingSimulationUtil] Erro ao manter digitação:', error);
          this.stopTyping(chatId);
        }
      }, finalConfig.typingInterval);

      // Armazenar timer para cancelamento posterior
      this.activeTyping.set(chatId, typingTimer);

      // Aguardar duração da simulação
      await new Promise(resolve => setTimeout(resolve, duration));

      // Parar digitação
      this.stopTyping(chatId);
      await this.stopTypingSignal(sock, chatId);

      console.log(`⌨️ [TypingSimulationUtil] Simulação de digitação concluída`);

    } catch (error) {
      console.error('❌ [TypingSimulationUtil] Erro na simulação de digitação:', error);
      // Garantir que a digitação seja parada em caso de erro
      this.stopTyping(chatId);
      try {
        await this.stopTypingSignal(sock, chatId);
      } catch (stopError) {
        console.error('❌ [TypingSimulationUtil] Erro ao parar digitação:', stopError);
      }
    }
  }

  /**
   * ⌨️ Inicia sinal de digitação
   */
  private static async startTyping(sock: WASocket, chatId: string): Promise<void> {
    try {
      await sock.presenceSubscribe(chatId);
      await sock.sendPresenceUpdate('composing', chatId);
    } catch (error) {
      console.error('❌ [TypingSimulationUtil] Erro ao iniciar digitação:', error);
      throw error;
    }
  }

  /**
   * ⏹️ Para sinal de digitação
   */
  private static async stopTypingSignal(sock: WASocket, chatId: string): Promise<void> {
    try {
      await sock.sendPresenceUpdate('paused', chatId);
    } catch (error) {
      console.error('❌ [TypingSimulationUtil] Erro ao parar digitação:', error);
      throw error;
    }
  }

  /**
   * 🛑 Para timer de digitação ativo
   */
  private static stopTyping(chatId: string): void {
    const timer = this.activeTyping.get(chatId);
    if (timer) {
      clearInterval(timer);
      this.activeTyping.delete(chatId);
      console.log(`🛑 [TypingSimulationUtil] Timer de digitação parado para ${chatId}`);
    }
  }

  /**
   * 🛑 Para todas as simulações de digitação ativas
   */
  public static stopAllTyping(): void {
    console.log(`🛑 [TypingSimulationUtil] Parando todas as simulações de digitação ativas`);
    for (const [chatId, timer] of this.activeTyping.entries()) {
      clearInterval(timer);
      console.log(`🛑 [TypingSimulationUtil] Timer parado para ${chatId}`);
    }
    this.activeTyping.clear();
  }

  /**
   * 📊 Obtém estatísticas das simulações ativas
   */
  public static getActiveTypingStats(): { activeChats: number; chatIds: string[] } {
    return {
      activeChats: this.activeTyping.size,
      chatIds: Array.from(this.activeTyping.keys())
    };
  }

  /**
   * ⚙️ Valida configuração de simulação
   */
  public static validateConfig(config: Partial<TypingSimulationConfig>): TypingSimulationConfig {
    const validatedConfig = { ...this.DEFAULT_CONFIG, ...config };
    
    // Validar valores mínimos
    if (validatedConfig.minDuration < 500) {
      console.warn('⚠️ [TypingSimulationUtil] Duração mínima muito baixa, ajustando para 500ms');
      validatedConfig.minDuration = 500;
    }
    
    if (validatedConfig.maxDuration < validatedConfig.minDuration) {
      console.warn('⚠️ [TypingSimulationUtil] Duração máxima menor que mínima, ajustando');
      validatedConfig.maxDuration = validatedConfig.minDuration + 1000;
    }
    
    if (validatedConfig.typingInterval < 1000) {
      console.warn('⚠️ [TypingSimulationUtil] Intervalo muito baixo, ajustando para 1000ms');
      validatedConfig.typingInterval = 1000;
    }
    
    return validatedConfig;
  }

  /**
   * 🎲 Gera duração aleatória baseada no comprimento da mensagem
   */
  public static calculateDurationByMessageLength(
    messageLength: number, 
    config: TypingSimulationConfig
  ): number {
    // Base: 1 caractere = 50ms
    const baseTime = messageLength * 50;
    
    // Adicionar variação aleatória
    const variation = Math.random() * 1000; // 0-1000ms
    
    // Calcular duração final
    let duration = baseTime + variation;
    
    // Aplicar limites da configuração
    duration = Math.max(duration, config.minDuration);
    duration = Math.min(duration, config.maxDuration);
    
    return Math.floor(duration);
  }

  /**
   * 🎯 Simula digitação baseada no comprimento da mensagem
   */
  public static async simulateTypingByMessageLength(
    sock: WASocket,
    chatId: string,
    message: string,
    config: Partial<TypingSimulationConfig> = {}
  ): Promise<void> {
    const finalConfig = this.validateConfig(config);
    const duration = this.calculateDurationByMessageLength(message.length, finalConfig);
    
    console.log(`⌨️ [TypingSimulationUtil] Simulando digitação por ${duration}ms (mensagem: ${message.length} chars)`);
    
    await this.simulateTyping(sock, chatId, { ...finalConfig, minDuration: duration, maxDuration: duration });
  }
}
