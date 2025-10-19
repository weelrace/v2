/**
 * 📝 TIPOS DE MENSAGEM - AMANDA BOT V2
 * 
 * Interfaces bem definidas para substituir 'any' e manter tipagem forte
 */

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

export interface IMediaData {
  type: string;
  url?: string;
  mimetype?: string;
  caption?: string;
}

export interface IProcessedMediaData {
  type: string;
  url: string;
  caption?: string;
  mimetype?: string;
}

export interface IMediaContext {
  messageId: string;
  chatId: string;
  userId: string;
  userName?: string;
  mediaType: string;
}

export interface IGroupMemberData {
  groupJid: string;
  userJid: string;
  is_admin?: boolean;
  permissions?: string[];
  roles?: string[];
}

export interface IMessageSaveData {
  messageId: string;
  context: IMessageContext;
  content: string;
  type: string;
  senderJid: string;
  senderName: string;
  isFromMe: boolean;
  commandUsed?: any;
  aiContext?: any;
  media?: IMediaData;
  mentions?: string[];
  quotedMessage?: any;
}
