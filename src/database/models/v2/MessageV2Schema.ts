import mongoose, { Schema, Document } from 'mongoose';

export interface IMessageV2 extends Document {
  msgId: string;
  from: string;
  to: string;
  type: string;
  text: string;
  timestamp: Date;
  isFromMe: boolean;
  raw: any;
  isCommand: boolean;
  commandName: string;
  personality: string;
  processingTime: number;
  context: {
    isReply: boolean;
    replyToMsgId: string;
    isForwarded: boolean;
    forwardedFrom: string;
    isBroadcast: boolean;
    broadcastId: string;
    isPrivateMessage: boolean;
    hasMedia: boolean;
    mediaType: string;
    isLocation: boolean;
    isContact: boolean;
    isSystemMessage: boolean;
  };
  migratedAt: Date;
  migrationSource: string;
  isMigrated: boolean;
  retentionPolicy: string;
}

const MessageV2Schema = new Schema<IMessageV2>({
  msgId: {
    type: String,
    required: true,
    unique: true
  },
  from: {
    type: String,
    required: true,
    trim: true
  },
  to: {
    type: String,
    required: true,
    trim: true
  },
  type: {
    type: String,
    required: true,
    enum: [
      'text', 'image', 'video', 'audio', 'document', 'sticker', 
      'location', 'contact', 'group_invite', 'call', 'poll', 'list', 'button',
      'unknown' // 🔧 CORREÇÃO: Adicionar 'unknown' como tipo válido
    ]
  },
  text: {
    type: String,
    trim: true,
    maxlength: 4096
  },
  timestamp: {
    type: Date,
    required: true,
    default: Date.now
  },
  isFromMe: {
    type: Boolean,
    default: false
  },
  raw: {
    type: Schema.Types.Mixed,
    default: {}
  },
  isCommand: {
    type: Boolean,
    default: false
  },
  commandName: {
    type: String,
    trim: true,
    maxlength: 50
  },
  personality: {
    type: String,
    enum: [
      'padrao', 'divertida', 'romantica', 'misteriosa', 
      'sarcastica', 'fofa', 'inteligente', 'brincalhona',
      'group', 'default', 'sys_light', 'private'
    ],
    default: 'default'
  },
  processingTime: {
    type: Number,
    default: 0,
    min: 0
  },
  context: {
    isReply: {
      type: Boolean,
      default: false
    },
    replyToMsgId: {
      type: String,
      trim: true,
      validate: {
        validator: function(v: string) {
          return !v || v.length > 0;
        },
        message: 'ReplyToMsgId não pode ser vazio se fornecido'
      }
    },
    isForwarded: {
      type: Boolean,
      default: false
    },
    forwardedFrom: {
      type: String,
      trim: true
    },
    isBroadcast: {
      type: Boolean,
      default: false
    },
    broadcastId: {
      type: String,
      trim: true
    },
    isPrivateMessage: {
      type: Boolean,
      default: false
    },
    hasMedia: {
      type: Boolean,
      default: false
    },
    mediaType: {
      type: String,
      enum: ['image', 'video', 'audio', 'document', 'sticker']
    },
    isLocation: {
      type: Boolean,
      default: false
    },
    isContact: {
      type: Boolean,
      default: false
    },
    isSystemMessage: {
      type: Boolean,
      default: false
    }
  },
  migratedAt: {
    type: Date,
    required: true,
    default: Date.now
  },
  migrationSource: {
    type: String,
    default: 'v2'
  },
  isMigrated: {
    type: Boolean,
    default: false
  },
  retentionPolicy: {
    type: String,
    enum: ['short', 'medium', 'long', 'permanent'],
    default: 'medium'
  }
}, {
  timestamps: true,
  collection: 'messages_v2'
});

// Índices
MessageV2Schema.index({ msgId: 1 });
MessageV2Schema.index({ from: 1 });
MessageV2Schema.index({ to: 1 });
MessageV2Schema.index({ type: 1 });
MessageV2Schema.index({ timestamp: 1 });
MessageV2Schema.index({ isFromMe: 1 });
MessageV2Schema.index({ isCommand: 1 });
MessageV2Schema.index({ commandName: 1 });
MessageV2Schema.index({ personality: 1 });
MessageV2Schema.index({ 'context.isReply': 1 });
MessageV2Schema.index({ 'context.replyToMsgId': 1 });
MessageV2Schema.index({ 'context.isForwarded': 1 });
MessageV2Schema.index({ 'context.isBroadcast': 1 });
MessageV2Schema.index({ 'context.isPrivateMessage': 1 });
MessageV2Schema.index({ 'context.hasMedia': 1 });
MessageV2Schema.index({ 'context.mediaType': 1 });
MessageV2Schema.index({ 'context.isLocation': 1 });
MessageV2Schema.index({ 'context.isContact': 1 });
MessageV2Schema.index({ 'context.isSystemMessage': 1 });
MessageV2Schema.index({ migratedAt: 1 });
MessageV2Schema.index({ isMigrated: 1 });
MessageV2Schema.index({ retentionPolicy: 1 });

export const MessageV2 = mongoose.model<IMessageV2>('MessageV2', MessageV2Schema);