/**
 * 📋 INDEX DOS SCHEMAS ORGANIZADOS - BANCO NOVO
 * 
 * Arquivo central para exportar todos os schemas organizados
 * do banco novo. Facilita a importação e organização.
 */

// Schemas principais
export { User, IUser } from './UserSchema';
export { Group, IGroup } from './GroupSchema';
export { Message, IMessage } from './MessageSchema';
export { Analytics, IAnalytics } from './AnalyticsSchema';

// Tipos auxiliares - comentados temporariamente para debug
// export type UserDocument = IUser;
// export type GroupDocument = IGroup;
// export type MessageDocument = IMessage;
// export type AnalyticsDocument = IAnalytics;

// Enumerações comuns
export const PERSONALITY_TYPES = [
  'padrao', 'amante', 'casada', 'desviada', 'macumbeira', 'cartomante', 
  'astrologa', 'coach_quantica', 'anitta', 'patroa', 'policial', 
  'faria_limer', 'dr_fritz', 'crente', 'nerd', 'tia', 'morty', 
  'fofoqueira', 'cupido', 'dona_do_jogo', 'tim_vendas', 'submissa', 
  'group', 'default', 'sys_light', 'private'
] as const;

export const COMMAND_CATEGORIES = [
  'admin', 'user', 'owner', 'utility', 'entertainment', 
  'music', 'download', 'ai', 'brincadeiras', 'misc', 
  'info', 'general', 'utils'
] as const;

export const MESSAGE_TYPES = [
  'text', 'image', 'video', 'audio', 'document', 'sticker', 
  'location', 'contact', 'reaction', 'system', 'notification',
  'group_invite', 'call', 'poll', 'list', 'button', 'template'
] as const;

export const ANALYTICS_TYPES = [
  'daily', 'weekly', 'monthly', 'yearly', 'custom'
] as const;

export const ANALYTICS_SCOPES = [
  'user', 'group', 'global'
] as const;

export const RETENTION_POLICIES = [
  'short', 'medium', 'long', 'permanent'
] as const;

export const USER_LEVELS = [
  'member', 'admin', 'owner'
] as const;

export const GENDER_TYPES = [
  'masculino', 'feminino', 'outro', 'prefiro_não_dizer'
] as const;

export const RELATIONSHIP_TYPES = [
  'solteiro', 'namorando', 'casado', 'divorciado', 'viúvo', 'prefiro_não_dizer'
] as const;

export const SEXUALITY_TYPES = [
  'heterossexual', 'homossexual', 'bissexual', 'pansexual', 'assexual', 'prefiro_não_dizer'
] as const;

export const SIGN_TYPES = [
  'aries', 'touro', 'gemeos', 'cancer', 'leao', 'virgem', 'libra', 
  'escorpiao', 'sagitario', 'capricornio', 'aquario', 'peixes'
] as const;

export const LANGUAGE_TYPES = [
  'pt-BR', 'en-US', 'es-ES', 'fr-FR'
] as const;

export const TIMEZONE_TYPES = [
  'America/Sao_Paulo', 'America/New_York', 'Europe/London', 'Asia/Tokyo'
] as const;

export const GROUP_CATEGORIES = [
  'general', 'business', 'education', 'entertainment', 'gaming', 'technology', 'other'
] as const;

export const REACTION_TYPES = [
  'positive', 'negative', 'neutral', 'custom'
] as const;

export const SEVERITY_LEVELS = [
  'low', 'medium', 'high', 'critical'
] as const;

// Utilitários de validação
export const isValidJID = (jid: string): boolean => {
  return jid.endsWith('@s.whatsapp.net') || jid.endsWith('@lid') || jid.endsWith('@g.us');
};

export const isValidPhoneNumber = (number: string): boolean => {
  return /^[0-9]+$/.test(number) && number.length >= 10 && number.length <= 15;
};

export const isValidPersonality = (personality: string): boolean => {
  return PERSONALITY_TYPES.includes(personality as any);
};

export const isValidCommandCategory = (category: string): boolean => {
  return COMMAND_CATEGORIES.includes(category as any);
};

export const isValidMessageType = (type: string): boolean => {
  return MESSAGE_TYPES.includes(type as any);
};

export const isValidAnalyticsType = (type: string): boolean => {
  return ANALYTICS_TYPES.includes(type as any);
};

export const isValidAnalyticsScope = (scope: string): boolean => {
  return ANALYTICS_SCOPES.includes(scope as any);
};

// Constantes de configuração
export const DEFAULT_CONFIG = {
  RETENTION_POLICIES: {
    SHORT: 7, // 7 dias
    MEDIUM: 30, // 30 dias
    LONG: 90, // 90 dias
    PERMANENT: -1 // Nunca expira
  },
  ANALYTICS_EXPIRATION: {
    DAILY: 90, // 90 dias
    WEEKLY: 365, // 1 ano
    MONTHLY: 730, // 2 anos
    YEARLY: 1825 // 5 anos
  },
  MAX_VALUES: {
    MESSAGE_LENGTH: 10000,
    BIO_LENGTH: 500,
    GROUP_DESCRIPTION: 5000,
    COMMAND_ARGS: 200,
    MEDIA_SIZE: 100000000, // 100MB
    REACTION_EMOJI: 10,
    USERNAME_LENGTH: 100
  },
  MIN_VALUES: {
    PHONE_LENGTH: 10,
    MESSAGE_ID_LENGTH: 10,
    COMMAND_NAME_LENGTH: 1,
    GROUP_NAME_LENGTH: 1
  }
} as const;

// Interfaces auxiliares
export interface DatabaseStats {
  users: {
    total: number;
    active: number;
    new: number;
  };
  groups: {
    total: number;
    active: number;
    new: number;
  };
  messages: {
    total: number;
    today: number;
    thisWeek: number;
    thisMonth: number;
  };
  analytics: {
    total: number;
    lastGenerated: Date;
    nextGeneration: Date;
  };
}

export interface MigrationStatus {
  source: string;
  target: string;
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  progress: number; // 0-100
  startedAt?: Date;
  completedAt?: Date;
  error?: string;
  recordsProcessed: number;
  recordsTotal: number;
}

export interface SchemaValidation {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

// Funções utilitárias
export const createDatabaseStats = (): DatabaseStats => ({
  users: { total: 0, active: 0, new: 0 },
  groups: { total: 0, active: 0, new: 0 },
  messages: { total: 0, today: 0, thisWeek: 0, thisMonth: 0 },
  analytics: { total: 0, lastGenerated: new Date(), nextGeneration: new Date() }
});

export const createMigrationStatus = (
  source: string, 
  target: string
): MigrationStatus => ({
  source,
  target,
  status: 'pending',
  progress: 0,
  recordsProcessed: 0,
  recordsTotal: 0
});

export const validateSchema = (data: any, schema: any): SchemaValidation => {
  const errors: string[] = [];
  const warnings: string[] = [];
  
  // Implementar validação básica aqui
  // Esta é uma implementação simplificada
  
  return {
    isValid: errors.length === 0,
    errors,
    warnings
  };
};

// Exportação padrão removida para evitar erros de referência circular
// Use as exportações nomeadas acima
