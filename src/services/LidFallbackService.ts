/**
 * 🛡️ SERVIÇO DE FALLBACK PARA LID
 * 
 * Implementa estratégias de fallback quando @lid não pode ser resolvido
 * Garante que o bot continue funcionando mesmo com LIDs não resolvíveis
 */

import { WASocket } from '@whiskeysockets/baileys';
import { JidNormalizer } from '../utils/jid-normalizer';
import { LidResolutionService } from './LidResolutionService';

export interface FallbackStrategy {
  name: string;
  priority: number;
  execute: (sock: WASocket, lid: string) => Promise<FallbackResult>;
}

export interface FallbackResult {
  success: boolean;
  jid?: string;
  originalLid: string;
  strategy: string;
  error?: string;
}

export interface MessageFallbackOptions {
  useOriginalLid?: boolean;
  skipMention?: boolean;
  replaceWithGeneric?: string;
  logFallback?: boolean;
}

export class LidFallbackService {
  private strategies: FallbackStrategy[] = [];
  private fallbackStats = new Map<string, number>();

  constructor() {
    this.initializeStrategies();
  }

  /**
   * 🎯 Executa fallback para um LID
   */
  public async executeFallback(
    sock: WASocket,
    lid: string,
    options: MessageFallbackOptions = {}
  ): Promise<FallbackResult> {
    console.log(`🛡️ [LidFallback] Executando fallback para: ${lid}`);

    // Ordenar estratégias por prioridade
    const sortedStrategies = [...this.strategies].sort((a, b) => a.priority - b.priority);

    for (const strategy of sortedStrategies) {
      try {
        console.log(`🔄 [LidFallback] Tentando estratégia: ${strategy.name}`);
        
        const result = await strategy.execute(sock, lid);
        
        if (result.success) {
          this.recordStrategySuccess(strategy.name);
          console.log(`✅ [LidFallback] Sucesso com ${strategy.name}: ${lid} -> ${result.jid}`);
          return result;
        }
        
        console.log(`⚠️ [LidFallback] ${strategy.name} falhou para ${lid}`);
        
      } catch (error) {
        console.error(`❌ [LidFallback] Erro em ${strategy.name}:`, error);
        continue;
      }
    }

    // Se todas as estratégias falharam, usar fallback final
    return this.executeFinalFallback(lid, options);
  }

  /**
   * 🎯 Executa fallback para múltiplos LIDs
   */
  public async executeMultipleFallbacks(
    sock: WASocket,
    lids: string[],
    options: MessageFallbackOptions = {}
  ): Promise<Map<string, FallbackResult>> {
    const results = new Map<string, FallbackResult>();
    
    console.log(`🛡️ [LidFallback] Executando fallbacks para ${lids.length} LIDs`);

    for (const lid of lids) {
      const result = await this.executeFallback(sock, lid, options);
      results.set(lid, result);
    }

    const successCount = Array.from(results.values()).filter(r => r.success).length;
    console.log(`✅ [LidFallback] ${successCount}/${lids.length} LIDs resolvidos`);

    return results;
  }

  /**
   * 📤 Enviar mensagem com fallback para LIDs
   */
  public async sendMessageWithFallback(
    sock: WASocket,
    chatId: string,
    message: any,
    mentions?: string[],
    options: MessageFallbackOptions = {}
  ): Promise<boolean> {
    try {
      // Se não há menções, enviar normalmente
      if (!mentions || mentions.length === 0) {
        await sock.sendMessage(chatId, message);
        return true;
      }

      // Processar menções com fallback
      const processedMentions = await this.processMentionsWithFallback(sock, mentions, options);
      
      // Criar mensagem com menções processadas
      const messageWithMentions = {
        ...message,
        mentions: processedMentions.filter(m => m !== null)
      };

      await sock.sendMessage(chatId, messageWithMentions);
      
      if (options.logFallback) {
        console.log(`📤 [LidFallback] Mensagem enviada com ${processedMentions.length} menções processadas`);
      }

      return true;

    } catch (error) {
      console.error(`❌ [LidFallback] Erro ao enviar mensagem:`, error);
      
      // Fallback: enviar sem menções
      try {
        const { mentions: _, ...messageWithoutMentions } = message;
        await sock.sendMessage(chatId, messageWithoutMentions);
        console.log(`⚠️ [LidFallback] Mensagem enviada sem menções como fallback`);
        return true;
      } catch (fallbackError) {
        console.error(`❌ [LidFallback] Fallback também falhou:`, fallbackError);
        return false;
      }
    }
  }

  /**
   * 🔄 Processar menções com fallback
   */
  private async processMentionsWithFallback(
    sock: WASocket,
    mentions: string[],
    options: MessageFallbackOptions = {}
  ): Promise<string[]> {
    const processedMentions: string[] = [];

    for (const mention of mentions) {
      if (LidResolutionService.isLid(mention)) {
        // Tentar resolver LID
        const fallbackResult = await this.executeFallback(sock, mention, options);
        
        if (fallbackResult.success && fallbackResult.jid) {
          processedMentions.push(fallbackResult.jid);
        } else if (options.useOriginalLid) {
          // Usar LID original se permitido
          processedMentions.push(mention);
        } else if (options.replaceWithGeneric) {
          // Substituir por texto genérico
          console.log(`🔄 [LidFallback] Substituindo ${mention} por texto genérico`);
        } else {
          // Pular menção
          console.log(`⚠️ [LidFallback] Pulando menção não resolvível: ${mention}`);
        }
      } else {
        // JID normal, usar como está
        processedMentions.push(mention);
      }
    }

    return processedMentions;
  }

  /**
   * 🎯 Inicializar estratégias de fallback
   */
  private initializeStrategies(): void {
    this.strategies = [
      {
        name: 'normalize_direct',
        priority: 1,
        execute: async (sock, lid) => {
          const normalized = JidNormalizer.normalizeToStandard(lid);
          if (normalized && normalized !== lid) {
            return {
              success: true,
              jid: normalized,
              originalLid: lid,
              strategy: 'normalize_direct'
            };
          }
          throw new Error('Normalização direta falhou');
        }
      },
      {
        name: 'extract_number',
        priority: 2,
        execute: async (sock, lid) => {
          const number = JidNormalizer.extractNumber(lid);
          if (number) {
            const standardJid = `${number}@s.whatsapp.net`;
            return {
              success: true,
              jid: standardJid,
              originalLid: lid,
              strategy: 'extract_number'
            };
          }
          throw new Error('Extração de número falhou');
        }
      },
      {
        name: 'pattern_match',
        priority: 3,
        execute: async (sock, lid) => {
          // Tentar padrões conhecidos de LID
          const patterns = [
            /^(\d+)@lid$/,
            /^(\d+):\d+@lid$/
          ];

          for (const pattern of patterns) {
            const match = lid.match(pattern);
            if (match && match[1]) {
              const standardJid = `${match[1]}@s.whatsapp.net`;
              return {
                success: true,
                jid: standardJid,
                originalLid: lid,
                strategy: 'pattern_match'
              };
            }
          }
          throw new Error('Nenhum padrão encontrado');
        }
      }
    ];
  }

  /**
   * 🛡️ Fallback final quando todas as estratégias falham
   */
  private executeFinalFallback(
    lid: string,
    options: MessageFallbackOptions = {}
  ): FallbackResult {
    console.log(`🛡️ [LidFallback] Executando fallback final para: ${lid}`);

    if (options.useOriginalLid) {
      console.log(`⚠️ [LidFallback] Usando LID original: ${lid}`);
      return {
        success: true,
        jid: lid,
        originalLid: lid,
        strategy: 'use_original_lid'
      };
    }

    if (options.replaceWithGeneric) {
      console.log(`🔄 [LidFallback] Substituindo por genérico: ${options.replaceWithGeneric}`);
      return {
        success: true,
        jid: options.replaceWithGeneric,
        originalLid: lid,
        strategy: 'replace_with_generic'
      };
    }

    console.log(`❌ [LidFallback] Fallback final falhou para: ${lid}`);
    return {
      success: false,
      originalLid: lid,
      strategy: 'final_fallback_failed',
      error: 'Todas as estratégias de fallback falharam'
    };
  }

  /**
   * 📊 Registrar sucesso de estratégia
   */
  private recordStrategySuccess(strategyName: string): void {
    const current = this.fallbackStats.get(strategyName) || 0;
    this.fallbackStats.set(strategyName, current + 1);
  }

  /**
   * 📊 Obter estatísticas de fallback
   */
  public getFallbackStats(): Map<string, number> {
    return new Map(this.fallbackStats);
  }

  /**
   * 🧹 Limpar estatísticas
   */
  public clearStats(): void {
    this.fallbackStats.clear();
    console.log(`🧹 [LidFallback] Estatísticas limpas`);
  }

  /**
   * 🔍 Verificar se um JID precisa de fallback
   */
  public static needsFallback(jid: string): boolean {
    return LidResolutionService.isLid(jid);
  }

  /**
   * 🔄 Criar opções de fallback padrão
   */
  public static createDefaultOptions(): MessageFallbackOptions {
    return {
      useOriginalLid: false,
      skipMention: false,
      replaceWithGeneric: undefined,
      logFallback: true
    };
  }

  /**
   * 🔄 Criar opções de fallback permissivas
   */
  public static createPermissiveOptions(): MessageFallbackOptions {
    return {
      useOriginalLid: true,
      skipMention: false,
      replaceWithGeneric: undefined,
      logFallback: true
    };
  }
}

export default LidFallbackService;
