import mongoose, { Schema, Document } from 'mongoose';

/**
 * 📝 COMMAND LOG V2 - MONGODB ATLAS
 * 
 * Schema otimizado para MongoDB Atlas seguindo as especificações
 * de refatoração. Armazena logs de execução de comandos.
 */

export interface ICommandLogV2 extends Document {
  command: string;              // Nome do comando usado
  invoker: string;              // Quem chamou
  groupId?: string;             // Em qual grupo foi usado
  args: string[];               // Argumentos do comando
  result: any;                  // Resultado do comando (pode ser JSON)
  timestamp: Date;              // Quando foi executado
  
  // Campos adicionais para funcionalidades da Amanda
  category: string;             // Categoria do comando
  success: boolean;             // Se foi executado com sucesso
  executionTime: number;        // Tempo de execução em ms
  errorMessage?: string;        // Mensagem de erro (se houver)
  personality?: string;         // Personalidade usada
  isFromGroup: boolean;         // Se foi executado em grupo
  isFromPrivate: boolean;       // Se foi executado em privado
  userLevel: string;            // Nível do usuário (member, admin, owner)
  botLevel: string;             // Nível do bot (member, admin, owner)
  
  // Contexto da execução
  context: {
    messageId: string;          // ID da mensagem que disparou o comando
    quotedMessageId?: string;   // ID da mensagem citada (se houver)
    hasMedia: boolean;          // Se a mensagem tinha mídia
    mediaType?: string;         // Tipo da mídia
    mentions: string[];         // Usuários mencionados
    isReply: boolean;           // Se foi uma resposta
    isForwarded: boolean;       // Se foi encaminhada
    userAgent?: string;         // User agent (se disponível)
    ipAddress?: string;         // IP (se disponível)
  };
  
  // Campos de auditoria
  migratedAt: Date;             // Data da migração
  migrationSource: string;      // Fonte dos dados migrados
  isArchived: boolean;          // Se está arquivado
  
  // Timestamps
  createdAt: Date;
  updatedAt: Date;
}

const CommandLogV2Schema = new Schema<ICommandLogV2>({
  command: {
    type: String,
    required: true,
    index: true,
    maxlength: 50,
    validate: {
      validator: function(v: string) {
        return /^[a-zA-Z0-9_]+$/.test(v);
      },
      message: 'command deve conter apenas letras, números e underscore'
    }
  },
  invoker: {
    type: String,
    required: true,
    index: true,
    validate: {
      validator: function(v: string) {
        return v.endsWith('@s.whatsapp.net') || v.endsWith('@lid');
      },
      message: 'invoker deve ser um JID válido'
    }
  },
  groupId: {
    type: String,
    index: true,
    validate: {
      validator: function(v: string) {
        return !v || v.endsWith('@g.us');
      },
      message: 'groupId deve terminar com @g.us'
    }
  },
  args: [{
    type: String,
    maxlength: 200
  }],
  result: {
    type: Schema.Types.Mixed,
    default: {}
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
  
  // Campos adicionais para funcionalidades da Amanda
  category: {
    type: String,
    required: true,
    enum: [
      'admin', 'user', 'owner', 'utility', 'entertainment', 
      'music', 'download', 'ai', 'brincadeiras', 'misc', 
      'info', 'general', 'utils'
    ],
    index: true
  },
  success: {
    type: Boolean,
    required: true,
    index: true
  },
  executionTime: {
    type: Number,
    required: true,
    min: 0,
    max: 30000,
    validate: {
      validator: function(v: number) {
        return v >= 0 && v <= 30000;
      },
      message: 'executionTime deve ser entre 0 e 30000ms'
    }
  },
  errorMessage: {
    type: String,
    maxlength: 1000
  },
  personality: {
    type: String,
    enum: [
      'padrao', 'amante', 'casada', 'desviada', 'macumbeira', 'cartomante', 
      'astrologa', 'coach_quantica', 'anitta', 'patroa', 'policial', 
      'faria_limer', 'dr_fritz', 'crente', 'nerd', 'tia', 'morty', 
      'fofoqueira', 'cupido', 'dona_do_jogo', 'tim_vendas', 'submissa', 
      'group', 'default', 'sys_light', 'private'
    ],
    index: true
  },
  isFromGroup: {
    type: Boolean,
    default: false,
    index: true
  },
  isFromPrivate: {
    type: Boolean,
    default: false,
    index: true
  },
  userLevel: {
    type: String,
    enum: ['member', 'admin', 'owner'],
    default: 'member',
    index: true
  },
  botLevel: {
    type: String,
    enum: ['member', 'admin', 'owner'],
    default: 'member',
    index: true
  },
  
  // Contexto da execução
  context: {
    messageId: {
      type: String,
      required: true,
      index: true,
      validate: {
        validator: function(v: string) {
          return v.length >= 10 && v.length <= 100;
        },
        message: 'messageId deve ter entre 10 e 100 caracteres'
      }
    },
    quotedMessageId: {
      type: String,
      index: true,
      validate: {
        validator: function(v: string) {
          return !v || (v.length >= 10 && v.length <= 100);
        },
        message: 'quotedMessageId deve ter entre 10 e 100 caracteres'
      }
    },
    hasMedia: {
      type: Boolean,
      default: false,
      index: true
    },
    mediaType: {
      type: String,
      enum: ['image', 'video', 'audio', 'document', 'sticker', 'location', 'contact']
    },
    mentions: [{
      type: String,
      validate: {
        validator: function(v: string) {
          return v.endsWith('@s.whatsapp.net') || v.endsWith('@lid');
        },
        message: 'mentions deve conter JIDs válidos'
      }
    }],
    isReply: {
      type: Boolean,
      default: false,
      index: true
    },
    isForwarded: {
      type: Boolean,
      default: false,
      index: true
    },
    userAgent: {
      type: String,
      maxlength: 500
    },
    ipAddress: {
      type: String,
      maxlength: 45,
      validate: {
        validator: function(v: string) {
          return !v || /^(?:[0-9]{1,3}\.){3}[0-9]{1,3}$/.test(v) || /^[0-9a-fA-F:]+$/.test(v);
        },
        message: 'ipAddress deve ser um endereço IP válido'
      }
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
  },
  isArchived: {
    type: Boolean,
    default: false,
    index: true
  }
}, {
  timestamps: true,
  collection: 'commandlogs_v2'
});

// Índices otimizados
CommandLogV2Schema.index({ command: 1, timestamp: -1 });
CommandLogV2Schema.index({ invoker: 1, timestamp: -1 });
CommandLogV2Schema.index({ groupId: 1, timestamp: -1 });
CommandLogV2Schema.index({ timestamp: -1 });
CommandLogV2Schema.index({ category: 1, timestamp: -1 });
CommandLogV2Schema.index({ success: 1, timestamp: -1 });
CommandLogV2Schema.index({ executionTime: -1 });
CommandLogV2Schema.index({ personality: 1, timestamp: -1 });
CommandLogV2Schema.index({ isFromGroup: 1, timestamp: -1 });
CommandLogV2Schema.index({ isFromPrivate: 1, timestamp: -1 });
CommandLogV2Schema.index({ userLevel: 1, timestamp: -1 });
CommandLogV2Schema.index({ botLevel: 1, timestamp: -1 });
CommandLogV2Schema.index({ 'context.messageId': 1 });
CommandLogV2Schema.index({ 'context.quotedMessageId': 1 });
CommandLogV2Schema.index({ 'context.hasMedia': 1, timestamp: -1 });
CommandLogV2Schema.index({ 'context.isReply': 1, timestamp: -1 });
CommandLogV2Schema.index({ 'context.isForwarded': 1, timestamp: -1 });
CommandLogV2Schema.index({ migratedAt: 1 });
CommandLogV2Schema.index({ isArchived: 1, timestamp: -1 });
CommandLogV2Schema.index({ createdAt: -1 });
CommandLogV2Schema.index({ updatedAt: -1 });

// Índices compostos para consultas frequentes
CommandLogV2Schema.index({ 
  command: 1, 
  success: 1, 
  timestamp: -1 
});

CommandLogV2Schema.index({ 
  groupId: 1, 
  category: 1, 
  timestamp: -1 
});

CommandLogV2Schema.index({ 
  invoker: 1, 
  category: 1, 
  timestamp: -1 
});

CommandLogV2Schema.index({ 
  personality: 1, 
  category: 1, 
  timestamp: -1 
});

CommandLogV2Schema.index({ 
  isFromGroup: 1, 
  category: 1, 
  timestamp: -1 
});

CommandLogV2Schema.index({ 
  userLevel: 1, 
  botLevel: 1, 
  timestamp: -1 
});

// Middleware para validação
CommandLogV2Schema.pre('save', function(next) {
  // Determinar se é de grupo ou privado
  if (this.groupId) {
    this.isFromGroup = true;
    this.isFromPrivate = false;
  } else {
    this.isFromGroup = false;
    this.isFromPrivate = true;
  }
  
  // Determinar se é resposta
  this.context.isReply = !!(this.context.quotedMessageId);
  
  next();
});

// Métodos estáticos
CommandLogV2Schema.statics.findByCommand = function(command: string, limit: number = 100) {
  return this.find({ command })
    .sort({ timestamp: -1 })
    .limit(limit);
};

CommandLogV2Schema.statics.findByUser = function(invoker: string, limit: number = 100) {
  return this.find({ invoker })
    .sort({ timestamp: -1 })
    .limit(limit);
};

CommandLogV2Schema.statics.findByGroup = function(groupId: string, limit: number = 100) {
  return this.find({ groupId })
    .sort({ timestamp: -1 })
    .limit(limit);
};

CommandLogV2Schema.statics.findByCategory = function(category: string, limit: number = 100) {
  return this.find({ category })
    .sort({ timestamp: -1 })
    .limit(limit);
};

CommandLogV2Schema.statics.findSuccessful = function(limit: number = 100) {
  return this.find({ success: true })
    .sort({ timestamp: -1 })
    .limit(limit);
};

CommandLogV2Schema.statics.findFailed = function(limit: number = 100) {
  return this.find({ success: false })
    .sort({ timestamp: -1 })
    .limit(limit);
};

CommandLogV2Schema.statics.findByPersonality = function(personality: string, limit: number = 100) {
  return this.find({ personality })
    .sort({ timestamp: -1 })
    .limit(limit);
};

CommandLogV2Schema.statics.findSlowCommands = function(minTime: number = 1000, limit: number = 100) {
  return this.find({ executionTime: { $gte: minTime } })
    .sort({ executionTime: -1 })
    .limit(limit);
};

CommandLogV2Schema.statics.getCommandStats = function(command?: string, groupId?: string, startDate?: Date, endDate?: Date) {
  const match: any = {};
  if (command) match.command = command;
  if (groupId) match.groupId = groupId;
  if (startDate || endDate) {
    match.timestamp = {};
    if (startDate) match.timestamp.$gte = startDate;
    if (endDate) match.timestamp.$lte = endDate;
  }

  return this.aggregate([
    { $match: match },
    {
      $group: {
        _id: '$command',
        totalExecutions: { $sum: 1 },
        successfulExecutions: { $sum: { $cond: ['$success', 1, 0] } },
        failedExecutions: { $sum: { $cond: ['$success', 0, 1] } },
        averageExecutionTime: { $avg: '$executionTime' },
        minExecutionTime: { $min: '$executionTime' },
        maxExecutionTime: { $max: '$executionTime' },
        uniqueUsers: { $addToSet: '$invoker' },
        uniqueGroups: { $addToSet: '$groupId' },
        lastUsed: { $max: '$timestamp' },
        firstUsed: { $min: '$timestamp' }
      }
    },
    {
      $project: {
        command: '$_id',
        totalExecutions: 1,
        successfulExecutions: 1,
        failedExecutions: 1,
        successRate: { $multiply: [{ $divide: ['$successfulExecutions', '$totalExecutions'] }, 100] },
        averageExecutionTime: { $round: ['$averageExecutionTime', 2] },
        minExecutionTime: 1,
        maxExecutionTime: 1,
        uniqueUsersCount: { $size: '$uniqueUsers' },
        uniqueGroupsCount: { $size: { $filter: { input: '$uniqueGroups', cond: { $ne: ['$$this', null] } } } },
        lastUsed: 1,
        firstUsed: 1
      }
    },
    { $sort: { totalExecutions: -1 } }
  ]);
};

CommandLogV2Schema.statics.getUserStats = function(invoker: string, startDate?: Date, endDate?: Date) {
  const match: any = { invoker };
  if (startDate || endDate) {
    match.timestamp = {};
    if (startDate) match.timestamp.$gte = startDate;
    if (endDate) match.timestamp.$lte = endDate;
  }

  return this.aggregate([
    { $match: match },
    {
      $group: {
        _id: null,
        totalCommands: { $sum: 1 },
        successfulCommands: { $sum: { $cond: ['$success', 1, 0] } },
        failedCommands: { $sum: { $cond: ['$success', 0, 1] } },
        averageExecutionTime: { $avg: '$executionTime' },
        uniqueCommands: { $addToSet: '$command' },
        uniqueGroups: { $addToSet: '$groupId' },
        lastCommand: { $max: '$timestamp' },
        firstCommand: { $min: '$timestamp' }
      }
    },
    {
      $project: {
        totalCommands: 1,
        successfulCommands: 1,
        failedCommands: 1,
        successRate: { $multiply: [{ $divide: ['$successfulCommands', '$totalCommands'] }, 100] },
        averageExecutionTime: { $round: ['$averageExecutionTime', 2] },
        uniqueCommandsCount: { $size: '$uniqueCommands' },
        uniqueGroupsCount: { $size: { $filter: { input: '$uniqueGroups', cond: { $ne: ['$$this', null] } } } },
        lastCommand: 1,
        firstCommand: 1
      }
    }
  ]);
};

// Métodos de instância
CommandLogV2Schema.methods.archive = function() {
  this.isArchived = true;
  return this.save();
};

CommandLogV2Schema.methods.markAsFailed = function(errorMessage: string) {
  this.success = false;
  this.errorMessage = errorMessage;
  return this.save();
};

CommandLogV2Schema.methods.markAsSuccessful = function(result: any) {
  this.success = true;
  this.result = result;
  this.errorMessage = undefined;
  return this.save();
};

export const CommandLogV2 = mongoose.models.CommandLogV2 || mongoose.model<ICommandLogV2>('CommandLogV2', CommandLogV2Schema);
