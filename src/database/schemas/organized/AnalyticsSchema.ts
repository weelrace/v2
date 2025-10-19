import mongoose, { Schema, Document } from 'mongoose';

/**
 * 📊 ANALYTICS SCHEMA ORGANIZADO - BANCO NOVO
 * 
 * Schema unificado e otimizado para analytics no banco novo.
 * Consolida estatísticas, métricas e relatórios.
 */

export interface IAnalytics extends Document {
  // Identificação
  id: string;                   // ID único do analytics
  type: string;                 // Tipo de analytics (daily, weekly, monthly, custom)
  scope: string;                // Escopo (user, group, global)
  entityId?: string;            // ID da entidade (userId, groupId, etc.)
  
  // Período
  period: {
    start: Date;                // Data de início
    end: Date;                  // Data de fim
    duration: number;           // Duração em dias
  };
  
  // Métricas de mensagens
  messages: {
    total: number;              // Total de mensagens
    sent: number;               // Mensagens enviadas
    received: number;           // Mensagens recebidas
    byType: {                   // Por tipo
      text: number;
      image: number;
      video: number;
      audio: number;
      document: number;
      sticker: number;
      location: number;
      contact: number;
      other: number;
    };
    byHour: number[];           // Distribuição por hora (0-23)
    byDay: number[];            // Distribuição por dia da semana (0-6)
    averageLength: number;      // Comprimento médio das mensagens
    peakHour: number;           // Hora de pico
    peakDay: number;            // Dia de pico
  };
  
  // Métricas de comandos
  commands: {
    total: number;              // Total de comandos executados
    successful: number;         // Comandos bem-sucedidos
    failed: number;             // Comandos falhados
    successRate: number;        // Taxa de sucesso
    averageExecutionTime: number; // Tempo médio de execução
    byCategory: {               // Por categoria
      admin: number;
      user: number;
      owner: number;
      utility: number;
      entertainment: number;
      music: number;
      download: number;
      ai: number;
      brincadeiras: number;
      misc: number;
      info: number;
      general: number;
      utils: number;
    };
    topCommands: Array<{        // Comandos mais usados
      name: string;
      count: number;
      successRate: number;
      averageTime: number;
    }>;
  };
  
  // Métricas de IA
  ai: {
    totalInteractions: number;  // Total de interações com IA
    byPersonality: {            // Por personalidade
      padrao: number;
      amante: number;
      casada: number;
      desviada: number;
      macumbeira: number;
      cartomante: number;
      astrologa: number;
      coach_quantica: number;
      anitta: number;
      patroa: number;
      policial: number;
      faria_limer: number;
      dr_fritz: number;
      crente: number;
      nerd: number;
      tia: number;
      morty: number;
      fofoqueira: number;
      cupido: number;
      dona_do_jogo: number;
      tim_vendas: number;
      submissa: number;
      group: number;
      default: number;
      sys_light: number;
      private: number;
    };
    averageResponseTime: number; // Tempo médio de resposta
    satisfactionRate: number;   // Taxa de satisfação
    contextAccuracy: number;    // Precisão do contexto
    mostUsedPersonality: string; // Personalidade mais usada
  };
  
  // Métricas de engajamento
  engagement: {
    totalReactions: number;     // Total de reações
    reactionsGiven: number;     // Reações dadas
    reactionsReceived: number;  // Reações recebidas
    byType: {                   // Por tipo
      positive: number;
      negative: number;
      neutral: number;
      custom: number;
    };
    topEmojis: Array<{          // Emojis mais usados
      emoji: string;
      count: number;
      type: string;
    }>;
    averageEngagementRate: number; // Taxa média de engajamento
    peakEngagementHour: number; // Hora de pico de engajamento
    peakEngagementDay: number;  // Dia de pico de engajamento
  };
  
  // Métricas de usuários (se escopo for user)
  userMetrics?: {
    totalGroups: number;        // Total de grupos
    activeGroups: number;       // Grupos ativos
    totalFriends: number;       // Total de amigos
    totalBlocked: number;       // Total de bloqueados
    profileViews: number;       // Visualizações do perfil
    profileUpdates: number;     // Atualizações do perfil
    socialConnections: {        // Conexões sociais
      crushes: number;
      matches: number;
      rivals: number;
      enemies: number;
      bff: number;
    };
    personalityChanges: number; // Mudanças de personalidade
    preferenceUpdates: number;  // Atualizações de preferências
  };
  
  // Métricas de grupos (se escopo for group)
  groupMetrics?: {
    totalMembers: number;       // Total de membros
    activeMembers: number;      // Membros ativos
    newMembers: number;         // Novos membros
    leftMembers: number;        // Membros que saíram
    adminActions: number;       // Ações de admin
    moderationActions: number;  // Ações de moderação
    welcomeMessages: number;    // Mensagens de boas-vindas
    goodbyeMessages: number;    // Mensagens de despedida
    pinnedMessages: number;     // Mensagens fixadas
    deletedMessages: number;    // Mensagens deletadas
    groupSettings: {            // Configurações do grupo
      aiEnabled: boolean;
      welcomeEnabled: boolean;
      antilinkEnabled: boolean;
      antifakeEnabled: boolean;
      antifloodEnabled: boolean;
    };
    topMembers: Array<{         // Membros mais ativos
      userId: string;
      messagesCount: number;
      commandsCount: number;
      reactionsCount: number;
    }>;
  };
  
  // Métricas globais (se escopo for global)
  globalMetrics?: {
    totalUsers: number;         // Total de usuários
    activeUsers: number;        // Usuários ativos
    newUsers: number;           // Novos usuários
    totalGroups: number;        // Total de grupos
    activeGroups: number;       // Grupos ativos
    newGroups: number;          // Novos grupos
    systemUptime: number;       // Tempo de funcionamento
    errorRate: number;          // Taxa de erro
    performanceMetrics: {       // Métricas de performance
      averageResponseTime: number;
      peakMemoryUsage: number;
      averageCpuUsage: number;
      databaseQueries: number;
      cacheHitRate: number;
    };
  };
  
  // Tendências e comparações
  trends: {
    growth: {                   // Crescimento
      messages: number;         // % de crescimento de mensagens
      users: number;            // % de crescimento de usuários
      groups: number;           // % de crescimento de grupos
      commands: number;         // % de crescimento de comandos
    };
    comparison: {               // Comparação com período anterior
      messages: number;         // % de mudança de mensagens
      users: number;            // % de mudança de usuários
      groups: number;           // % de mudança de grupos
      commands: number;         // % de mudança de comandos
    };
    insights: string[];         // Insights gerados
    recommendations: string[];  // Recomendações
  };
  
  // Campos de auditoria
  generatedAt: Date;            // Data de geração
  generatedBy: string;          // Sistema que gerou
  isActive: boolean;            // Se está ativo
  expiresAt?: Date;             // Data de expiração
  
  // Timestamps
  createdAt: Date;
  updatedAt: Date;
}

const AnalyticsSchema = new Schema<IAnalytics>({
  // Identificação
  id: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  type: {
    type: String,
    required: true,
    enum: ['daily', 'weekly', 'monthly', 'yearly', 'custom'],
    index: true
  },
  scope: {
    type: String,
    required: true,
    enum: ['user', 'group', 'global'],
    index: true
  },
  entityId: {
    type: String,
    index: true,
    validate: {
      validator: function(v: string) {
        return !v || v.endsWith('@s.whatsapp.net') || v.endsWith('@lid') || v.endsWith('@g.us');
      },
      message: 'entityId deve ser um JID válido'
    }
  },
  
  // Período
  period: {
    start: {
      type: Date,
      required: true,
      index: true
    },
    end: {
      type: Date,
      required: true,
      index: true
    },
    duration: {
      type: Number,
      required: true,
      min: 1
    }
  },
  
  // Métricas de mensagens
  messages: {
    total: {
      type: Number,
      default: 0,
      min: 0,
      index: true
    },
    sent: {
      type: Number,
      default: 0,
      min: 0
    },
    received: {
      type: Number,
      default: 0,
      min: 0
    },
    byType: {
      text: {
        type: Number,
        default: 0,
        min: 0
      },
      image: {
        type: Number,
        default: 0,
        min: 0
      },
      video: {
        type: Number,
        default: 0,
        min: 0
      },
      audio: {
        type: Number,
        default: 0,
        min: 0
      },
      document: {
        type: Number,
        default: 0,
        min: 0
      },
      sticker: {
        type: Number,
        default: 0,
        min: 0
      },
      location: {
        type: Number,
        default: 0,
        min: 0
      },
      contact: {
        type: Number,
        default: 0,
        min: 0
      },
      other: {
        type: Number,
        default: 0,
        min: 0
      }
    },
    byHour: [{
      type: Number,
      min: 0,
      max: 23
    }],
    byDay: [{
      type: Number,
      min: 0,
      max: 6
    }],
    averageLength: {
      type: Number,
      default: 0,
      min: 0
    },
    peakHour: {
      type: Number,
      min: 0,
      max: 23
    },
    peakDay: {
      type: Number,
      min: 0,
      max: 6
    }
  },
  
  // Métricas de comandos
  commands: {
    total: {
      type: Number,
      default: 0,
      min: 0,
      index: true
    },
    successful: {
      type: Number,
      default: 0,
      min: 0
    },
    failed: {
      type: Number,
      default: 0,
      min: 0
    },
    successRate: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    },
    averageExecutionTime: {
      type: Number,
      default: 0,
      min: 0
    },
    byCategory: {
      admin: {
        type: Number,
        default: 0,
        min: 0
      },
      user: {
        type: Number,
        default: 0,
        min: 0
      },
      owner: {
        type: Number,
        default: 0,
        min: 0
      },
      utility: {
        type: Number,
        default: 0,
        min: 0
      },
      entertainment: {
        type: Number,
        default: 0,
        min: 0
      },
      music: {
        type: Number,
        default: 0,
        min: 0
      },
      download: {
        type: Number,
        default: 0,
        min: 0
      },
      ai: {
        type: Number,
        default: 0,
        min: 0
      },
      brincadeiras: {
        type: Number,
        default: 0,
        min: 0
      },
      misc: {
        type: Number,
        default: 0,
        min: 0
      },
      info: {
        type: Number,
        default: 0,
        min: 0
      },
      general: {
        type: Number,
        default: 0,
        min: 0
      },
      utils: {
        type: Number,
        default: 0,
        min: 0
      }
    },
    topCommands: [{
      name: {
        type: String,
        required: true
      },
      count: {
        type: Number,
        required: true,
        min: 0
      },
      successRate: {
        type: Number,
        required: true,
        min: 0,
        max: 100
      },
      averageTime: {
        type: Number,
        required: true,
        min: 0
      }
    }]
  },
  
  // Métricas de IA
  ai: {
    totalInteractions: {
      type: Number,
      default: 0,
      min: 0,
      index: true
    },
    byPersonality: {
      padrao: { type: Number, default: 0, min: 0 },
      amante: { type: Number, default: 0, min: 0 },
      casada: { type: Number, default: 0, min: 0 },
      desviada: { type: Number, default: 0, min: 0 },
      macumbeira: { type: Number, default: 0, min: 0 },
      cartomante: { type: Number, default: 0, min: 0 },
      astrologa: { type: Number, default: 0, min: 0 },
      coach_quantica: { type: Number, default: 0, min: 0 },
      anitta: { type: Number, default: 0, min: 0 },
      patroa: { type: Number, default: 0, min: 0 },
      policial: { type: Number, default: 0, min: 0 },
      faria_limer: { type: Number, default: 0, min: 0 },
      dr_fritz: { type: Number, default: 0, min: 0 },
      crente: { type: Number, default: 0, min: 0 },
      nerd: { type: Number, default: 0, min: 0 },
      tia: { type: Number, default: 0, min: 0 },
      morty: { type: Number, default: 0, min: 0 },
      fofoqueira: { type: Number, default: 0, min: 0 },
      cupido: { type: Number, default: 0, min: 0 },
      dona_do_jogo: { type: Number, default: 0, min: 0 },
      tim_vendas: { type: Number, default: 0, min: 0 },
      submissa: { type: Number, default: 0, min: 0 },
      group: { type: Number, default: 0, min: 0 },
      default: { type: Number, default: 0, min: 0 },
      sys_light: { type: Number, default: 0, min: 0 },
      private: { type: Number, default: 0, min: 0 }
    },
    averageResponseTime: {
      type: Number,
      default: 0,
      min: 0
    },
    satisfactionRate: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    },
    contextAccuracy: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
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
  
  // Métricas de engajamento
  engagement: {
    totalReactions: {
      type: Number,
      default: 0,
      min: 0,
      index: true
    },
    reactionsGiven: {
      type: Number,
      default: 0,
      min: 0
    },
    reactionsReceived: {
      type: Number,
      default: 0,
      min: 0
    },
    byType: {
      positive: {
        type: Number,
        default: 0,
        min: 0
      },
      negative: {
        type: Number,
        default: 0,
        min: 0
      },
      neutral: {
        type: Number,
        default: 0,
        min: 0
      },
      custom: {
        type: Number,
        default: 0,
        min: 0
      }
    },
    topEmojis: [{
      emoji: {
        type: String,
        required: true,
        maxlength: 10
      },
      count: {
        type: Number,
        required: true,
        min: 0
      },
      type: {
        type: String,
        required: true,
        enum: ['positive', 'negative', 'neutral', 'custom']
      }
    }],
    averageEngagementRate: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    },
    peakEngagementHour: {
      type: Number,
      min: 0,
      max: 23
    },
    peakEngagementDay: {
      type: Number,
      min: 0,
      max: 6
    }
  },
  
  // Métricas de usuários
  userMetrics: {
    totalGroups: {
      type: Number,
      default: 0,
      min: 0
    },
    activeGroups: {
      type: Number,
      default: 0,
      min: 0
    },
    totalFriends: {
      type: Number,
      default: 0,
      min: 0
    },
    totalBlocked: {
      type: Number,
      default: 0,
      min: 0
    },
    profileViews: {
      type: Number,
      default: 0,
      min: 0
    },
    profileUpdates: {
      type: Number,
      default: 0,
      min: 0
    },
    socialConnections: {
      crushes: {
        type: Number,
        default: 0,
        min: 0
      },
      matches: {
        type: Number,
        default: 0,
        min: 0
      },
      rivals: {
        type: Number,
        default: 0,
        min: 0
      },
      enemies: {
        type: Number,
        default: 0,
        min: 0
      },
      bff: {
        type: Number,
        default: 0,
        min: 0
      }
    },
    personalityChanges: {
      type: Number,
      default: 0,
      min: 0
    },
    preferenceUpdates: {
      type: Number,
      default: 0,
      min: 0
    }
  },
  
  // Métricas de grupos
  groupMetrics: {
    totalMembers: {
      type: Number,
      default: 0,
      min: 0
    },
    activeMembers: {
      type: Number,
      default: 0,
      min: 0
    },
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
    },
    pinnedMessages: {
      type: Number,
      default: 0,
      min: 0
    },
    deletedMessages: {
      type: Number,
      default: 0,
      min: 0
    },
    groupSettings: {
      aiEnabled: {
        type: Boolean,
        default: false
      },
      welcomeEnabled: {
        type: Boolean,
        default: false
      },
      antilinkEnabled: {
        type: Boolean,
        default: false
      },
      antifakeEnabled: {
        type: Boolean,
        default: false
      },
      antifloodEnabled: {
        type: Boolean,
        default: false
      }
    },
    topMembers: [{
      userId: {
        type: String,
        required: true,
        validate: {
          validator: function(v: string) {
            return v.endsWith('@s.whatsapp.net') || v.endsWith('@lid');
          },
          message: 'userId deve ser um JID válido'
        }
      },
      messagesCount: {
        type: Number,
        required: true,
        min: 0
      },
      commandsCount: {
        type: Number,
        required: true,
        min: 0
      },
      reactionsCount: {
        type: Number,
        required: true,
        min: 0
      }
    }]
  },
  
  // Métricas globais
  globalMetrics: {
    totalUsers: {
      type: Number,
      default: 0,
      min: 0
    },
    activeUsers: {
      type: Number,
      default: 0,
      min: 0
    },
    newUsers: {
      type: Number,
      default: 0,
      min: 0
    },
    totalGroups: {
      type: Number,
      default: 0,
      min: 0
    },
    activeGroups: {
      type: Number,
      default: 0,
      min: 0
    },
    newGroups: {
      type: Number,
      default: 0,
      min: 0
    },
    systemUptime: {
      type: Number,
      default: 0,
      min: 0
    },
    errorRate: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    },
    performanceMetrics: {
      averageResponseTime: {
        type: Number,
        default: 0,
        min: 0
      },
      peakMemoryUsage: {
        type: Number,
        default: 0,
        min: 0
      },
      averageCpuUsage: {
        type: Number,
        default: 0,
        min: 0,
        max: 100
      },
      databaseQueries: {
        type: Number,
        default: 0,
        min: 0
      },
      cacheHitRate: {
        type: Number,
        default: 0,
        min: 0,
        max: 100
      }
    }
  },
  
  // Tendências e comparações
  trends: {
    growth: {
      messages: {
        type: Number,
        default: 0
      },
      users: {
        type: Number,
        default: 0
      },
      groups: {
        type: Number,
        default: 0
      },
      commands: {
        type: Number,
        default: 0
      }
    },
    comparison: {
      messages: {
        type: Number,
        default: 0
      },
      users: {
        type: Number,
        default: 0
      },
      groups: {
        type: Number,
        default: 0
      },
      commands: {
        type: Number,
        default: 0
      }
    },
    insights: [{
      type: String,
      trim: true,
      maxlength: 500
    }],
    recommendations: [{
      type: String,
      trim: true,
      maxlength: 500
    }]
  },
  
  // Campos de auditoria
  generatedAt: {
    type: Date,
    required: true,
    default: Date.now,
    index: true
  },
  generatedBy: {
    type: String,
    required: true,
    default: 'analytics_system'
  },
  isActive: {
    type: Boolean,
    default: true,
    index: true
  },
  expiresAt: {
    type: Date,
    index: true
  }
}, {
  timestamps: true,
  collection: 'analytics'
});

// Índices otimizados
AnalyticsSchema.index({ id: 1 });
AnalyticsSchema.index({ type: 1 });
AnalyticsSchema.index({ scope: 1 });
AnalyticsSchema.index({ entityId: 1 });
AnalyticsSchema.index({ 'period.start': 1 });
AnalyticsSchema.index({ 'period.end': 1 });
AnalyticsSchema.index({ generatedAt: 1 });
AnalyticsSchema.index({ isActive: 1 });
AnalyticsSchema.index({ expiresAt: 1 });
AnalyticsSchema.index({ createdAt: -1 });
AnalyticsSchema.index({ updatedAt: -1 });

// Índices compostos para consultas frequentes
AnalyticsSchema.index({ 
  type: 1, 
  scope: 1, 
  'period.start': -1 
});

AnalyticsSchema.index({ 
  entityId: 1, 
  type: 1, 
  'period.start': -1 
});

AnalyticsSchema.index({ 
  scope: 1, 
  isActive: 1, 
  generatedAt: -1 
});

// Índice TTL para limpeza automática
AnalyticsSchema.index({ 
  expiresAt: 1 
}, { 
  expireAfterSeconds: 0 
});

// Middleware para validação
AnalyticsSchema.pre('save', function(next) {
  // Calcular duração do período
  if (this.period.start && this.period.end) {
    this.period.duration = Math.ceil(
      (this.period.end.getTime() - this.period.start.getTime()) / (1000 * 60 * 60 * 24)
    );
  }
  
  // Calcular taxa de sucesso dos comandos
  if (this.commands.total > 0) {
    this.commands.successRate = (this.commands.successful / this.commands.total) * 100;
  }
  
  // Calcular taxa média de engajamento
  if (this.messages.total > 0) {
    this.engagement.averageEngagementRate = (this.engagement.totalReactions / this.messages.total) * 100;
  }
  
  // Definir data de expiração se não fornecida
  if (!this.expiresAt) {
    // Expirar após 1 ano por padrão
    this.expiresAt = new Date(Date.now() + (365 * 24 * 60 * 60 * 1000));
  }
  
  next();
});

// Métodos estáticos
AnalyticsSchema.statics.findByType = function(type: string, limit: number = 100) {
  return this.find({ type, isActive: true })
    .sort({ 'period.start': -1 })
    .limit(limit);
};

AnalyticsSchema.statics.findByScope = function(scope: string, limit: number = 100) {
  return this.find({ scope, isActive: true })
    .sort({ 'period.start': -1 })
    .limit(limit);
};

AnalyticsSchema.statics.findByEntity = function(entityId: string, limit: number = 100) {
  return this.find({ entityId, isActive: true })
    .sort({ 'period.start': -1 })
    .limit(limit);
};

AnalyticsSchema.statics.findByPeriod = function(start: Date, end: Date, limit: number = 100) {
  return this.find({
    'period.start': { $gte: start },
    'period.end': { $lte: end },
    isActive: true
  })
    .sort({ 'period.start': -1 })
    .limit(limit);
};

AnalyticsSchema.statics.findLatest = function(scope?: string, type?: string, limit: number = 10) {
  const filter: any = { isActive: true };
  if (scope) filter.scope = scope;
  if (type) filter.type = type;
  
  return this.find(filter)
    .sort({ generatedAt: -1 })
    .limit(limit);
};

AnalyticsSchema.statics.getTopPerformers = function(scope: string, metric: string, limit: number = 10) {
  return this.find({ scope, isActive: true })
    .sort({ [`${metric}.total`]: -1 })
    .limit(limit);
};

AnalyticsSchema.statics.getTrends = function(entityId?: string, days: number = 30) {
  const start = new Date(Date.now() - (days * 24 * 60 * 60 * 1000));
  const filter: any = {
    'period.start': { $gte: start },
    isActive: true
  };
  
  if (entityId) {
    filter.entityId = entityId;
  }
  
  return this.find(filter)
    .sort({ 'period.start': 1 });
};

// Métodos de instância
AnalyticsSchema.methods.archive = function() {
  this.isActive = false;
  return this.save();
};

AnalyticsSchema.methods.extendExpiration = function(days: number = 30) {
  this.expiresAt = new Date(Date.now() + (days * 24 * 60 * 60 * 1000));
  return this.save();
};

AnalyticsSchema.methods.addInsight = function(insight: string) {
  if (!this.trends.insights.includes(insight)) {
    this.trends.insights.push(insight);
    return this.save();
  }
  return Promise.resolve(this);
};

AnalyticsSchema.methods.addRecommendation = function(recommendation: string) {
  if (!this.trends.recommendations.includes(recommendation)) {
    this.trends.recommendations.push(recommendation);
    return this.save();
  }
  return Promise.resolve(this);
};

AnalyticsSchema.methods.updateTrends = function(trends: Partial<IAnalytics['trends']>) {
  this.trends = { ...this.trends, ...trends };
  return this.save();
};

AnalyticsSchema.methods.getSummary = function() {
  return {
    id: this.id,
    type: this.type,
    scope: this.scope,
    entityId: this.entityId,
    period: this.period,
    summary: {
      totalMessages: this.messages.total,
      totalCommands: this.commands.total,
      totalAIInteractions: this.ai.totalInteractions,
      totalReactions: this.engagement.totalReactions,
      successRate: this.commands.successRate,
      engagementRate: this.engagement.averageEngagementRate
    },
    trends: this.trends,
    generatedAt: this.generatedAt
  };
};

export const Analytics = mongoose.models.Analytics || mongoose.model<IAnalytics>('Analytics', AnalyticsSchema);
