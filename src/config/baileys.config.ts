/**
 * Configurações Otimizadas do Baileys
 * Baseado na documentação oficial e melhores práticas
 */

export interface BaileysConfig {
  // Configurações de conexão
  connectTimeoutMs: number;
  keepAliveIntervalMs: number;
  retryRequestDelayMs: number;
  maxMsgRetryCount: number;
  defaultQueryTimeoutMs: number;
  
  // Configurações de reconexão
  maxReconnectAttempts: number;
  baseReconnectDelay: number;
  maxReconnectDelay: number;
  
  // Configurações de persistência
  authDir: string;
  
  // Configurações de mídia
  mediaCache: {
    maxSize: number;
    ttl: number;
  };
  
  // Configurações de logging
  logging: {
    level: 'error' | 'warn' | 'info' | 'debug';
    enableConsole: boolean;
  };
  
  // Configurações de performance
  performance: {
    syncFullHistory: boolean;
    fireInitQueries: boolean;
    generateHighQualityLinkPreview: boolean;
    markOnlineOnConnect: boolean;
  };
}

export const baileysConfig: BaileysConfig = {
  // Configurações de conexão ULTRA ROBUSTAS (corrigindo problemas de timeout)
  connectTimeoutMs: parseInt(process.env.WHATSAPP_CONNECT_TIMEOUT || '600000', 10), // 600s (10 min) - tempo ainda maior
  keepAliveIntervalMs: parseInt(process.env.WHATSAPP_KEEP_ALIVE_INTERVAL || '15000', 10), // 15s (mais frequente para detectar falhas)
  retryRequestDelayMs: parseInt(process.env.WHATSAPP_RETRY_DELAY || '3000', 10), // 3s (reduzido para reconexão mais rápida)
  maxMsgRetryCount: parseInt(process.env.WHATSAPP_MAX_MSG_RETRY || '10', 10), // 10 (aumentado para maior robustez)
  defaultQueryTimeoutMs: parseInt(process.env.WHATSAPP_QUERY_TIMEOUT || '120000', 10), // 120s (dobrado para dar mais tempo)
  
  // Configurações de reconexão ULTRA ROBUSTAS (corrigindo problemas de reconexão)
  maxReconnectAttempts: parseInt(process.env.WHATSAPP_MAX_RECONNECT_ATTEMPTS || '50', 10), // 50 (muito mais tentativas)
  baseReconnectDelay: parseInt(process.env.WHATSAPP_BASE_RECONNECT_DELAY || '2000', 10), // 2s (aumentado)
  maxReconnectDelay: parseInt(process.env.WHATSAPP_MAX_RECONNECT_DELAY || '60000', 10), // 60s (dobrado)
  
  // Configurações de persistência
  authDir: process.env.WHATSAPP_AUTH_DIR || './auth_info_baileys',
  
  // Configurações de mídia OTIMIZADAS
  mediaCache: {
    maxSize: parseInt(process.env.WHATSAPP_MEDIA_CACHE_SIZE || '26214400', 10), // 25MB (era 100MB)
    ttl: parseInt(process.env.WHATSAPP_MEDIA_CACHE_TTL || '1800000', 10), // 30 min (era 24h)
  },
  
  // Configurações de logging OTIMIZADAS para inicialização mais rápida
  logging: {
    level: (process.env.NODE_ENV === 'production' ? 'error' : 'warn') as 'error' | 'warn' | 'info' | 'debug', // Reduzido de debug para warn
    enableConsole: process.env.WHATSAPP_ENABLE_CONSOLE_LOGGING !== 'false',
  },
  
  // Configurações de performance OTIMIZADAS (baseadas na documentação)
  performance: {
    syncFullHistory: false, // Desabilitado para economizar recursos
    fireInitQueries: false, // Desabilitado para economizar recursos
    generateHighQualityLinkPreview: false, // Desabilitado para economizar recursos
    markOnlineOnConnect: false, // Desabilitado para evitar problemas de conexão
  },
};

// Validação das configurações
export function validateBaileysConfig(): void {
  const errors: string[] = [];
  
  if (baileysConfig.connectTimeoutMs < 10000) {
    errors.push('connectTimeoutMs deve ser pelo menos 10000ms');
  }
  
  if (baileysConfig.keepAliveIntervalMs < 5000) {
    errors.push('keepAliveIntervalMs deve ser pelo menos 5000ms');
  }
  
  if (baileysConfig.maxReconnectAttempts < 1) {
    errors.push('maxReconnectAttempts deve ser pelo menos 1');
  }
  
  if (baileysConfig.mediaCache.maxSize < 1024 * 1024) { // 1MB
    errors.push('mediaCache.maxSize deve ser pelo menos 1MB');
  }
  
  if (errors.length > 0) {
    throw new Error(`Configurações inválidas do Baileys:\n${errors.join('\n')}`);
  }
}

// Logger customizado para Baileys - OTIMIZADO PARA NODE.JS 22 + WINDOWS
export function createBaileysLogger() {
  return {
    level: baileysConfig.logging.level,
    trace: (msg: string, ...args: any[]) => {
      // Desabilitado para otimizar inicialização - reduz logs excessivos
      // try {
      //   if (typeof msg === 'string') {
      //     console.log(`[TRACE] ${msg}`, ...args);
      //   }
      // } catch (error) {
      //   // Ignorar erros de logging para evitar crash
      // }
    },
    debug: (msg: string, ...args: any[]) => {
      try {
        if (baileysConfig.logging.enableConsole && baileysConfig.logging.level === 'debug') {
          if (typeof msg === 'string') {
            console.log(`[DEBUG] ${msg}`, ...args);
          }
        }
      } catch (error) {
        // Ignorar erros de logging para evitar crash
      }
    },
    info: (msg: string, ...args: any[]) => {
      try {
        if (baileysConfig.logging.enableConsole && ['debug', 'info'].includes(baileysConfig.logging.level)) {
          if (typeof msg === 'string') {
            console.log(`[INFO] ${msg}`, ...args);
          }
        }
      } catch (error) {
        // Ignorar erros de logging para evitar crash
      }
    },
    warn: (msg: string, ...args: any[]) => {
      try {
        if (baileysConfig.logging.enableConsole && ['debug', 'info', 'warn'].includes(baileysConfig.logging.level)) {
          if (typeof msg === 'string') {
            console.warn(`[WARN] ${msg}`, ...args);
          }
        }
      } catch (error) {
        // Ignorar erros de logging para evitar crash
      }
    },
    error: (msg: string, ...args: any[]) => {
      try {
        if (baileysConfig.logging.enableConsole) {
          if (typeof msg === 'string') {
            console.error(`[ERROR] ${msg}`, ...args);
          }
        }
      } catch (error) {
        // Ignorar erros de logging para evitar crash
      }
    },
    child: (obj: Record<string, unknown>) => {
      const name = obj.name || 'Baileys';
      return {
        level: baileysConfig.logging.level,
        trace: (msg: string, ...args: any[]) => {
          try {
            if (typeof msg === 'string') {
              console.log(`[${name}] [TRACE] ${msg}`, ...args);
            }
          } catch (error) {
            // Ignorar erros de logging para evitar crash
          }
        },
        debug: (msg: string, ...args: any[]) => {
          try {
            if (baileysConfig.logging.enableConsole && baileysConfig.logging.level === 'debug') {
              if (typeof msg === 'string') {
                console.log(`[${name}] [DEBUG] ${msg}`, ...args);
              }
            }
          } catch (error) {
            // Ignorar erros de logging para evitar crash
          }
        },
        info: (msg: string, ...args: any[]) => {
          try {
            if (baileysConfig.logging.enableConsole && ['debug', 'info'].includes(baileysConfig.logging.level)) {
              if (typeof msg === 'string') {
                console.log(`[${name}] [INFO] ${msg}`, ...args);
              }
            }
          } catch (error) {
            // Ignorar erros de logging para evitar crash
          }
        },
        warn: (msg: string, ...args: any[]) => {
          try {
            if (baileysConfig.logging.enableConsole && ['debug', 'info', 'warn'].includes(baileysConfig.logging.level)) {
              if (typeof msg === 'string') {
                console.warn(`[${name}] [WARN] ${msg}`, ...args);
              }
            }
          } catch (error) {
            // Ignorar erros de logging para evitar crash
          }
        },
        error: (msg: string, ...args: any[]) => {
          try {
            if (baileysConfig.logging.enableConsole) {
              if (typeof msg === 'string') {
                console.error(`[${name}] [ERROR] ${msg}`, ...args);
              }
            }
          } catch (error) {
            // Ignorar erros de logging para evitar crash
          }
        },
        fatal: (msg: string, ...args: any[]) => {
          try {
            if (baileysConfig.logging.enableConsole) {
              if (typeof msg === 'string') {
                console.error(`[${name}] [FATAL] ${msg}`, ...args);
              }
            }
          } catch (error) {
            // Ignorar erros de logging para evitar crash
          }
        },
        child: (childObj: Record<string, unknown>) => {
          const childName = childObj.name || name;
          return {
            level: baileysConfig.logging.level,
            trace: (msg: string, ...args: any[]) => {
              try {
                if (typeof msg === 'string') {
                  console.log(`[${childName}] [TRACE] ${msg}`, ...args);
                }
              } catch (error) {
                // Ignorar erros de logging para evitar crash
              }
            },
            debug: (msg: string, ...args: any[]) => {
              try {
                if (baileysConfig.logging.enableConsole && baileysConfig.logging.level === 'debug') {
                  if (typeof msg === 'string') {
                    console.log(`[${childName}] [DEBUG] ${msg}`, ...args);
                  }
                }
              } catch (error) {
                // Ignorar erros de logging para evitar crash
              }
            },
            info: (msg: string, ...args: any[]) => {
              try {
                if (baileysConfig.logging.enableConsole && ['debug', 'info'].includes(baileysConfig.logging.level)) {
                  if (typeof msg === 'string') {
                    console.log(`[${childName}] [INFO] ${msg}`, ...args);
                  }
                }
              } catch (error) {
                // Ignorar erros de logging para evitar crash
              }
            },
            warn: (msg: string, ...args: any[]) => {
              try {
                if (baileysConfig.logging.enableConsole && ['debug', 'info', 'warn'].includes(baileysConfig.logging.level)) {
                  if (typeof msg === 'string') {
                    console.warn(`[${childName}] [WARN] ${msg}`, ...args);
                  }
                }
              } catch (error) {
                // Ignorar erros de logging para evitar crash
              }
            },
            error: (msg: string, ...args: any[]) => {
              try {
                if (baileysConfig.logging.enableConsole) {
                  if (typeof msg === 'string') {
                    console.error(`[${childName}] [ERROR] ${msg}`, ...args);
                  }
                }
              } catch (error) {
                // Ignorar erros de logging para evitar crash
              }
            },
            fatal: (msg: string, ...args: any[]) => {
              try {
                if (baileysConfig.logging.enableConsole) {
                  if (typeof msg === 'string') {
                    console.error(`[${childName}] [FATAL] ${msg}`, ...args);
                  }
                }
              } catch (error) {
                // Ignorar erros de logging para evitar crash
              }
            },
            child: () => ({}) as any, // Recursão limitada
          };
        },
      };
    },
  };
}

export default baileysConfig;
