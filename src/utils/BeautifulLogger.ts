import chalk from 'chalk';
import { config } from '@/config';

// Verificar se chalk está funcionando
if (!chalk || typeof chalk.hex !== 'function') {
  console.warn('⚠️ Chalk não está funcionando corretamente, usando cores básicas');
}

// Cores e estilos para diferentes tipos de log (versão simplificada)
const colors = {
  // Cores principais
  primary: chalk.cyan.bold,
  secondary: chalk.red.bold,
  success: chalk.green.bold,
  warning: chalk.yellow.bold,
  error: chalk.red.bold,
  info: chalk.blue.bold,
  
  // Cores de fundo
  bgPrimary: chalk.bgCyan.black,
  bgSuccess: chalk.bgGreen.black,
  bgWarning: chalk.bgYellow.black,
  bgError: chalk.bgRed.white,
  
  // Cores de texto
  text: chalk.white,
  muted: chalk.gray,
  bright: chalk.whiteBright,
  
  // Cores específicas para módulos
  bot: chalk.magenta.bold,
  ai: chalk.red.bold,
  command: chalk.blue.bold,
  database: chalk.yellow.bold,
  music: chalk.yellow.bold,
  sticker: chalk.cyan.bold,
  admin: chalk.magenta.bold,
  user: chalk.green.bold,
  group: chalk.blue.bold,
  private: chalk.gray.bold,
  
  // Cores para status
  online: chalk.green.bold,
  offline: chalk.red.bold,
  connecting: chalk.yellow.bold,
};

// Símbolos e emojis para diferentes tipos de log
const symbols = {
  success: '✅',
  error: '❌',
  warning: '⚠️',
  info: 'ℹ️',
  loading: '⏳',
  music: '🎵',
  sticker: '🎭',
  command: '⚡',
  ai: '🤖',
  database: '🗄️',
  bot: '🤖',
  admin: '👑',
  user: '👤',
  group: '👥',
  private: '🔒',
  online: '🟢',
  offline: '🔴',
  connecting: '🟡',
  arrow: '➤',
  bullet: '•',
  star: '⭐',
  heart: '❤️',
  fire: '🔥',
  rocket: '🚀',
};

// Função para criar banner bonito
export function createBanner(): string {
  const banner = `
${colors.primary('╔══════════════════════════════════════════════════════════════╗')}
${colors.primary('║')}                    ${colors.bgPrimary(' AMANDA BOT v4.0 ')}                    ${colors.primary('║')}
${colors.primary('║')}                                                              ${colors.primary('║')}
${colors.primary('║')}  ${colors.success('✨')} ${colors.text('Sistema de Logging Visual Ativado')} ${colors.success('✨')}  ${colors.primary('║')}
${colors.primary('║')}  ${colors.info('🎭')} ${colors.text('Stickers: LBot Engine')} ${colors.info('🎭')}              ${colors.primary('║')}
${colors.primary('║')}  ${colors.music('🎵')} ${colors.text('Música: Identificação + Letras')} ${colors.music('🎵')}     ${colors.primary('║')}
${colors.primary('║')}  ${colors.ai('🤖')} ${colors.text('IA: Gemini Pro')} ${colors.ai('🤖')}                        ${colors.primary('║')}
${colors.primary('║')}                                                              ${colors.primary('║')}
${colors.primary('╚══════════════════════════════════════════════════════════════╝')}
`;
  return banner;
}

// Função para criar separador visual
export function createSeparator(char: string = '═', length: number = 60): string {
  return colors.muted(char.repeat(length));
}

// Função para criar header de seção
export function createSectionHeader(title: string, icon: string = '⭐'): string {
  const padding = Math.max(0, (60 - title.length - 4) / 2);
  const leftPad = ' '.repeat(Math.floor(padding));
  const rightPad = ' '.repeat(Math.ceil(padding));
  
  return `
${colors.primary('╔' + '═'.repeat(58) + '╗')}
${colors.primary('║')}${leftPad}${colors.bgPrimary(` ${icon} ${title} `)}${rightPad}${colors.primary('║')}
${colors.primary('╚' + '═'.repeat(58) + '╝')}`;
}

// Função para log de conexão
export function logConnection(status: 'connecting' | 'connected' | 'disconnected' | 'error', details?: string): void {
  const timestamp = new Date().toLocaleTimeString('pt-BR');
  
  switch (status) {
    case 'connecting':
      console.log(`${colors.muted(`[${timestamp}]`)} ${colors.connecting('🟡 CONECTANDO')} ${colors.text('ao WhatsApp...')}`);
      break;
    case 'connected':
      console.log(`${colors.muted(`[${timestamp}]`)} ${colors.online('🟢 CONECTADO')} ${colors.text('ao WhatsApp com sucesso!')}`);
      if (details) {
        console.log(`${colors.muted(`[${timestamp}]`)} ${colors.info('ℹ️')} ${colors.text(details)}`);
      }
      break;
    case 'disconnected':
      console.log(`${colors.muted(`[${timestamp}]`)} ${colors.offline('🔴 DESCONECTADO')} ${colors.text('do WhatsApp')}`);
      break;
    case 'error':
      console.log(`${colors.muted(`[${timestamp}]`)} ${colors.error('❌ ERRO')} ${colors.text('na conexão:')} ${colors.error(details || 'Erro desconhecido')}`);
      break;
  }
}

// Função para log de comando
export function logCommand(command: string, user: string, group?: string, success: boolean = true): void {
  const timestamp = new Date().toLocaleTimeString('pt-BR');
  const status = success ? colors.success('✅') : colors.error('❌');
  const context = group ? colors.group('👥') : colors.private('🔒');
  
  console.log(`${colors.muted(`[${timestamp}]`)} ${status} ${colors.command('⚡')} ${colors.text(`Comando: ${colors.bright(command)}`)}`);
  console.log(`${colors.muted(`[${timestamp}]`)} ${context} ${colors.user('👤')} ${colors.text(`Usuário: ${colors.bright(user)}`)}`);
  if (group) {
    console.log(`${colors.muted(`[${timestamp}]`)} ${colors.group('👥')} ${colors.text(`Grupo: ${colors.bright(group)}`)}`);
  }
}

// Função para log de música
export function logMusic(action: string, details: string, success: boolean = true): void {
  const timestamp = new Date().toLocaleTimeString('pt-BR');
  const status = success ? colors.success('✅') : colors.error('❌');
  
  console.log(`${colors.muted(`[${timestamp}]`)} ${status} ${colors.music('🎵')} ${colors.text(`${action}: ${colors.bright(details)}`)}`);
}

// Função para log de sticker
export function logSticker(action: string, details: string, success: boolean = true): void {
  const timestamp = new Date().toLocaleTimeString('pt-BR');
  const status = success ? colors.success('✅') : colors.error('❌');
  
  console.log(`${colors.muted(`[${timestamp}]`)} ${status} ${colors.sticker('🎭')} ${colors.text(`${action}: ${colors.bright(details)}`)}`);
}

// Função para log de IA
export function logAI(action: string, details: string, responseTime?: number): void {
  const timestamp = new Date().toLocaleTimeString('pt-BR');
  const timeInfo = responseTime ? ` (${responseTime}ms)` : '';
  
  console.log(`${colors.muted(`[${timestamp}]`)} ${colors.success('✅')} ${colors.ai('🤖')} ${colors.text(`${action}: ${colors.bright(details)}${timeInfo}`)}`);
}

// Função para log de erro
export function logError(module: string, error: string, details?: string): void {
  const timestamp = new Date().toLocaleTimeString('pt-BR');
  
  console.log(`${colors.muted(`[${timestamp}]`)} ${colors.error('❌')} ${colors.error(`ERRO em ${module.toUpperCase()}`)}`);
  console.log(`${colors.muted(`[${timestamp}]`)} ${colors.error('❌')} ${colors.text(`Mensagem: ${colors.error(error)}`)}`);
  if (details) {
    console.log(`${colors.muted(`[${timestamp}]`)} ${colors.error('❌')} ${colors.text(`Detalhes: ${colors.muted(details)}`)}`);
  }
}

// Função para log de sistema
export function logSystem(message: string, details?: string): void {
  const timestamp = new Date().toLocaleTimeString('pt-BR');
  
  console.log(`${colors.muted(`[${timestamp}]`)} ${colors.info('ℹ️')} ${colors.bot('🤖')} ${colors.text(`Sistema: ${colors.bright(message)}`)}`);
  if (details) {
    console.log(`${colors.muted(`[${timestamp}]`)} ${colors.info('ℹ️')} ${colors.text(`Detalhes: ${colors.muted(details)}`)}`);
  }
}

// Função para log de performance
export function logPerformance(operation: string, time: number, status: 'fast' | 'slow' | 'normal' = 'normal'): void {
  const timestamp = new Date().toLocaleTimeString('pt-BR');
  const statusColor = status === 'fast' ? colors.success : status === 'slow' ? colors.warning : colors.info;
  const statusIcon = status === 'fast' ? '⚡' : status === 'slow' ? '🐌' : '⏱️';
  
  console.log(`${colors.muted(`[${timestamp}]`)} ${statusColor(statusIcon)} ${colors.text(`Performance: ${colors.bright(operation)}`)} ${colors.muted(`(${time}ms)`)}`);
}

// Função para log de debug (apenas em desenvolvimento)
export function logDebug(module: string, message: string, data?: any): void {
  if (config.nodeEnv !== 'production') {
    const timestamp = new Date().toLocaleTimeString('pt-BR');
    console.log(`${colors.muted(`[${timestamp}]`)} ${colors.muted('🔍')} ${colors.muted(`DEBUG [${module.toUpperCase()}]:`)} ${colors.muted(message)}`);
    if (data) {
      console.log(`${colors.muted(`[${timestamp}]`)} ${colors.muted('🔍')} ${colors.muted('Dados:')} ${colors.muted(JSON.stringify(data, null, 2))}`);
    }
  }
}

// Função para criar progress bar visual
export function createProgressBar(current: number, total: number, width: number = 30): string {
  const percentage = Math.round((current / total) * 100);
  const filled = Math.round((current / total) * width);
  const empty = width - filled;
  
  const bar = colors.success('█'.repeat(filled)) + colors.muted('░'.repeat(empty));
  return `${bar} ${colors.bright(`${percentage}%`)}`;
}

// Função para log de estatísticas
export function logStats(stats: {
  commandsExecuted: number;
  messagesProcessed: number;
  uptime: string;
  memoryUsage: string;
}): void {
  const timestamp = new Date().toLocaleTimeString('pt-BR');
  
  console.log(createSectionHeader('📊 ESTATÍSTICAS DO BOT'));
  console.log(`${colors.muted(`[${timestamp}]`)} ${colors.command('⚡')} ${colors.text(`Comandos executados: ${colors.bright(stats.commandsExecuted)}`)}`);
  console.log(`${colors.muted(`[${timestamp}]`)} ${colors.info('📨')} ${colors.text(`Mensagens processadas: ${colors.bright(stats.messagesProcessed)}`)}`);
  console.log(`${colors.muted(`[${timestamp}]`)} ${colors.success('⏰')} ${colors.text(`Tempo online: ${colors.bright(stats.uptime)}`)}`);
  console.log(`${colors.muted(`[${timestamp}]`)} ${colors.warning('💾')} ${colors.text(`Uso de memória: ${colors.bright(stats.memoryUsage)}`)}`);
}

// Função para log de inicialização
export function logStartup(): void {
  console.clear();
  console.log(createBanner());
  console.log(createSectionHeader('🚀 INICIALIZANDO SISTEMA'));
  
  const timestamp = new Date().toLocaleTimeString('pt-BR');
  console.log(`${colors.muted(`[${timestamp}]`)} ${colors.success('✅')} ${colors.text('Carregando configurações...')}`);
  console.log(`${colors.muted(`[${timestamp}]`)} ${colors.success('✅')} ${colors.text('Inicializando serviços...')}`);
  console.log(`${colors.muted(`[${timestamp}]`)} ${colors.success('✅')} ${colors.text('Conectando ao banco de dados...')}`);
  console.log(`${colors.muted(`[${timestamp}]`)} ${colors.success('✅')} ${colors.text('Carregando comandos...')}`);
  console.log(`${colors.muted(`[${timestamp}]`)} ${colors.success('✅')} ${colors.text('Sistema pronto!')}`);
  
  console.log(createSeparator());
}

// Função para log de shutdown
export function logShutdown(): void {
  const timestamp = new Date().toLocaleTimeString('pt-BR');
  
  console.log(createSectionHeader('🛑 FINALIZANDO SISTEMA'));
  console.log(`${colors.muted(`[${timestamp}]`)} ${colors.warning('⚠️')} ${colors.text('Recebido sinal de desligamento...')}`);
  console.log(`${colors.muted(`[${timestamp}]`)} ${colors.info('ℹ️')} ${colors.text('Salvando dados...')}`);
  console.log(`${colors.muted(`[${timestamp}]`)} ${colors.info('ℹ️')} ${colors.text('Fechando conexões...')}`);
  console.log(`${colors.muted(`[${timestamp}]`)} ${colors.success('✅')} ${colors.text('Sistema finalizado com sucesso!')}`);
}

// Exportar todas as funções
export default {
  createBanner,
  createSeparator,
  createSectionHeader,
  logConnection,
  logCommand,
  logMusic,
  logSticker,
  logAI,
  logError,
  logSystem,
  logPerformance,
  logDebug,
  createProgressBar,
  logStats,
  logStartup,
  logShutdown,
  colors,
  symbols
};
