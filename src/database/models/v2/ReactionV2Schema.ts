/**
 * 😊 SCHEMA DE REAÇÕES
 * 
 * Schema para armazenar reações às mensagens
 */

import { Schema, Document, Model, model } from 'mongoose';

export interface IReactionV2 extends Document {
  messageId: string;
  groupId: string;
  userId: string;
  userName?: string;
  reaction: string;
  messageText?: string;
  messageAuthor?: string;
  messageAuthorId?: string;
  timestamp: Date;
  isPositive: boolean;
  metadata?: {
    deviceType?: string;
    platform?: string;
    reactionCount?: number;
  };
  createdAt: Date;
  updatedAt: Date;
}

const ReactionV2Schema = new Schema<IReactionV2>({
  messageId: { 
    type: String, 
    required: true,
    index: true 
  },
  groupId: { 
    type: String, 
    required: true,
    index: true 
  },
  userId: { 
    type: String, 
    required: true,
    index: true 
  },
  userName: { 
    type: String, 
    required: false 
  },
  reaction: { 
    type: String, 
    required: true,
    maxlength: 10
  },
  messageText: { 
    type: String, 
    required: false,
    maxlength: 1000
  },
  messageAuthor: { 
    type: String, 
    required: false 
  },
  messageAuthorId: { 
    type: String, 
    required: false 
  },
  timestamp: { 
    type: Date, 
    default: Date.now,
    index: true 
  },
  isPositive: { 
    type: Boolean, 
    default: true 
  },
  metadata: {
    deviceType: { type: String },
    platform: { type: String },
    reactionCount: { type: Number, default: 1 }
  }
}, { 
  timestamps: true,
  collection: 'reactions_v2'
});

// Índices para performance
ReactionV2Schema.index({ messageId: 1, userId: 1 }, { unique: true });
ReactionV2Schema.index({ groupId: 1, timestamp: -1 });
ReactionV2Schema.index({ userId: 1, timestamp: -1 });
ReactionV2Schema.index({ reaction: 1 });
ReactionV2Schema.index({ isPositive: 1 });

export const ReactionV2 = model<IReactionV2>('ReactionV2', ReactionV2Schema);