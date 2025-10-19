/**
 * 📊 SCHEMA DE MAPEAMENTO LID → JID
 * 
 * Armazena mapeamentos persistentes entre @lid e @s.whatsapp.net
 * Permite cache persistente e histórico de resoluções
 */

import mongoose, { Document, Schema } from 'mongoose';

export interface ILidMapping extends Document {
  lid: string;
  jid: string;
  phoneNumber: string;
  resolvedAt: Date;
  expiresAt: Date;
  resolutionMethod: 'baileys' | 'fallback' | 'manual' | 'cache';
  isActive: boolean;
  metadata?: {
    groupId?: string;
    context?: string;
    confidence?: number;
    lastUsed?: Date;
    usageCount?: number;
  };
  createdAt: Date;
  updatedAt: Date;
}

const LidMappingSchema = new Schema<ILidMapping>({
  lid: {
    type: String,
    required: true,
    unique: true,
    index: true,
    validate: {
      validator: function(v: string) {
        return v.endsWith('@lid');
      },
      message: 'lid deve terminar com @lid'
    }
  },
  jid: {
    type: String,
    required: true,
    index: true,
    validate: {
      validator: function(v: string) {
        return v.endsWith('@s.whatsapp.net');
      },
      message: 'jid deve terminar com @s.whatsapp.net'
    }
  },
  phoneNumber: {
    type: String,
    required: true,
    index: true,
    validate: {
      validator: function(v: string) {
        return /^\d+$/.test(v);
      },
      message: 'phoneNumber deve conter apenas dígitos'
    }
  },
  resolvedAt: {
    type: Date,
    required: true,
    default: Date.now,
    index: true
  },
  expiresAt: {
    type: Date,
    required: true,
    index: true,
    validate: {
      validator: function(v: Date) {
        return v > new Date();
      },
      message: 'expiresAt deve ser uma data futura'
    }
  },
  resolutionMethod: {
    type: String,
    required: true,
    enum: ['baileys', 'fallback', 'manual', 'cache'],
    default: 'baileys'
  },
  isActive: {
    type: Boolean,
    required: true,
    default: true,
    index: true
  },
  metadata: {
    groupId: {
      type: String,
      validate: {
        validator: function(v: string) {
          return !v || v.endsWith('@g.us');
        },
        message: 'groupId deve terminar com @g.us'
      }
    },
    context: {
      type: String,
      maxlength: 100
    },
    confidence: {
      type: Number,
      min: 0,
      max: 1,
      default: 1
    },
    lastUsed: {
      type: Date,
      default: Date.now
    },
    usageCount: {
      type: Number,
      default: 1,
      min: 0
    }
  }
}, {
  timestamps: true,
  collection: 'lid_mappings'
});

// Índices compostos para performance
LidMappingSchema.index({ lid: 1, isActive: 1 });
LidMappingSchema.index({ jid: 1, isActive: 1 });
LidMappingSchema.index({ phoneNumber: 1, isActive: 1 });
LidMappingSchema.index({ expiresAt: 1, isActive: 1 });
LidMappingSchema.index({ 'metadata.groupId': 1, isActive: 1 });

// Middleware para atualizar lastUsed e usageCount
LidMappingSchema.pre('save', function(next) {
  if (this.isModified('metadata.lastUsed')) {
    this.metadata = this.metadata || {};
    this.metadata.lastUsed = new Date();
    this.metadata.usageCount = (this.metadata.usageCount || 0) + 1;
  }
  next();
});

// Método estático para buscar mapeamento ativo
LidMappingSchema.statics.findActiveMapping = function(lid: string) {
  return this.findOne({
    lid,
    isActive: true,
    expiresAt: { $gt: new Date() }
  });
};

// Método estático para buscar por JID
LidMappingSchema.statics.findByJid = function(jid: string) {
  return this.findOne({
    jid,
    isActive: true,
    expiresAt: { $gt: new Date() }
  });
};

// Método estático para buscar por número de telefone
LidMappingSchema.statics.findByPhoneNumber = function(phoneNumber: string) {
  return this.findOne({
    phoneNumber,
    isActive: true,
    expiresAt: { $gt: new Date() }
  });
};

// Método estático para limpar mapeamentos expirados
LidMappingSchema.statics.cleanExpired = function() {
  return this.updateMany(
    { expiresAt: { $lte: new Date() } },
    { isActive: false }
  );
};

// Método estático para obter estatísticas
LidMappingSchema.statics.getStats = function() {
  return this.aggregate([
    {
      $match: { isActive: true }
    },
    {
      $group: {
        _id: null,
        totalMappings: { $sum: 1 },
        byMethod: {
          $push: {
            method: '$resolutionMethod',
            count: 1
          }
        },
        avgConfidence: { $avg: '$metadata.confidence' },
        totalUsage: { $sum: '$metadata.usageCount' }
      }
    }
  ]);
};

export const LidMapping = mongoose.model<ILidMapping>('LidMapping', LidMappingSchema);
export default LidMapping;
