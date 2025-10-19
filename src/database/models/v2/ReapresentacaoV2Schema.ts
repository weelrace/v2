/**
 * 🔄 SCHEMA DE REAPRESENTAÇÕES
 * 
 * Schema para armazenar reapresentações de usuários
 */

import { Schema, Document, Model, model } from 'mongoose';

export interface IReapresentacaoV2 extends Document {
  userId: string;
  userName?: string;
  groupId: string;
  groupName?: string;
  presentationText: string;
  presentationData: {
    name?: string;
    age?: number;
    location?: string;
    interests?: string[];
    sexuality?: string;
    relationship?: string;
    privacy?: string;
    photo?: string;
  };
  isApproved: boolean;
  approvedBy?: string;
  approvedAt?: Date;
  rejectionReason?: string;
  presentationCount: number;
  lastPresentationAt: Date;
  metadata?: {
    deviceType?: string;
    platform?: string;
    ipAddress?: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

const ReapresentacaoV2Schema = new Schema<IReapresentacaoV2>({
  userId: { 
    type: String, 
    required: true,
    index: true 
  },
  userName: { 
    type: String, 
    required: false 
  },
  groupId: { 
    type: String, 
    required: true,
    index: true 
  },
  groupName: { 
    type: String, 
    required: false 
  },
  presentationText: { 
    type: String, 
    required: true,
    maxlength: 2000
  },
  presentationData: {
    name: { type: String, maxlength: 100 },
    age: { type: Number, min: 1, max: 120 },
    location: { type: String, maxlength: 200 },
    interests: [{ type: String, maxlength: 100 }],
    sexuality: { type: String, maxlength: 50 },
    relationship: { type: String, maxlength: 50 },
    privacy: { type: String, enum: ['ON', 'OFF'] },
    photo: { type: String, maxlength: 500 }
  },
  isApproved: { 
    type: Boolean, 
    default: false,
    index: true 
  },
  approvedBy: { 
    type: String, 
    required: false 
  },
  approvedAt: { 
    type: Date, 
    required: false 
  },
  rejectionReason: { 
    type: String, 
    required: false,
    maxlength: 500
  },
  presentationCount: { 
    type: Number, 
    default: 1,
    min: 1
  },
  lastPresentationAt: { 
    type: Date, 
    default: Date.now,
    index: true 
  },
  metadata: {
    deviceType: { type: String },
    platform: { type: String },
    ipAddress: { type: String }
  }
}, { 
  timestamps: true,
  collection: 'reapresentacoes_v2'
});

// Índices para performance
ReapresentacaoV2Schema.index({ userId: 1, groupId: 1 }, { unique: true });
ReapresentacaoV2Schema.index({ groupId: 1, isApproved: 1 });
ReapresentacaoV2Schema.index({ isApproved: 1, createdAt: -1 });
ReapresentacaoV2Schema.index({ lastPresentationAt: -1 });
ReapresentacaoV2Schema.index({ presentationCount: -1 });

export const ReapresentacaoV2 = model<IReapresentacaoV2>('ReapresentacaoV2', ReapresentacaoV2Schema);