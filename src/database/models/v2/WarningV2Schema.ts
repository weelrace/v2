import mongoose, { Schema, Document } from 'mongoose';

/**
 * ⚠️ WARNING V2 - MONGODB ATLAS
 * 
 * Schema otimizado para MongoDB Atlas seguindo as especificações
 * de refatoração. Armazena advertências de usuários em grupos.
 */

export interface IWarningV2 extends Document {
  id: string;                   // ID único da advertência
  groupId: string;              // ID do grupo
  userId: string;               // ID do usuário advertido
  adminId: string;              // ID do administrador que aplicou
  reason: string;               // Motivo da advertência
  timestamp: Date;              // Data/hora da advertência
  
  // Campos adicionais para funcionalidades da Amanda
  warningNumber: number;        // Número sequencial da advertência (1, 2, 3)
  isActive: boolean;            // Se a advertência está ativa
  expiresAt?: Date;             // Data de expiração (opcional)
  severity: string;             // Severidade (low, medium, high, critical)
  
  // Metadados
  metadata: {
    commandUsed?: string;       // Comando que gerou a advertência
    messageId?: string;         // ID da mensagem relacionada
    context?: any;              // Contexto adicional
    personality?: string;       // Personalidade usada
    isAutomatic: boolean;       // Se foi aplicada automaticamente
    previousWarnings?: number;  // Número de advertências anteriores
  };
  
  // Campos de auditoria
  migratedAt: Date;             // Data da migração
  migrationSource: string;      // Fonte dos dados migrados
  
  // Timestamps
  createdAt: Date;
  updatedAt: Date;
}

// Interface para métodos estáticos
export interface IWarningV2Model extends mongoose.Model<IWarningV2> {
  addWarning(groupId: string, userId: string, adminId: string, reason: string, metadata?: any): Promise<IWarningV2 | null>;
  countActiveWarnings(groupId: string, userId: string): Promise<number>;
  getUserWarnings(groupId: string, userId: string): Promise<{
    warnings: IWarningV2[];
    totalCount: number;
    activeCount: number;
  }>;
  clearUserWarnings(groupId: string, userId: string, adminId: string): Promise<boolean>;
  determineSeverity(warningNumber: number): string;
}

const WarningV2Schema = new Schema<IWarningV2>({
  id: {
    type: String,
    required: true,
    unique: true,
    index: true,
    validate: {
      validator: function(v: string) {
        return v.length >= 10 && v.length <= 100;
      },
      message: 'id deve ter entre 10 e 100 caracteres'
    }
  },
  groupId: {
    type: String,
    required: true,
    index: true,
    validate: {
      validator: function(v: string) {
        return v.endsWith('@g.us');
      },
      message: 'groupId deve terminar com @g.us'
    }
  },
  userId: {
    type: String,
    required: true,
    index: true,
    validate: {
      validator: function(v: string) {
        return v.endsWith('@s.whatsapp.net') || v.endsWith('@lid');
      },
      message: 'userId deve ser um JID válido'
    }
  },
  adminId: {
    type: String,
    required: true,
    index: true,
    validate: {
      validator: function(v: string) {
        return v.endsWith('@s.whatsapp.net') || v.endsWith('@lid');
      },
      message: 'adminId deve ser um JID válido'
    }
  },
  reason: {
    type: String,
    required: true,
    maxlength: 500,
    validate: {
      validator: function(v: string) {
        return v.trim().length > 0;
      },
      message: 'reason não pode estar vazio'
    }
  },
  timestamp: {
    type: Date,
    required: true,
    index: true,
    validate: {
      validator: function(v: Date) {
        return v <= new Date() && v >= new Date('2020-01-01');
      },
      message: 'timestamp deve ser uma data válida entre 2020 e agora'
    }
  },
  warningNumber: {
    type: Number,
    required: true,
    min: 1,
    max: 10,
    index: true
  },
  isActive: {
    type: Boolean,
    required: true,
    default: true,
    index: true
  },
  expiresAt: {
    type: Date,
    index: true,
    validate: {
      validator: function(v: Date) {
        return !v || v > new Date();
      },
      message: 'expiresAt deve ser uma data futura'
    }
  },
  severity: {
    type: String,
    required: true,
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium',
    index: true
  },
  
  // Metadados
  metadata: {
    commandUsed: {
      type: String,
      maxlength: 50
    },
    messageId: {
      type: String,
      validate: {
        validator: function(v: string) {
          return !v || (v.length >= 10 && v.length <= 100);
        },
        message: 'messageId deve ter entre 10 e 100 caracteres'
      }
    },
    context: {
      type: Schema.Types.Mixed
    },
    personality: {
      type: String,
      maxlength: 50
    },
    isAutomatic: {
      type: Boolean,
      default: false
    },
    previousWarnings: {
      type: Number,
      min: 0,
      max: 10
    }
  },
  
  // Campos de auditoria
  migratedAt: {
    type: Date,
    required: true,
    default: Date.now,
    index: true
  },
  migrationSource: {
    type: String,
    default: 'manual',
    enum: ['manual', 'auto', 'import']
  }
}, {
  timestamps: true,
  collection: 'warnings_v2'
});

// Índices compostos para otimização
WarningV2Schema.index({ groupId: 1, userId: 1, isActive: 1 });
WarningV2Schema.index({ groupId: 1, timestamp: -1 });
WarningV2Schema.index({ userId: 1, timestamp: -1 });
WarningV2Schema.index({ adminId: 1, timestamp: -1 });
WarningV2Schema.index({ isActive: 1, expiresAt: 1 });

// Métodos estáticos
WarningV2Schema.statics.addWarning = async function(
  groupId: string,
  userId: string,
  adminId: string,
  reason: string,
  metadata?: any
): Promise<IWarningV2 | null> {
  try {
    // Contar advertências ativas do usuário no grupo
    const activeCount = await (this as IWarningV2Model).countActiveWarnings(groupId, userId);
    
    if (activeCount >= 3) {
      throw new Error('Usuário já possui 3 advertências ativas');
    }
    
    // Gerar ID único
    const id = `warn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    // Criar nova advertência
    const warning = new this({
      id,
      groupId,
      userId,
      adminId,
      reason,
      timestamp: new Date(),
      warningNumber: activeCount + 1,
      isActive: true,
      severity: (this as IWarningV2Model).determineSeverity(activeCount + 1),
      metadata: {
        ...metadata,
        isAutomatic: false,
        previousWarnings: activeCount
      }
    });
    
    return await warning.save();
  } catch (error) {
    console.error('[WarningV2] Erro ao adicionar advertência:', error);
    return null;
  }
};

WarningV2Schema.statics.countActiveWarnings = async function(
  groupId: string,
  userId: string
): Promise<number> {
  try {
    return await this.countDocuments({
      groupId,
      userId,
      isActive: true,
      $or: [
        { expiresAt: { $exists: false } },
        { expiresAt: { $gt: new Date() } }
      ]
    });
  } catch (error) {
    console.error('[WarningV2] Erro ao contar advertências ativas:', error);
    return 0;
  }
};

WarningV2Schema.statics.getUserWarnings = async function(
  groupId: string,
  userId: string
): Promise<{
  warnings: IWarningV2[];
  totalCount: number;
  activeCount: number;
}> {
  try {
    const warnings = await this.find({
      groupId,
      userId,
      isActive: true
    }).sort({ timestamp: -1 });
    
    const totalCount = warnings.length;
    const activeCount = await (this as IWarningV2Model).countActiveWarnings(groupId, userId);
    
    return {
      warnings,
      totalCount,
      activeCount
    };
  } catch (error) {
    console.error('[WarningV2] Erro ao buscar advertências do usuário:', error);
    return {
      warnings: [],
      totalCount: 0,
      activeCount: 0
    };
  }
};

WarningV2Schema.statics.clearUserWarnings = async function(
  groupId: string,
  userId: string,
  adminId: string
): Promise<boolean> {
  try {
    const result = await this.updateMany(
      {
        groupId,
        userId,
        isActive: true
      },
      {
        $set: {
          isActive: false,
          'metadata.clearedBy': adminId,
          'metadata.clearedAt': new Date()
        }
      }
    );
    
    return result.modifiedCount > 0;
  } catch (error) {
    console.error('[WarningV2] Erro ao limpar advertências:', error);
    return false;
  }
};

WarningV2Schema.statics.determineSeverity = function(warningNumber: number): string {
  switch (warningNumber) {
    case 1:
      return 'low';
    case 2:
      return 'medium';
    case 3:
      return 'high';
    default:
      return 'critical';
  }
};

export const WarningV2 = mongoose.model<IWarningV2, IWarningV2Model>('WarningV2', WarningV2Schema);
