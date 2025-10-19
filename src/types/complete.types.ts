/**
 * 🎯 TIPOS COMPLETOS - AMANDA BOT V2
 * 
 * Interfaces reais e completas para eliminar TODOS os 'any'
 * Tipagem forte em todo o sistema
 */

// ============================================================================
// 📨 MENSAGENS
// ============================================================================

export interface IMessageData {
  msgId: string;
  from: string;
  content?: string;
  text?: string;
  type: string;
  timestamp: Date;
}

export interface IMessageContext {
  type: 'group' | 'private';
  jid: string;
  remoteJid?: string;
  chatId?: string;
}

export interface IMessageSaveData {
  messageId: string;
  context: IMessageContext;
  content: string;
  type: string;
  senderJid: string;
  senderName: string;
  isFromMe: boolean;
  commandUsed?: ICommandData | null;
  aiContext?: IAIContext | null;
  media?: IMediaData | null;
  mentions?: string[];
  quotedMessage?: IQuotedMessage | null;
}

export interface ICommandData {
  name: string;
  args: string[];
  timestamp: Date;
}

export interface IAIContext {
  personality: string;
  context: string;
  response: string;
}

export interface IQuotedMessage {
  messageId: string;
  content: string;
  sender: string;
}

// ============================================================================
// 🎬 MÍDIA
// ============================================================================

export interface IMediaData {
  type: string;
  url?: string;
  mimetype?: string;
  caption?: string;
  size?: number;
  duration?: number;
}

export interface IProcessedMediaData {
  type: string;
  url: string;
  caption?: string;
  mimetype?: string;
  size?: number;
  duration?: number;
}

export interface IMediaContext {
  messageId: string;
  chatId: string;
  userId: string;
  userName?: string;
  mediaType: string;
}

// ============================================================================
// 👥 GRUPOS E MEMBROS
// ============================================================================

export interface IGroupMemberData {
  groupJid: string;
  userJid: string;
  is_admin?: boolean;
  permissions?: string[];
  roles?: string[];
}

export interface IGroupMemberUpdate {
  is_admin?: boolean;
  permissions?: string[];
  roles?: string[];
  isActive?: boolean;
  leftAt?: Date;
  wasRemoved?: boolean;
}

// ============================================================================
// 🔧 SERVIÇOS E CONTAINER
// ============================================================================

export interface IOptimizedDataService {
  saveGroupMember(memberData: IGroupMemberData): Promise<any>;
  removeGroupMember(groupJid: string, userJid: string): Promise<void>;
  updateGroupMember(groupJid: string, userJid: string, updateData: IGroupMemberUpdate): Promise<void>;
  saveMessage(messageData: IMessageSaveData): Promise<any>;
  getRecentMessages(chatId: string, limit?: number): Promise<IMessageData[]>;
}

// ============================================================================
// 📊 ESTATÍSTICAS
// ============================================================================

export interface IMemberStats {
  totalMessages: number;
  totalCommands: number;
  totalGroups: number;
  lastActivity: Date;
}

export interface IMemberRanking {
  position: number;
  userJid: string;
  messages: number;
  commands: number;
  activityScore: number;
  isAdmin: boolean;
  joinedAt: Date;
  lastActivity: Date;
}

// ============================================================================
// 🎭 CONTEXTO DE MENSAGEM
// ============================================================================

export interface IMessageContextV2 {
  remoteJid: string;
  chatId: string;
  userId: string;
  userName: string;
  isGroup: boolean;
  isAdmin: boolean;
  isOwner: boolean;
}
