/**
 * 🎨 CONFIGURAÇÃO DOS COMANDOS DE STICKER
 * 
 * Registra todos os comandos de sticker melhorados
 * Sistema completo de stickers para WhatsApp
 */

import { SimpleStickerCommand } from '@/utils/commands/SimpleStickerCommand';
import { SimgCommandV2 } from '@/utils/commands/SimgCommandV2';
import { SsfCommandV2 } from '@/utils/commands/SsfCommandV2';
import { AutostickerCommandV2 } from '@/utils/commands/AutostickerCommandV2';
import { EmojiMixCommandV2 } from '@/utils/commands/EmojimixCommandV2';
import { SnomeCommandV2 } from '@/utils/commands/SnomeCommandV2';

/**
 * 📋 Lista de comandos de sticker
 */
export const STICKER_COMMANDS = [
  // Comando principal de sticker
  SimpleStickerCommand,
  
  // Comandos auxiliares
  SimgCommandV2,        // Converter sticker em imagem
  SsfCommandV2,         // Sticker sem fundo
  AutostickerCommandV2, // Sistema automático
  
  // Comandos extras
  EmojiMixCommandV2,    // Misturar emojis
  SnomeCommandV2,       // Renomear sticker
];

/**
 * 🎯 Mapeamento de comandos por nome
 */
export const STICKER_COMMANDS_MAP = {
  // Comando principal
  's': SimpleStickerCommand,
  'sticker': SimpleStickerCommand,
  'figurinha': SimpleStickerCommand,
  
  // Comandos auxiliares
  'simg': SimgCommandV2,
  'stickerimg': SimgCommandV2,
  'stickerimage': SimgCommandV2,
  'simage': SimgCommandV2,
  
  'ssf': SsfCommandV2,
  'sticker_sem_fundo': SsfCommandV2,
  'semfundo': SsfCommandV2,
  'removefundo': SsfCommandV2,
  
  'autosticker': AutostickerCommandV2,
  'auto_sticker': AutostickerCommandV2,
  'stickerauto': AutostickerCommandV2,
  'autofigurinha': AutostickerCommandV2,
  
  // Comandos extras
  'emojimix': EmojiMixCommandV2,
  'emojimixer': EmojiMixCommandV2,
  'mixemoji': EmojiMixCommandV2,
  'emojicombine': EmojiMixCommandV2,
  
  'snome': SnomeCommandV2,
  'stickerrename': SnomeCommandV2,
  'renamesticker': SnomeCommandV2,
  'stickername': SnomeCommandV2,
};

/**
 * 🎨 Informações dos comandos de sticker
 */
export const STICKER_COMMANDS_INFO = {
  main: {
    name: 'Sistema de Stickers',
    description: 'Sistema completo de criação e manipulação de stickers',
    commands: [
      { name: '!s', description: 'Criar sticker (texto, imagem, vídeo)' },
      { name: '!s 1', description: 'Sticker circular' },
      { name: '!s 2', description: 'Sticker sem perder proporção' },
      { name: '!s 3', description: 'Sticker redimensionado' },
    ]
  },
  auxiliary: {
    name: 'Comandos Auxiliares',
    description: 'Funcionalidades extras para stickers',
    commands: [
      { name: '!simg', description: 'Converter sticker em imagem' },
      { name: '!ssf', description: 'Sticker sem fundo (IA)' },
      { name: '!autosticker', description: 'Sistema automático' },
    ]
  },
  extras: {
    name: 'Comandos Extras',
    description: 'Funcionalidades avançadas',
    commands: [
      { name: '!emojimix 😀+😍', description: 'Misturar emojis' },
      { name: '!snome Pack, Autor', description: 'Renomear sticker' },
    ]
  }
};

/**
 * 📊 Estatísticas dos comandos
 */
export const STICKER_COMMANDS_STATS = {
  total: STICKER_COMMANDS.length,
  main: 1,
  auxiliary: 3,
  extras: 2,
  aliases: Object.keys(STICKER_COMMANDS_MAP).length
};

/**
 * 🔧 Configurações dos comandos
 */
export const STICKER_COMMANDS_CONFIG = {
  cooldown: 0,                    // Sem cooldown
  permissions: 'member',          // Todos os usuários
  groupOnly: false,               // Funciona em chat privado
  adminRequired: false,           // Não precisa ser admin
  botAdminRequired: false,        // Bot não precisa ser admin
  quality: 90,                    // Qualidade alta
  maxVideoSeconds: 9,             // Máximo 9 segundos
  maxImageSize: '10MB',           // Máximo 10MB
  supportedFormats: ['JPG', 'PNG', 'WEBP', 'MP4', 'GIF'],
  outputFormat: 'WebP',
  outputSize: '512x512',
  features: [
    'Criação de stickers',
    'Múltiplos tipos de processamento',
    'Remoção automática de fundo',
    'Conversão bidirecional',
    'Sistema automático',
    'Mistura de emojis',
    'Personalização de metadados'
  ]
};
