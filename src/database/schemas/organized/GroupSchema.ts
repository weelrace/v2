import mongoose, { Schema, Document } from 'mongoose';

/**
 * 🏢 GROUP SCHEMA ORGANIZADO - BANCO NOVO
 * 
 * Schema unificado e otimizado para grupos no banco novo.
 * Consolida informações de grupos, configurações e estatísticas.
 */

export interface IGroup extends Document {
  // Identificação básica
  groupId: string;              // ID único do grupo (ex: 12345-678@g.us)
  name: string;                 // Nome do grupo
  subject: string;              // Assunto do grupo (alias para name)
  owner: string;                // Número do dono do grupo
  description?: string;         // Descrição
  inviteCode?: string;          // Código do convite
  createdAtPlatform?: Date;     // Data de criação (quando disponível)
  
  // Configurações do WhatsApp
  settings: {
    whoCanSendMessages: string;
    whoCanChangeInfo: string;
    whoCanAddMembers: string;
    whoCanRemoveMembers: string;
    whoCanPromoteMembers: string;
    whoCanDemoteMembers: string;
    whoCanEditGroupInfo: string;
    whoCanDeleteMessages: string;
    whoCanPinMessages: string;
    whoCanInviteViaLink: string;
  };
  
  // Configurações específicas da Amanda
  amandaConfig: {
    aiEnabled: boolean;
    welcomeEnabled: boolean;
    goodbyeEnabled: boolean;
    antilinkEnabled: boolean;
    antifakeEnabled: boolean;
    antifloodEnabled: boolean;
    autoReplyEnabled: boolean;
    anonimatoEnabled: boolean;
    autostickerEnabled: boolean;
    revealDeletedEnabled: boolean;
    activePersonality: string;
    disabledCommands: string[];
    blacklist: string[];
    wordFilter: string[];
  };
  
  // Configurações de proteção
  protection: {
    antiflood: {
      enabled: boolean;
      maxMessages: number;
      intervalSeconds: number;
    };
    antilink: {
      enabled: boolean;
      exceptions: string[];
    };
    antifake: {
      enabled: boolean;
      exceptions: {
        prefixes: string[];
        numbers: string[];
      };
    };
    autoReply: {
      enabled: boolean;
      rules: Array<{
        word: string;
        reply: string;
      }>;
    };
    anonimato: {
      enabled: boolean;
      cooldownMinutes: number;
    };
  };
  
  // Configurações de mensagens
  messages: {
    welcome: {
      enabled: boolean;
      message: string;
    };
    goodbye: {
      enabled: boolean;
      message: string;
    };
    rules?: string;
    description?: string;
  };
  
  // Membros e administração
  members: {
    count: number;
    admins: string[];
    participants: string[];
    pending: string[];
    banned: string[];
  };
  
  // Estatísticas
  stats: {
    totalMessages: number;
    totalCommands: number;
    totalMembers: number;
    totalAdmins: number;
    lastActivity: Date;
    isActive: boolean;
    peakActivityHour?: number;
    mostActiveUser?: string;
    mostUsedCommand?: string;
    mostUsedPersonality?: string;
  };
  
  // Metadados
  metadata: {
    raw: any;                   // Payload bruto do Baileys (para debug)
    tags: string[];             // Tags para categorização
    category?: string;          // Categoria do grupo
    isPublic: boolean;          // Se é grupo público
    isVerified: boolean;        // Se é grupo verificado
  };
  
  // Campos de auditoria
  migratedAt: Date;             // Data da migração
  migrationSource: string;      // Fonte dos dados migrados
  
  // Timestamps
  createdAt: Date;
  updatedAt: Date;
}

const GroupSchema = new Schema<IGroup>({
  // Identificação básica
  groupId: {
    type: String,
    required: true,
    unique: true,
    index: true,
    validate: {
      validator: function(v: string) {
        return v.endsWith('@g.us');
      },
      message: 'groupId deve terminar com @g.us'
    }
  },
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200,
    index: true
  },
  subject: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200,
    index: true
  },
  owner: {
    type: String,
    required: true,
    validate: {
      validator: function(v: string) {
        return v.endsWith('@s.whatsapp.net') || v.endsWith('@lid');
      },
      message: 'Owner deve terminar com @s.whatsapp.net ou @lid'
    },
    index: true
  },
  description: {
    type: String,
    trim: true,
    maxlength: 5000
  },
  inviteCode: {
    type: String,
    trim: true,
    maxlength: 50
  },
  createdAtPlatform: {
    type: Date,
    index: true
  },
  
  // Configurações do WhatsApp
  settings: {
    whoCanSendMessages: {
      type: String,
      enum: ['everyone', 'admins'],
      default: 'everyone'
    },
    whoCanChangeInfo: {
      type: String,
      enum: ['everyone', 'admins'],
      default: 'admins'
    },
    whoCanAddMembers: {
      type: String,
      enum: ['everyone', 'admins'],
      default: 'admins'
    },
    whoCanRemoveMembers: {
      type: String,
      enum: ['everyone', 'admins'],
      default: 'admins'
    },
    whoCanPromoteMembers: {
      type: String,
      enum: ['everyone', 'admins'],
      default: 'admins'
    },
    whoCanDemoteMembers: {
      type: String,
      enum: ['everyone', 'admins'],
      default: 'admins'
    },
    whoCanEditGroupInfo: {
      type: String,
      enum: ['everyone', 'admins'],
      default: 'admins'
    },
    whoCanDeleteMessages: {
      type: String,
      enum: ['everyone', 'admins'],
      default: 'admins'
    },
    whoCanPinMessages: {
      type: String,
      enum: ['everyone', 'admins'],
      default: 'admins'
    },
    whoCanInviteViaLink: {
      type: String,
      enum: ['everyone', 'admins'],
      default: 'admins'
    }
  },
  
  // Configurações específicas da Amanda
  amandaConfig: {
    aiEnabled: {
      type: Boolean,
      default: true,
      index: true
    },
    welcomeEnabled: {
      type: Boolean,
      default: true,
      index: true
    },
    goodbyeEnabled: {
      type: Boolean,
      default: true,
      index: true
    },
    antilinkEnabled: {
      type: Boolean,
      default: false,
      index: true
    },
    antifakeEnabled: {
      type: Boolean,
      default: false,
      index: true
    },
    antifloodEnabled: {
      type: Boolean,
      default: false,
      index: true
    },
    autoReplyEnabled: {
      type: Boolean,
      default: false,
      index: true
    },
    anonimatoEnabled: {
      type: Boolean,
      default: false,
      index: true
    },
    autostickerEnabled: {
      type: Boolean,
      default: false,
      index: true
    },
    revealDeletedEnabled: {
      type: Boolean,
      default: false,
      index: true
    },
    activePersonality: {
      type: String,
      enum: [
        'padrao', 'amante', 'casada', 'desviada', 'macumbeira', 'cartomante', 
        'astrologa', 'coach_quantica', 'anitta', 'patroa', 'policial', 
        'faria_limer', 'dr_fritz', 'crente', 'nerd', 'tia', 'morty', 
        'fofoqueira', 'cupido', 'dona_do_jogo', 'tim_vendas', 'submissa', 
        'group', 'default', 'sys_light', 'private'
      ],
      default: 'padrao',
      index: true
    },
    disabledCommands: [{
      type: String,
      trim: true
    }],
    blacklist: [{
      type: String,
      validate: {
        validator: function(v: string) {
          return v.endsWith('@s.whatsapp.net') || v.endsWith('@lid');
        },
        message: 'Blacklist deve conter JIDs válidos'
      }
    }],
    wordFilter: [{
      type: String,
      trim: true
    }]
  },
  
  // Configurações de proteção
  protection: {
    antiflood: {
      enabled: {
        type: Boolean,
        default: false
      },
      maxMessages: {
        type: Number,
        default: 5,
        min: 1,
        max: 100
      },
      intervalSeconds: {
        type: Number,
        default: 60,
        min: 10,
        max: 3600
      }
    },
    antilink: {
      enabled: {
        type: Boolean,
        default: false
      },
      exceptions: [{
        type: String,
        trim: true
      }]
    },
    antifake: {
      enabled: {
        type: Boolean,
        default: false
      },
      exceptions: {
        prefixes: [{
          type: String,
          trim: true
        }],
        numbers: [{
          type: String,
          trim: true
        }]
      }
    },
    autoReply: {
      enabled: {
        type: Boolean,
        default: false
      },
      rules: [{
        word: {
          type: String,
          required: true,
          trim: true
        },
        reply: {
          type: String,
          required: true,
          trim: true
        }
      }]
    },
    anonimato: {
      enabled: {
        type: Boolean,
        default: false
      },
      cooldownMinutes: {
        type: Number,
        default: 5,
        min: 1,
        max: 60
      }
    }
  },
  
  // Configurações de mensagens
  messages: {
    welcome: {
      enabled: {
        type: Boolean,
        default: true
      },
      message: {
        type: String,
        default: 'Bem-vindo ao grupo!',
        trim: true
      }
    },
    goodbye: {
      enabled: {
        type: Boolean,
        default: true
      },
      message: {
        type: String,
        default: 'Até logo!',
        trim: true
      }
    },
    rules: {
      type: String,
      trim: true,
      maxlength: 5000
    },
    description: {
      type: String,
      trim: true,
      maxlength: 5000
    }
  },
  
  // Membros e administração
  members: {
    count: {
      type: Number,
      default: 0,
      min: 0,
      index: true
    },
    admins: [{
      type: String,
      validate: {
        validator: function(v: string) {
          return v.endsWith('@s.whatsapp.net') || v.endsWith('@lid');
        },
        message: 'Admins deve conter JIDs válidos'
      }
    }],
    participants: [{
      type: String,
      validate: {
        validator: function(v: string) {
          return v.endsWith('@s.whatsapp.net') || v.endsWith('@lid');
        },
        message: 'Participants deve conter JIDs válidos'
      }
    }],
    pending: [{
      type: String,
      validate: {
        validator: function(v: string) {
          return v.endsWith('@s.whatsapp.net') || v.endsWith('@lid');
        },
        message: 'Pending deve conter JIDs válidos'
      }
    }],
    banned: [{
      type: String,
      validate: {
        validator: function(v: string) {
          return v.endsWith('@s.whatsapp.net') || v.endsWith('@lid');
        },
        message: 'Banned deve conter JIDs válidos'
      }
    }]
  },
  
  // Estatísticas
  stats: {
    totalMessages: {
      type: Number,
      default: 0,
      min: 0,
      index: true
    },
    totalCommands: {
      type: Number,
      default: 0,
      min: 0,
      index: true
    },
    totalMembers: {
      type: Number,
      default: 0,
      min: 0,
      index: true
    },
    totalAdmins: {
      type: Number,
      default: 0,
      min: 0,
      index: true
    },
    lastActivity: {
      type: Date,
      default: Date.now,
      index: true
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true
    },
    peakActivityHour: {
      type: Number,
      min: 0,
      max: 23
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
      maxlength: 50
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
  
  // Metadados
  metadata: {
    raw: {
      type: Schema.Types.Mixed,
      default: {}
    },
    tags: [{
      type: String,
      trim: true
    }],
    category: {
      type: String,
      enum: ['general', 'business', 'education', 'entertainment', 'gaming', 'technology', 'other']
    },
    isPublic: {
      type: Boolean,
      default: false,
      index: true
    },
    isVerified: {
      type: Boolean,
      default: false,
      index: true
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
    default: 'organized_schema',
    enum: ['organized_schema', 'manual', 'auto', 'import']
  }
}, {
  timestamps: true,
  collection: 'groups'
});

// Índices otimizados
GroupSchema.index({ groupId: 1 });
GroupSchema.index({ name: 1 });
GroupSchema.index({ subject: 1 });
GroupSchema.index({ owner: 1 });
GroupSchema.index({ 'amandaConfig.activePersonality': 1 });
GroupSchema.index({ 'amandaConfig.aiEnabled': 1 });
GroupSchema.index({ 'amandaConfig.welcomeEnabled': 1 });
GroupSchema.index({ 'amandaConfig.antilinkEnabled': 1 });
GroupSchema.index({ 'amandaConfig.antifakeEnabled': 1 });
GroupSchema.index({ 'amandaConfig.antifloodEnabled': 1 });
GroupSchema.index({ 'members.count': 1 });
GroupSchema.index({ 'stats.totalMessages': -1 });
GroupSchema.index({ 'stats.totalCommands': -1 });
GroupSchema.index({ 'stats.lastActivity': -1 });
GroupSchema.index({ 'stats.isActive': 1 });
GroupSchema.index({ 'metadata.isPublic': 1 });
GroupSchema.index({ 'metadata.isVerified': 1 });
GroupSchema.index({ migratedAt: 1 });
GroupSchema.index({ createdAt: -1 });
GroupSchema.index({ updatedAt: -1 });

// Índices compostos para consultas frequentes
GroupSchema.index({ 
  'stats.isActive': 1, 
  'amandaConfig.aiEnabled': 1, 
  'stats.lastActivity': -1 
});

GroupSchema.index({ 
  groupId: 1, 
  'amandaConfig.activePersonality': 1 
});

GroupSchema.index({ 
  'members.count': 1, 
  'stats.isActive': 1 
});

// Middleware para validação
GroupSchema.pre('save', function(next) {
  // Sincronizar name e subject
  if (this.isModified('name') && !this.isModified('subject')) {
    this.subject = this.name;
  }
  if (this.isModified('subject') && !this.isModified('name')) {
    this.name = this.subject;
  }
  
  // Atualizar contadores de membros
  this.members.count = this.members.participants.length;
  this.stats.totalMembers = this.members.participants.length;
  this.stats.totalAdmins = this.members.admins.length;
  
  // Atualizar lastActivity
  this.stats.lastActivity = new Date();
  
  next();
});

// Métodos estáticos
GroupSchema.statics.findActiveGroups = function() {
  return this.find({ 'stats.isActive': true }).sort({ 'stats.lastActivity': -1 });
};

GroupSchema.statics.findByPersonality = function(personality: string) {
  return this.find({ 
    'amandaConfig.activePersonality': personality,
    'stats.isActive': true 
  }).sort({ 'stats.lastActivity': -1 });
};

GroupSchema.statics.findWithAIEnabled = function() {
  return this.find({ 
    'amandaConfig.aiEnabled': true,
    'stats.isActive': true 
  }).sort({ 'stats.lastActivity': -1 });
};

GroupSchema.statics.findByOwner = function(owner: string) {
  return this.find({ owner }).sort({ 'stats.lastActivity': -1 });
};

GroupSchema.statics.findTopGroups = function(limit: number = 10) {
  return this.find({ 'stats.isActive': true })
    .sort({ 'stats.totalMessages': -1 })
    .limit(limit);
};

GroupSchema.statics.findPublicGroups = function() {
  return this.find({ 
    'metadata.isPublic': true,
    'stats.isActive': true 
  }).sort({ 'stats.lastActivity': -1 });
};

GroupSchema.statics.findVerifiedGroups = function() {
  return this.find({ 
    'metadata.isVerified': true,
    'stats.isActive': true 
  }).sort({ 'stats.lastActivity': -1 });
};

// Métodos de instância
GroupSchema.methods.updateActivity = function() {
  this.stats.lastActivity = new Date();
  return this.save();
};

GroupSchema.methods.incrementMessages = function(count: number = 1) {
  this.stats.totalMessages += count;
  this.stats.lastActivity = new Date();
  return this.save();
};

GroupSchema.methods.incrementCommands = function(count: number = 1) {
  this.stats.totalCommands += count;
  this.stats.lastActivity = new Date();
  return this.save();
};

GroupSchema.methods.updateMemberCount = function(count: number) {
  this.members.count = count;
  this.stats.totalMembers = count;
  this.stats.lastActivity = new Date();
  return this.save();
};

GroupSchema.methods.addMember = function(userId: string) {
  if (!this.members.participants.includes(userId)) {
    this.members.participants.push(userId);
    this.members.count = this.members.participants.length;
    this.stats.totalMembers = this.members.participants.length;
    this.stats.lastActivity = new Date();
    return this.save();
  }
  return Promise.resolve(this);
};

GroupSchema.methods.removeMember = function(userId: string) {
  this.members.participants = this.members.participants.filter((id: any) => id !== userId);
  this.members.admins = this.members.admins.filter((id: any) => id !== userId);
  this.members.count = this.members.participants.length;
  this.stats.totalMembers = this.members.participants.length;
  this.stats.totalAdmins = this.members.admins.length;
  this.stats.lastActivity = new Date();
  return this.save();
};

GroupSchema.methods.addAdmin = function(userId: string) {
  if (!this.members.admins.includes(userId)) {
    this.members.admins.push(userId);
    this.stats.totalAdmins = this.members.admins.length;
    this.stats.lastActivity = new Date();
    return this.save();
  }
  return Promise.resolve(this);
};

GroupSchema.methods.removeAdmin = function(userId: string) {
  this.members.admins = this.members.admins.filter((id: any) => id !== userId);
  this.stats.totalAdmins = this.members.admins.length;
  this.stats.lastActivity = new Date();
  return this.save();
};

GroupSchema.methods.banUser = function(userId: string) {
  if (!this.members.banned.includes(userId)) {
    this.members.banned.push(userId);
    this.removeMember(userId);
    return this.save();
  }
  return Promise.resolve(this);
};

GroupSchema.methods.unbanUser = function(userId: string) {
  this.members.banned = this.members.banned.filter((id: any) => id !== userId);
  this.stats.lastActivity = new Date();
  return this.save();
};

GroupSchema.methods.updateAmandaConfig = function(config: Partial<IGroup['amandaConfig']>) {
  this.amandaConfig = { ...this.amandaConfig, ...config };
  this.stats.lastActivity = new Date();
  return this.save();
};

GroupSchema.methods.updateProtection = function(protection: Partial<IGroup['protection']>) {
  this.protection = { ...this.protection, ...protection };
  this.stats.lastActivity = new Date();
  return this.save();
};

GroupSchema.methods.updateMessages = function(messages: Partial<IGroup['messages']>) {
  this.messages = { ...this.messages, ...messages };
  this.stats.lastActivity = new Date();
  return this.save();
};

GroupSchema.methods.updateStats = function(stats: Partial<IGroup['stats']>) {
  this.stats = { ...this.stats, ...stats };
  this.stats.lastActivity = new Date();
  return this.save();
};

GroupSchema.methods.addTag = function(tag: string) {
  if (!this.metadata.tags.includes(tag)) {
    this.metadata.tags.push(tag);
    this.stats.lastActivity = new Date();
    return this.save();
  }
  return Promise.resolve(this);
};

GroupSchema.methods.removeTag = function(tag: string) {
  this.metadata.tags = this.metadata.tags.filter((t: any) => t !== tag);
  this.stats.lastActivity = new Date();
  return this.save();
};

export const Group = mongoose.models.Group || mongoose.model<IGroup>('Group', GroupSchema);
