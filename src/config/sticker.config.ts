export interface StickerConfig {
  // Configurações de qualidade
  defaultQuality: number;
  maxQuality: number;
  minQuality: number;
  
  // Configurações de tamanho
  defaultWidth: number;
  defaultHeight: number;
  maxFileSize: number; // em bytes
  
  // Configurações de vídeo
  maxVideoDuration: number; // em segundos
  defaultFps: number;
  maxFps: number;
  
  // Configurações de texto
  maxTextLength: number;
  defaultFontType: number;
  
  // Configurações de pack
  defaultPack: string;
  defaultAuthor: string;
  
  // Configurações de API
  removeBgApiKey?: string;
  emojiMixApiUrl: string;
  
  // Configurações de fallback
  enableFallbacks: boolean;
  maxFallbackAttempts: number;
  
  // Configurações de cache
  enableCache: boolean;
  cacheExpiration: number; // em milissegundos
  
  // Configurações de logs
  enableDetailedLogs: boolean;
  logLevel: 'debug' | 'info' | 'warn' | 'error';
}

export const STICKER_CONFIG: StickerConfig = {
  // Configurações de qualidade
  defaultQuality: 50,
  maxQuality: 100,
  minQuality: 10,
  
  // Configurações de tamanho
  defaultWidth: 512,
  defaultHeight: 512,
  maxFileSize: 10 * 1024 * 1024, // 10MB
  
  // Configurações de vídeo
  maxVideoDuration: 6, // 6 segundos
  defaultFps: 9,
  maxFps: 15,
  
  // Configurações de texto
  maxTextLength: 200,
  defaultFontType: 1,
  
  // Configurações de pack
  defaultPack: 'Amanda Bot',
  defaultAuthor: 'Wellington',
  
  // Configurações de API
  removeBgApiKey: process.env.REMOVE_BG_API_KEY,
  emojiMixApiUrl: 'https://emojimix-api.com/api/v1',
  
  // Configurações de fallback
  enableFallbacks: true,
  maxFallbackAttempts: 5,
  
  // Configurações de cache
  enableCache: true,
  cacheExpiration: 60 * 60 * 1000, // 1 hora
  
  // Configurações de logs
  enableDetailedLogs: true,
  logLevel: 'info'
};
