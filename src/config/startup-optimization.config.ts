/**
 * Configurações de Otimização de Inicialização
 * Focado em acelerar o processo de startup do bot
 */

export interface StartupOptimizationConfig {
  // Configurações de filtro de mensagens durante inicialização
  messageFilter: {
    // Ignorar mensagens mais antigas que X minutos durante inicialização
    maxMessageAgeMinutes: number;
    // Período de graça após inicialização (em segundos)
    gracePeriodSeconds: number;
    // Ignorar mensagens durante os primeiros X segundos após conexão
    ignoreMessagesDuringStartupSeconds: number;
  };
  
  // Configurações de logging durante inicialização
  logging: {
    // Reduzir logs durante inicialização
    reduceLogsDuringStartup: boolean;
    // Ignorar logs de trace durante inicialização
    ignoreTraceLogs: boolean;
    // Logs mínimos durante inicialização
    minimalLogging: boolean;
  };
  
  // Configurações de performance
  performance: {
    // Desabilitar sincronização de histórico durante inicialização
    disableHistorySync: boolean;
    // Desabilitar queries iniciais
    disableInitQueries: boolean;
    // Delay antes de processar mensagens (em ms)
    messageProcessingDelay: number;
  };
}

export const startupOptimizationConfig: StartupOptimizationConfig = {
  messageFilter: {
    // Ignorar mensagens dos últimos 2 minutos (como solicitado)
    maxMessageAgeMinutes: 2,
    // 30 segundos de graça após inicialização
    gracePeriodSeconds: 30,
    // Ignorar mensagens durante os primeiros 10 segundos após conexão
    ignoreMessagesDuringStartupSeconds: 10,
  },
  
  logging: {
    // Reduzir logs durante inicialização
    reduceLogsDuringStartup: true,
    // Ignorar logs de trace que causam demora
    ignoreTraceLogs: true,
    // Logs mínimos durante inicialização
    minimalLogging: true,
  },
  
  performance: {
    // Desabilitar sincronização de histórico
    disableHistorySync: true,
    // Desabilitar queries iniciais
    disableInitQueries: true,
    // Delay de 1 segundo antes de processar mensagens
    messageProcessingDelay: 1000,
  },
};

/**
 * Verifica se o bot está no período de inicialização
 */
export function isInStartupPeriod(startupTime: Date): boolean {
  const now = Date.now();
  const startupTimestamp = startupTime.getTime();
  const gracePeriodMs = startupOptimizationConfig.messageFilter.gracePeriodSeconds * 1000;
  
  return (now - startupTimestamp) < gracePeriodMs;
}

/**
 * Verifica se deve ignorar mensagens durante inicialização
 */
export function shouldIgnoreMessageDuringStartup(messageTimestamp: number, startupTime: Date): boolean {
  const messageTime = new Date(messageTimestamp);
  const now = Date.now();
  const startupTimestamp = startupTime.getTime();
  
  // Ignorar se ainda está no período de startup
  const startupPeriodMs = startupOptimizationConfig.messageFilter.ignoreMessagesDuringStartupSeconds * 1000;
  if ((now - startupTimestamp) < startupPeriodMs) {
    return true;
  }
  
  // Ignorar mensagens antigas
  const maxAgeMs = startupOptimizationConfig.messageFilter.maxMessageAgeMinutes * 60 * 1000;
  const messageAge = now - messageTimestamp;
  
  return messageAge > maxAgeMs;
}

export default startupOptimizationConfig;
