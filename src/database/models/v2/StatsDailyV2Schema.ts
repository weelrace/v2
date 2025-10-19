import mongoose, { Schema, Document } from 'mongoose';

/**
 * 📊 STATS DAILY V2 - MONGODB ATLAS
 * 
 * Schema otimizado para MongoDB Atlas seguindo as especificações
 * de refatoração. Armazena estatísticas agregadas por dia.
 */

export interface IStatsDailyV2 extends Document {
  date: string;                 // Dia (YYYY-MM-DD)
  groupId?: string;             // Grupo
  userId?: string;              // Usuário
  messagesSent: number;         // Quantidade de mensagens enviadas
  mediaSent: number;            // Quantidade de mídias enviadas
  reactionsReceived: number;    // Reações recebidas
  reactionsGiven: number;       // Reações dadas
  
  // Campos adicionais para funcionalidades da Amanda
  commandsExecuted: number;     // Comandos executados
  aiResponses: number;          // Respostas da IA
  stickersSent: number;         // Stickers enviados
  imagesSent: number;           // Imagens enviadas
  videosSent: number;           // Vídeos enviados
  audiosSent: number;           // Áudios enviados
  documentsSent: number;        // Documentos enviados
  locationsSent: number;        // Localizações enviadas
  contactsSent: number;         // Contatos enviados
  
  // Estatísticas de engajamento
  engagement: {
    totalInteractions: number;  // Total de interações
    uniqueInteractors: number;  // Usuários únicos que interagiram
    averageResponseTime: number; // Tempo médio de resposta
    peakActivityHour: number;   // Hora de pico de atividade
    mostActiveUser?: string;    // Usuário mais ativo
    mostUsedCommand?: string;   // Comando mais usado
    mostUsedPersonality?: string; // Personalidade mais usada
  };
  
  // Estatísticas de grupo (se aplicável)
  groupStats?: {
    newMembers: number;         // Novos membros
    leftMembers: number;        // Membros que saíram
    totalMembers: number;       // Total de membros
    adminActions: number;       // Ações de admin
    moderationActions: number;  // Ações de moderação
    welcomeMessages: number;    // Mensagens de boas-vindas
    goodbyeMessages: number;    // Mensagens de despedida
  };
  
  // Estatísticas de usuário (se aplicável)
  userStats?: {
    groupsParticipated: number; // Grupos onde participou
    privateMessages: number;    // Mensagens privadas
    groupMessages: number;      // Mensagens em grupo
    commandsUsed: number;       // Comandos usados
    aiInteractions: number;     // Interações com IA
    personalityChanges: number; // Mudanças de personalidade
  };
  
  // Campos de auditoria
  migratedAt: Date;             // Data da migração
  migrationSource: string;      // Fonte dos dados migrados
  isActive: boolean;            // Se está ativo
  
  // Timestamps
  createdAt: Date;
  updatedAt: Date;
}

const StatsDailyV2Schema = new Schema<IStatsDailyV2>({
  date: {
    type: String,
    required: true,
    index: true,
    validate: {
      validator: function(v: string) {
        return /^\d{4}-\d{2}-\d{2}$/.test(v);
      },
      message: 'date deve estar no formato YYYY-MM-DD'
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
  userId: {
    type: String,
    index: true,
    validate: {
      validator: function(v: string) {
        return !v || v.endsWith('@s.whatsapp.net') || v.endsWith('@lid');
      },
      message: 'userId deve ser um JID válido'
    }
  },
  messagesSent: {
    type: Number,
    default: 0,
    min: 0,
    index: true
  },
  mediaSent: {
    type: Number,
    default: 0,
    min: 0,
    index: true
  },
  reactionsReceived: {
    type: Number,
    default: 0,
    min: 0,
    index: true
  },
  reactionsGiven: {
    type: Number,
    default: 0,
    min: 0,
    index: true
  },
  
  // Campos adicionais para funcionalidades da Amanda
  commandsExecuted: {
    type: Number,
    default: 0,
    min: 0,
    index: true
  },
  aiResponses: {
    type: Number,
    default: 0,
    min: 0,
    index: true
  },
  stickersSent: {
    type: Number,
    default: 0,
    min: 0,
    index: true
  },
  imagesSent: {
    type: Number,
    default: 0,
    min: 0,
    index: true
  },
  videosSent: {
    type: Number,
    default: 0,
    min: 0,
    index: true
  },
  audiosSent: {
    type: Number,
    default: 0,
    min: 0,
    index: true
  },
  documentsSent: {
    type: Number,
    default: 0,
    min: 0,
    index: true
  },
  locationsSent: {
    type: Number,
    default: 0,
    min: 0,
    index: true
  },
  contactsSent: {
    type: Number,
    default: 0,
    min: 0,
    index: true
  },
  
  // Estatísticas de engajamento
  engagement: {
    totalInteractions: {
      type: Number,
      default: 0,
      min: 0,
      index: true
    },
    uniqueInteractors: {
      type: Number,
      default: 0,
      min: 0,
      index: true
    },
    averageResponseTime: {
      type: Number,
      default: 0,
      min: 0,
      max: 30000,
      validate: {
        validator: function(v: number) {
          return v >= 0 && v <= 30000;
        },
        message: 'averageResponseTime deve ser entre 0 e 30000ms'
      }
    },
    peakActivityHour: {
      type: Number,
      default: 0,
      min: 0,
      max: 23,
      validate: {
        validator: function(v: number) {
          return Number.isInteger(v) && v >= 0 && v <= 23;
        },
        message: 'peakActivityHour deve ser um número inteiro entre 0 e 23'
      }
    },
    mostActiveUser: {
      type: String,
      validate: {
        validator: function(v: string) {
          return !v || v.endsWith('@s.whatsapp.net') || v.endsWith('@lid');
        },
        message: 'mostActiveUser deve ser um JID válido'
      }
    },
    mostUsedCommand: {
      type: String,
      maxlength: 50,
      validate: {
        validator: function(v: string) {
          return !v || /^[a-zA-Z0-9_]+$/.test(v);
        },
        message: 'mostUsedCommand deve conter apenas letras, números e underscore'
      }
    },
    mostUsedPersonality: {
      type: String,
      enum: [
        'padrao', 'amante', 'casada', 'desviada', 'macumbeira', 'cartomante', 
        'astrologa', 'coach_quantica', 'anitta', 'patroa', 'policial', 
        'faria_limer', 'dr_fritz', 'crente', 'nerd', 'tia', 'morty', 
        'fofoqueira', 'cupido', 'dona_do_jogo', 'tim_vendas', 'submissa', 
        'group', 'default', 'sys_light', 'private'
      ]
    }
  },
  
  // Estatísticas de grupo (se aplicável)
  groupStats: {
    newMembers: {
      type: Number,
      default: 0,
      min: 0
    },
    leftMembers: {
      type: Number,
      default: 0,
      min: 0
    },
    totalMembers: {
      type: Number,
      default: 0,
      min: 0
    },
    adminActions: {
      type: Number,
      default: 0,
      min: 0
    },
    moderationActions: {
      type: Number,
      default: 0,
      min: 0
    },
    welcomeMessages: {
      type: Number,
      default: 0,
      min: 0
    },
    goodbyeMessages: {
      type: Number,
      default: 0,
      min: 0
    }
  },
  
  // Estatísticas de usuário (se aplicável)
  userStats: {
    groupsParticipated: {
      type: Number,
      default: 0,
      min: 0
    },
    privateMessages: {
      type: Number,
      default: 0,
      min: 0
    },
    groupMessages: {
      type: Number,
      default: 0,
      min: 0
    },
    commandsUsed: {
      type: Number,
      default: 0,
      min: 0
    },
    aiInteractions: {
      type: Number,
      default: 0,
      min: 0
    },
    personalityChanges: {
      type: Number,
      default: 0,
      min: 0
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
  isActive: {
    type: Boolean,
    default: true,
    index: true
  }
}, {
  timestamps: true,
  collection: 'statsdailies_v2'
});

// Índices otimizados
StatsDailyV2Schema.index({ date: 1 });
StatsDailyV2Schema.index({ groupId: 1, date: 1 });
StatsDailyV2Schema.index({ userId: 1, date: 1 });
StatsDailyV2Schema.index({ messagesSent: -1 });
StatsDailyV2Schema.index({ mediaSent: -1 });
StatsDailyV2Schema.index({ reactionsReceived: -1 });
StatsDailyV2Schema.index({ reactionsGiven: -1 });
StatsDailyV2Schema.index({ commandsExecuted: -1 });
StatsDailyV2Schema.index({ aiResponses: -1 });
StatsDailyV2Schema.index({ 'engagement.totalInteractions': -1 });
StatsDailyV2Schema.index({ 'engagement.uniqueInteractors': -1 });
StatsDailyV2Schema.index({ 'engagement.peakActivityHour': 1 });
StatsDailyV2Schema.index({ 'engagement.mostActiveUser': 1 });
StatsDailyV2Schema.index({ 'engagement.mostUsedCommand': 1 });
StatsDailyV2Schema.index({ 'engagement.mostUsedPersonality': 1 });
StatsDailyV2Schema.index({ migratedAt: 1 });
StatsDailyV2Schema.index({ isActive: 1 });
StatsDailyV2Schema.index({ createdAt: -1 });
StatsDailyV2Schema.index({ updatedAt: -1 });

// Índices compostos para consultas frequentes
StatsDailyV2Schema.index({ 
  date: 1, 
  groupId: 1 
});

StatsDailyV2Schema.index({ 
  date: 1, 
  userId: 1 
});

StatsDailyV2Schema.index({ 
  groupId: 1, 
  'engagement.totalInteractions': -1 
});

StatsDailyV2Schema.index({ 
  userId: 1, 
  messagesSent: -1 
});

// Índice único para evitar duplicatas
StatsDailyV2Schema.index({ 
  date: 1, 
  groupId: 1, 
  userId: 1 
}, { 
  unique: true,
  partialFilterExpression: {
    $or: [
      { groupId: { $exists: true } },
      { userId: { $exists: true } }
    ]
  }
});

// Middleware para validação
StatsDailyV2Schema.pre('save', function(next) {
  // Calcular total de interações
  this.engagement.totalInteractions = 
    this.messagesSent + 
    this.mediaSent + 
    this.reactionsReceived + 
    this.reactionsGiven + 
    this.commandsExecuted + 
    this.aiResponses;
  
  next();
});

// Métodos estáticos
StatsDailyV2Schema.statics.findByDate = function(date: string, limit: number = 100) {
  return this.find({ date })
    .sort({ 'engagement.totalInteractions': -1 })
    .limit(limit);
};

StatsDailyV2Schema.statics.findByGroup = function(groupId: string, startDate?: string, endDate?: string, limit: number = 100) {
  const filter: any = { groupId };
  if (startDate || endDate) {
    filter.date = {};
    if (startDate) filter.date.$gte = startDate;
    if (endDate) filter.date.$lte = endDate;
  }
  
  return this.find(filter)
    .sort({ date: -1 })
    .limit(limit);
};

StatsDailyV2Schema.statics.findByUser = function(userId: string, startDate?: string, endDate?: string, limit: number = 100) {
  const filter: any = { userId };
  if (startDate || endDate) {
    filter.date = {};
    if (startDate) filter.date.$gte = startDate;
    if (endDate) filter.date.$lte = endDate;
  }
  
  return this.find(filter)
    .sort({ date: -1 })
    .limit(limit);
};

StatsDailyV2Schema.statics.getTopGroups = function(startDate?: string, endDate?: string, limit: number = 10) {
  const match: any = { groupId: { $exists: true } };
  if (startDate || endDate) {
    match.date = {};
    if (startDate) match.date.$gte = startDate;
    if (endDate) match.date.$lte = endDate;
  }

  return this.aggregate([
    { $match: match },
    {
      $group: {
        _id: '$groupId',
        totalMessages: { $sum: '$messagesSent' },
        totalMedia: { $sum: '$mediaSent' },
        totalCommands: { $sum: '$commandsExecuted' },
        totalAIResponses: { $sum: '$aiResponses' },
        totalInteractions: { $sum: '$engagement.totalInteractions' },
        uniqueUsers: { $sum: '$engagement.uniqueInteractors' },
        lastActivity: { $max: '$date' }
      }
    },
    { $sort: { totalInteractions: -1 } },
    { $limit: limit }
  ]);
};

StatsDailyV2Schema.statics.getTopUsers = function(startDate?: string, endDate?: string, limit: number = 10) {
  const match: any = { userId: { $exists: true } };
  if (startDate || endDate) {
    match.date = {};
    if (startDate) match.date.$gte = startDate;
    if (endDate) match.date.$lte = endDate;
  }

  return this.aggregate([
    { $match: match },
    {
      $group: {
        _id: '$userId',
        totalMessages: { $sum: '$messagesSent' },
        totalMedia: { $sum: '$mediaSent' },
        totalCommands: { $sum: '$commandsExecuted' },
        totalAIInteractions: { $sum: '$aiResponses' },
        totalInteractions: { $sum: '$engagement.totalInteractions' },
        groupsParticipated: { $sum: '$userStats.groupsParticipated' },
        lastActivity: { $max: '$date' }
      }
    },
    { $sort: { totalInteractions: -1 } },
    { $limit: limit }
  ]);
};

StatsDailyV2Schema.statics.getDailyTrends = function(startDate: string, endDate: string) {
  return this.aggregate([
    {
      $match: {
        date: { $gte: startDate, $lte: endDate }
      }
    },
    {
      $group: {
        _id: '$date',
        totalMessages: { $sum: '$messagesSent' },
        totalMedia: { $sum: '$mediaSent' },
        totalCommands: { $sum: '$commandsExecuted' },
        totalAIResponses: { $sum: '$aiResponses' },
        totalInteractions: { $sum: '$engagement.totalInteractions' },
        uniqueUsers: { $sum: '$engagement.uniqueInteractors' },
        averageResponseTime: { $avg: '$engagement.averageResponseTime' }
      }
    },
    { $sort: { _id: 1 } }
  ]);
};

StatsDailyV2Schema.statics.getCommandStats = function(startDate?: string, endDate?: string) {
  const match: any = {};
  if (startDate || endDate) {
    match.date = {};
    if (startDate) match.date.$gte = startDate;
    if (endDate) match.date.$lte = endDate;
  }

  return this.aggregate([
    { $match: match },
    {
      $group: {
        _id: '$engagement.mostUsedCommand',
        totalUsage: { $sum: '$commandsExecuted' },
        daysUsed: { $sum: 1 },
        averagePerDay: { $avg: '$commandsExecuted' }
      }
    },
    { $match: { _id: { $ne: null } } },
    { $sort: { totalUsage: -1 } }
  ]);
};

StatsDailyV2Schema.statics.getPersonalityStats = function(startDate?: string, endDate?: string) {
  const match: any = {};
  if (startDate || endDate) {
    match.date = {};
    if (startDate) match.date.$gte = startDate;
    if (endDate) match.date.$lte = endDate;
  }

  return this.aggregate([
    { $match: match },
    {
      $group: {
        _id: '$engagement.mostUsedPersonality',
        totalUsage: { $sum: '$aiResponses' },
        daysUsed: { $sum: 1 },
        averagePerDay: { $avg: '$aiResponses' }
      }
    },
    { $match: { _id: { $ne: null } } },
    { $sort: { totalUsage: -1 } }
  ]);
};

// Métodos de instância
StatsDailyV2Schema.methods.incrementMessages = function(count: number = 1) {
  this.messagesSent += count;
  this.engagement.totalInteractions += count;
  return this.save();
};

StatsDailyV2Schema.methods.incrementMedia = function(count: number = 1) {
  this.mediaSent += count;
  this.engagement.totalInteractions += count;
  return this.save();
};

StatsDailyV2Schema.methods.incrementCommands = function(count: number = 1) {
  this.commandsExecuted += count;
  this.engagement.totalInteractions += count;
  return this.save();
};

StatsDailyV2Schema.methods.incrementAIResponses = function(count: number = 1) {
  this.aiResponses += count;
  this.engagement.totalInteractions += count;
  return this.save();
};

StatsDailyV2Schema.methods.incrementReactionsReceived = function(count: number = 1) {
  this.reactionsReceived += count;
  this.engagement.totalInteractions += count;
  return this.save();
};

StatsDailyV2Schema.methods.incrementReactionsGiven = function(count: number = 1) {
  this.reactionsGiven += count;
  this.engagement.totalInteractions += count;
  return this.save();
};

StatsDailyV2Schema.methods.updateEngagement = function(engagementData: Partial<IStatsDailyV2['engagement']>) {
  this.engagement = { ...this.engagement, ...engagementData };
  return this.save();
};

export const StatsDailyV2 = mongoose.models.StatsDailyV2 || mongoose.model<IStatsDailyV2>('StatsDailyV2', StatsDailyV2Schema);
