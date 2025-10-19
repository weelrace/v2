/**
 * 📦 MODELOS V2 - MONGODB ATLAS
 * 
 * Exporta todos os modelos V2 para MongoDB Atlas seguindo as especificações
 * de refatoração. Cada modelo representa uma collection específica.
 */

// Constantes para nomes das collections (definidas primeiro)
export const COLLECTION_NAMES = {
  GROUPS: 'groups_v2',
  GROUPS_UNIFIED: 'groups_unified',
  MEMBERS: 'members_v2',
  MESSAGES: 'messages_v2',
  COMMAND_LOGS: 'commandlogs_v2',
  STATS_DAILY: 'statsdailies_v2',
  REACTIONS: 'reactions_v2',
  WARNINGS: 'warnings_v2',
  WELCOME_CONFIGS: 'welcome_configs',
  REAPRESENTACOES: 'reapresentacoes_v2',
  EVENTS: 'events_v2'
} as const;

// Modelos principais V2
export { GroupUnified, IGroupUnified } from './GroupUnifiedSchema';
export { GroupV2, IGroupV2 } from './GroupV2Schema';
export { MemberV2, IMemberV2 } from './MemberV2Schema';
export { MessageV2, IMessageV2 } from './MessageV2Schema';
export { CommandLogV2, ICommandLogV2 } from './CommandLogV2Schema';
export { StatsDailyV2, IStatsDailyV2 } from './StatsDailyV2Schema';
export { ReactionV2, IReactionV2 } from './ReactionV2Schema';
export { WarningV2, IWarningV2 } from './WarningV2Schema';
export { WelcomeConfig, IWelcomeConfig } from './WelcomeConfigV2Schema';
export { ReapresentacaoV2, IReapresentacaoV2 } from './ReapresentacaoV2Schema';
export { EventV2, IEventV2 } from './EventV2Schema';

// Re-exportação para compatibilidade
export {
  GroupV2 as GroupV2Model
} from './GroupV2Schema';
export {
  MemberV2 as MemberV2Model
} from './MemberV2Schema';
export {
  MessageV2 as MessageV2Model
} from './MessageV2Schema';
export {
  CommandLogV2 as CommandLogV2Model
} from './CommandLogV2Schema';
export {
  StatsDailyV2 as StatsDailyV2Model
} from './StatsDailyV2Schema';
export {
  ReactionV2 as ReactionV2Model
} from './ReactionV2Schema';
export {
  WarningV2 as WarningV2Model
} from './WarningV2Schema';
export {
  WelcomeConfig as WelcomeConfigModel
} from './WelcomeConfigV2Schema';
export {
  ReapresentacaoV2 as ReapresentacaoV2Model
} from './ReapresentacaoV2Schema';
export {
  EventV2 as EventV2Model
} from './EventV2Schema';

// Constantes para tipos de dados
export const DATA_TYPES = {
  MESSAGE_TYPES: [
    'text', 'image', 'video', 'audio', 'document', 'sticker', 
    'location', 'contact', 'reaction', 'system', 'notification',
    'group_invite', 'call', 'poll', 'list', 'button'
  ],
  PERSONALITIES: [
    'padrao', 'amante', 'casada', 'desviada', 'macumbeira', 'cartomante', 
    'astrologa', 'coach_quantica', 'anitta', 'patroa', 'policial', 
    'faria_limer', 'dr_fritz', 'crente', 'nerd', 'tia', 'morty', 
    'fofoqueira', 'cupido', 'dona_do_jogo', 'tim_vendas', 'submissa', 
    'group', 'default', 'sys_light', 'private'
  ],
  COMMAND_CATEGORIES: [
    'admin', 'user', 'owner', 'utility', 'entertainment', 
    'music', 'download', 'ai', 'brincadeiras', 'misc', 
    'info', 'general', 'utils'
  ],
  REACTION_TYPES: ['positive', 'negative', 'neutral', 'custom'],
  RETENTION_POLICIES: ['short', 'medium', 'long', 'permanent'],
  USER_LEVELS: ['member', 'admin', 'owner'],
  MIGRATION_SOURCES: ['manual', 'auto', 'import']
} as const;

// Funções auxiliares para validação
export const ValidationHelpers = {
  isValidJID: (jid: string): boolean => {
    return jid.endsWith('@s.whatsapp.net') || jid.endsWith('@lid') || jid.endsWith('@g.us');
  },
  
  isValidGroupJID: (jid: string): boolean => {
    return jid.endsWith('@g.us');
  },
  
  isValidUserJID: (jid: string): boolean => {
    return jid.endsWith('@s.whatsapp.net') || jid.endsWith('@lid');
  },
  
  isValidDate: (date: string): boolean => {
    return /^\d{4}-\d{2}-\d{2}$/.test(date);
  },
  
  isValidCommandName: (command: string): boolean => {
    return /^[a-zA-Z0-9_]+$/.test(command);
  },
  
  isValidEmoji: (emoji: string): boolean => {
    return emoji.length > 0 && emoji.length <= 10;
  },
  
  isValidMessageId: (msgId: string): boolean => {
    return msgId.length >= 10 && msgId.length <= 100;
  }
};

// Funções auxiliares para formatação
export const FormatHelpers = {
  formatDate: (date: Date): string => {
    return date.toISOString().split('T')[0];
  },
  
  formatJID: (jid: string): string => {
    return jid.split('@')[0];
  },
  
  formatPhoneNumber: (number: string): string => {
    if (number.length === 13 && number.startsWith('55')) {
      return `+55 ${number.substring(2, 4)} ${number.substring(4, 9)}-${number.substring(9)}`;
    } else if (number.length === 12 && number.startsWith('55')) {
      return `+55 ${number.substring(2, 4)} ${number.substring(4, 8)}-${number.substring(8)}`;
    }
    return `+${number}`;
  },
  
  generateReactionId: (reactorId: string, toMsgId: string, emoji: string): string => {
    return `${reactorId}_${toMsgId}_${emoji}_${Date.now()}`;
  },
  
  generateMessageId: (): string => {
    return `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
};

// Funções auxiliares para consultas
export const QueryHelpers = {
  buildDateRange: (startDate?: string, endDate?: string) => {
    const filter: any = {};
    if (startDate || endDate) {
      filter.date = {};
      if (startDate) filter.date.$gte = startDate;
      if (endDate) filter.date.$lte = endDate;
    }
    return filter;
  },
  
  buildTimestampRange: (startDate?: Date, endDate?: Date) => {
    const filter: any = {};
    if (startDate || endDate) {
      filter.timestamp = {};
      if (startDate) filter.timestamp.$gte = startDate;
      if (endDate) filter.timestamp.$lte = endDate;
    }
    return filter;
  },
  
  buildGroupFilter: (groupId?: string) => {
    return groupId ? { groupId } : {};
  },
  
  buildUserFilter: (userId?: string) => {
    return userId ? { userId } : {};
  },
  
  buildActiveFilter: (isActive: boolean = true) => {
    return { isActive };
  }
};

// Configurações padrão para os modelos
export const DEFAULT_CONFIGS = {
  GROUP: {
    settings: {
      whoCanSendMessages: 'everyone',
      whoCanChangeInfo: 'admins',
      whoCanAddMembers: 'admins',
      whoCanRemoveMembers: 'admins',
      whoCanPromoteMembers: 'admins',
      whoCanDemoteMembers: 'admins',
      whoCanEditGroupInfo: 'admins',
      whoCanDeleteMessages: 'admins',
      whoCanPinMessages: 'admins',
      whoCanInviteViaLink: 'admins',
      aiEnabled: true,
      welcomeEnabled: true,
      goodbyeEnabled: true,
      antilinkEnabled: false,
      antifakeEnabled: false,
      antifloodEnabled: false,
      autoReplyEnabled: false,
      anonimatoEnabled: false,
      autostickerEnabled: false,
      revealDeletedEnabled: false,
      activePersonality: 'padrao',
      disabledCommands: [],
      blacklist: [],
      wordFilter: [],
      antifloodConfig: {
        maxMessages: 5,
        intervalSeconds: 60
      },
      autoReplyConfig: [],
      welcomeConfig: {
        message: 'Bem-vindo ao grupo!',
        enabled: true
      },
      goodbyeConfig: {
        message: 'Até logo!',
        enabled: true
      },
      antifakeConfig: {
        exceptions: {
          prefixes: [],
          numbers: []
        }
      },
      antilinkConfig: {
        exceptions: []
      },
      anonimatoConfig: {
        cooldownMinutes: 5
      }
    }
  },
  
  MEMBER: {
    preferences: {
      language: 'pt-BR',
      timezone: 'America/Sao_Paulo',
      notifications: true,
      privacy: {
        showLastSeen: true,
        showProfilePic: true,
        showStatus: true
      }
    }
  },
  
  MESSAGE: {
    context: {
      isReply: false,
      isForwarded: false,
      hasMedia: false,
      isGroupMessage: false,
      isPrivateMessage: false,
      isSticker: false,
      isLocation: false,
      isContact: false,
      isSystemMessage: false
    },
    retentionPolicy: 'medium'
  },
  
  COMMAND_LOG: {
    success: true,
    executionTime: 0,
    isFromGroup: false,
    isFromPrivate: false,
    userLevel: 'member',
    botLevel: 'member'
  },
  
  STATS_DAILY: {
    messagesSent: 0,
    mediaSent: 0,
    reactionsReceived: 0,
    reactionsGiven: 0,
    commandsExecuted: 0,
    aiResponses: 0,
    stickersSent: 0,
    imagesSent: 0,
    videosSent: 0,
    audiosSent: 0,
    documentsSent: 0,
    locationsSent: 0,
    contactsSent: 0,
    engagement: {
      totalInteractions: 0,
      uniqueInteractors: 0,
      averageResponseTime: 0,
      peakActivityHour: 0
    }
  },
  
  REACTION: {
    reactionType: 'custom',
    isRemoved: false,
    context: {
      isReply: false,
      isForwarded: false,
      hasMedia: false,
      isFromBot: false,
      isCommand: false
    }
  }
} as const;

