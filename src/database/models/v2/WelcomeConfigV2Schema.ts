/**
 * 👋 SCHEMA DE CONFIGURAÇÕES DE BOAS-VINDAS
 * 
 * Schema específico para armazenar configurações de boas-vindas
 * de forma organizada e eficiente
 */

import { Schema, Document, Model, model } from 'mongoose';

export interface IWelcomeConfig extends Document {
  groupId: string;
  groupName?: string;
  welcomeEnabled: boolean;
  welcomeMessage: string;
  goodbyeEnabled: boolean;
  goodbyeMessages: string[];
  customTags?: {
    [key: string]: string;
  };
  settings: {
    batchProcessing: boolean;
    batchDelay: number;
    maxBatchSize: number;
    blacklistEnabled: boolean;
    blacklistUsers: string[];
    cooldownEnabled: boolean;
    cooldownMinutes: number;
  };
  stats: {
    totalWelcomes: number;
    totalGoodbyes: number;
    lastWelcomeAt?: Date;
    lastGoodbyeAt?: Date;
  };
  createdAt: Date;
  updatedAt: Date;
}

const WelcomeConfigSchema = new Schema<IWelcomeConfig>({
  groupId: { 
    type: String, 
    required: true, 
    unique: true,
    index: true 
  },
  groupName: { 
    type: String, 
    required: false 
  },
  welcomeEnabled: { 
    type: Boolean, 
    default: true 
  },
  welcomeMessage: { 
    type: String, 
    default: '👋 Olá [@usr], BEM-VINDO AO [ndg]! 🎉[br]📝 Apresente-se para a família [ndg]:\n✨ Nome/apelido:\n🎂 Idade:\n🏡 Onde mora:\n🎯 O que mais curte:\n🌈 Sexualidade:\n💞 Relacionamento:\n📩 Privado: ON/OFF[br]📷 Não esqueça da foto com visualização normal![br]⚠️ Não esqueça de ler as regras! ⚠️',
    maxlength: 2000
  },
  goodbyeEnabled: { 
    type: Boolean, 
    default: true 
  },
  goodbyeMessages: [{ 
    type: String, 
    maxlength: 500 
  }],
  customTags: {
    type: Map,
    of: String,
    default: new Map()
  },
  settings: {
    batchProcessing: { type: Boolean, default: true },
    batchDelay: { type: Number, default: 5000 },
    maxBatchSize: { type: Number, default: 10 },
    blacklistEnabled: { type: Boolean, default: false },
    blacklistUsers: [{ type: String }],
    cooldownEnabled: { type: Boolean, default: false },
    cooldownMinutes: { type: Number, default: 5 }
  },
  stats: {
    totalWelcomes: { type: Number, default: 0 },
    totalGoodbyes: { type: Number, default: 0 },
    lastWelcomeAt: { type: Date },
    lastGoodbyeAt: { type: Date }
  }
}, { 
  timestamps: true,
  collection: 'welcome_configs'
});

// Índices para performance
WelcomeConfigSchema.index({ groupId: 1 });
WelcomeConfigSchema.index({ welcomeEnabled: 1 });
WelcomeConfigSchema.index({ goodbyeEnabled: 1 });
WelcomeConfigSchema.index({ 'stats.totalWelcomes': -1 });
WelcomeConfigSchema.index({ createdAt: -1 });

export const WelcomeConfig = model<IWelcomeConfig>('WelcomeConfig', WelcomeConfigSchema);
