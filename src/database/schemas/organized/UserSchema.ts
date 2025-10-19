import mongoose, { Schema, Document } from 'mongoose';

/**
 * 👤 USER SCHEMA ORGANIZADO - BANCO NOVO
 * 
 * Schema unificado e otimizado para usuários no banco novo.
 * Consolida informações de usuários, perfis e sessões.
 */

export interface IUser extends Document {
  // Identificação básica
  id: string;                   // ID completo no WhatsApp (ex: 5511999999999@s.whatsapp.net)
  number: string;               // Número do telefone
  pushName?: string;            // Nome exibido
  displayName?: string;         // Nome personalizado
  isBot: boolean;               // Se for um bot
  isOwner: boolean;             // Se é dono do bot
  isGlobalAdmin: boolean;       // Se é administrador global
  
  // Informações de perfil
  profile: {
    bio?: string;               // Biografia
    profilePicUrl?: string;     // Foto de perfil
    lastSeen?: Date;            // Última vez que foi visto
    status?: string;            // Status personalizado
    location?: string;          // Localização
    birthDate?: Date;           // Data de nascimento
    age?: number;               // Idade calculada
    gender?: string;            // Gênero
    relationship?: string;      // Estado civil
    sexuality?: string;         // Sexualidade
    pronouns?: string[];        // Pronomes
    sign?: string;              // Signo
    team?: string;              // Time de futebol
    height?: number;            // Altura
    instagram?: string;         // Instagram
    curiosity?: string[];       // Curiosidades
  };
  
  // Configurações de usuário
  preferences: {
    language: string;           // Idioma preferido
    timezone: string;           // Fuso horário
    notifications: boolean;     // Se quer receber notificações
    privacy: {
      showLastSeen: boolean;
      showProfilePic: boolean;
      showStatus: boolean;
      showBio: boolean;
    };
    ai: {
      preferredPersonality?: string;  // Personalidade preferida da IA
      autoReply: boolean;             // Auto-resposta
      contextAwareness: boolean;      // Consciência de contexto
    };
  };
  
  // Estatísticas
  stats: {
    totalMessages: number;        // Total de mensagens enviadas
    totalCommands: number;        // Total de comandos executados
    totalGroups: number;          // Total de grupos onde está presente
    totalReactions: number;       // Total de reações dadas
    totalReactionsReceived: number; // Total de reações recebidas
    lastActivity: Date;           // Última atividade
    joinDate: Date;              // Data de entrada no sistema
    isActive: boolean;           // Se está ativo
  };
  
  // Relacionamentos sociais
  social: {
    friends: string[];           // Lista de amigos
    blocked: string[];           // Lista de bloqueados
    crushes: string[];           // Crushes
    matches: string[];           // Matches
    rivals: string[];            // Rivais
    enemies: string[];           // Inimigos
    bff: string[];               // Melhores amigos
  };
  
  // Sistema de avisos e moderação
  moderation: {
    warnings: number;            // Número de avisos
    isMuted: boolean;           // Se está mutado
    muteExpires?: Date;         // Expiração do mute
    isBlocked: boolean;         // Se está bloqueado
    blockReason?: string;       // Motivo do bloqueio
    isVerified: boolean;        // Se é verificado
  };
  
  // Campos de auditoria
  migratedAt: Date;             // Data da migração
  migrationSource: string;      // Fonte dos dados migrados
  
  // Timestamps
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>({
  // Identificação básica
  id: {
    type: String,
    required: true,
    unique: true,
    index: true,
    validate: {
      validator: function(v: string) {
        return v.endsWith('@s.whatsapp.net') || v.endsWith('@lid') || v.endsWith('@g.us');
      },
      message: 'ID deve terminar com @s.whatsapp.net, @lid ou @g.us'
    }
  },
  number: {
    type: String,
    required: true,
    index: true,
    validate: {
      validator: function(v: string) {
        return /^[0-9]+$/.test(v) && v.length >= 10 && v.length <= 15;
      },
      message: 'Número deve conter apenas dígitos e ter entre 10 e 15 caracteres'
    }
  },
  pushName: {
    type: String,
    trim: true,
    maxlength: 100,
    index: true
  },
  displayName: {
    type: String,
    trim: true,
    maxlength: 100,
    index: true
  },
  isBot: {
    type: Boolean,
    default: false,
    index: true
  },
  isOwner: {
    type: Boolean,
    default: false,
    index: true
  },
  isGlobalAdmin: {
    type: Boolean,
    default: false,
    index: true
  },
  
  // Informações de perfil
  profile: {
    bio: {
      type: String,
      trim: true,
      maxlength: 500
    },
    profilePicUrl: {
      type: String,
      maxlength: 500,
      validate: {
        validator: function(v: string) {
          return !v || /^https?:\/\/.+/.test(v);
        },
        message: 'URL da foto de perfil deve ser uma URL válida'
      }
    },
    lastSeen: {
      type: Date,
      index: true
    },
    status: {
      type: String,
      trim: true,
      maxlength: 200
    },
    location: {
      type: String,
      trim: true,
      maxlength: 100
    },
    birthDate: {
      type: Date
    },
    age: {
      type: Number,
      min: 0,
      max: 150
    },
    gender: {
      type: String,
      enum: ['masculino', 'feminino', 'outro', 'prefiro_não_dizer']
    },
    relationship: {
      type: String,
      enum: ['solteiro', 'namorando', 'casado', 'divorciado', 'viúvo', 'prefiro_não_dizer']
    },
    sexuality: {
      type: String,
      enum: ['heterossexual', 'homossexual', 'bissexual', 'pansexual', 'assexual', 'prefiro_não_dizer']
    },
    pronouns: [{
      type: String,
      trim: true
    }],
    sign: {
      type: String,
      enum: ['aries', 'touro', 'gemeos', 'cancer', 'leao', 'virgem', 'libra', 'escorpiao', 'sagitario', 'capricornio', 'aquario', 'peixes']
    },
    team: {
      type: String,
      trim: true,
      maxlength: 100
    },
    height: {
      type: Number,
      min: 50,
      max: 250
    },
    instagram: {
      type: String,
      trim: true,
      maxlength: 100
    },
    curiosity: [{
      type: String,
      trim: true,
      maxlength: 200
    }]
  },
  
  // Configurações de usuário
  preferences: {
    language: {
      type: String,
      default: 'pt-BR',
      enum: ['pt-BR', 'en-US', 'es-ES', 'fr-FR'],
      index: true
    },
    timezone: {
      type: String,
      default: 'America/Sao_Paulo',
      index: true
    },
    notifications: {
      type: Boolean,
      default: true,
      index: true
    },
    privacy: {
      showLastSeen: {
        type: Boolean,
        default: true
      },
      showProfilePic: {
        type: Boolean,
        default: true
      },
      showStatus: {
        type: Boolean,
        default: true
      },
      showBio: {
        type: Boolean,
        default: true
      }
    },
    ai: {
      preferredPersonality: {
        type: String,
        enum: [
          'padrao', 'amante', 'casada', 'desviada', 'macumbeira', 'cartomante', 
          'astrologa', 'coach_quantica', 'anitta', 'patroa', 'policial', 
          'faria_limer', 'dr_fritz', 'crente', 'nerd', 'tia', 'morty', 
          'fofoqueira', 'cupido', 'dona_do_jogo', 'tim_vendas', 'submissa', 
          'group', 'default', 'sys_light', 'private'
        ]
      },
      autoReply: {
        type: Boolean,
        default: true
      },
      contextAwareness: {
        type: Boolean,
        default: true
      }
    }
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
    totalGroups: {
      type: Number,
      default: 0,
      min: 0,
      index: true
    },
    totalReactions: {
      type: Number,
      default: 0,
      min: 0,
      index: true
    },
    totalReactionsReceived: {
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
    joinDate: {
      type: Date,
      default: Date.now,
      index: true
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true
    }
  },
  
  // Relacionamentos sociais
  social: {
    friends: [{
      type: String,
      validate: {
        validator: function(v: string) {
          return v.endsWith('@s.whatsapp.net') || v.endsWith('@lid');
        },
        message: 'Friends deve conter JIDs válidos'
      }
    }],
    blocked: [{
      type: String,
      validate: {
        validator: function(v: string) {
          return v.endsWith('@s.whatsapp.net') || v.endsWith('@lid');
        },
        message: 'Blocked deve conter JIDs válidos'
      }
    }],
    crushes: [{
      type: String,
      validate: {
        validator: function(v: string) {
          return v.endsWith('@s.whatsapp.net') || v.endsWith('@lid');
        },
        message: 'Crushes deve conter JIDs válidos'
      }
    }],
    matches: [{
      type: String,
      validate: {
        validator: function(v: string) {
          return v.endsWith('@s.whatsapp.net') || v.endsWith('@lid');
        },
        message: 'Matches deve conter JIDs válidos'
      }
    }],
    rivals: [{
      type: String,
      validate: {
        validator: function(v: string) {
          return v.endsWith('@s.whatsapp.net') || v.endsWith('@lid');
        },
        message: 'Rivals deve conter JIDs válidos'
      }
    }],
    enemies: [{
      type: String,
      validate: {
        validator: function(v: string) {
          return v.endsWith('@s.whatsapp.net') || v.endsWith('@lid');
        },
        message: 'Enemies deve conter JIDs válidos'
      }
    }],
    bff: [{
      type: String,
      validate: {
        validator: function(v: string) {
          return v.endsWith('@s.whatsapp.net') || v.endsWith('@lid');
        },
        message: 'BFF deve conter JIDs válidos'
      }
    }]
  },
  
  // Sistema de avisos e moderação
  moderation: {
    warnings: {
      type: Number,
      default: 0,
      min: 0,
      max: 10,
      index: true
    },
    isMuted: {
      type: Boolean,
      default: false,
      index: true
    },
    muteExpires: {
      type: Date,
      index: true
    },
    isBlocked: {
      type: Boolean,
      default: false,
      index: true
    },
    blockReason: {
      type: String,
      trim: true,
      maxlength: 500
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
  collection: 'users'
});

// Índices otimizados
UserSchema.index({ id: 1 });
UserSchema.index({ number: 1 });
UserSchema.index({ pushName: 1 });
UserSchema.index({ displayName: 1 });
UserSchema.index({ isBot: 1 });
UserSchema.index({ isOwner: 1 });
UserSchema.index({ isGlobalAdmin: 1 });
UserSchema.index({ 'profile.lastSeen': 1 });
UserSchema.index({ 'preferences.language': 1 });
UserSchema.index({ 'preferences.timezone': 1 });
UserSchema.index({ 'stats.totalMessages': -1 });
UserSchema.index({ 'stats.totalCommands': -1 });
UserSchema.index({ 'stats.lastActivity': -1 });
UserSchema.index({ 'stats.isActive': 1 });
UserSchema.index({ 'moderation.warnings': 1 });
UserSchema.index({ 'moderation.isMuted': 1 });
UserSchema.index({ 'moderation.isBlocked': 1 });
UserSchema.index({ 'moderation.isVerified': 1 });
UserSchema.index({ migratedAt: 1 });
UserSchema.index({ createdAt: -1 });
UserSchema.index({ updatedAt: -1 });

// Índices compostos para consultas frequentes
UserSchema.index({ 
  'stats.isActive': 1, 
  'stats.lastActivity': -1 
});

UserSchema.index({ 
  isGlobalAdmin: 1, 
  'stats.isActive': 1 
});

UserSchema.index({ 
  'moderation.isBlocked': 1, 
  'stats.isActive': 1 
});

// Middleware para validação
UserSchema.pre('save', function(next) {
  // Extrair número do ID se não fornecido
  if (!this.number && this.id) {
    this.number = this.id.split('@')[0];
  }
  
  // Calcular idade se birthDate for fornecido
  if (this.profile.birthDate && !this.profile.age) {
    const today = new Date();
    const birthDate = new Date(this.profile.birthDate);
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    
    this.profile.age = age;
  }
  
  // Definir displayName se não fornecido
  if (!this.displayName && this.pushName) {
    this.displayName = this.pushName;
  }
  
  // Atualizar lastActivity
  this.stats.lastActivity = new Date();
  
  next();
});

// Métodos estáticos
UserSchema.statics.findActiveUsers = function() {
  return this.find({ 'stats.isActive': true }).sort({ 'stats.lastActivity': -1 });
};

UserSchema.statics.findBots = function() {
  return this.find({ isBot: true, 'stats.isActive': true }).sort({ 'stats.lastActivity': -1 });
};

UserSchema.statics.findAdmins = function() {
  return this.find({ 
    $or: [{ isOwner: true }, { isGlobalAdmin: true }],
    'stats.isActive': true 
  }).sort({ 'stats.lastActivity': -1 });
};

UserSchema.statics.findByNumber = function(number: string) {
  return this.findOne({ 
    number: number,
    'stats.isActive': true 
  });
};

UserSchema.statics.findByPartialNumber = function(partialNumber: string) {
  return this.find({ 
    number: { $regex: partialNumber, $options: 'i' },
    'stats.isActive': true 
  }).sort({ 'stats.lastActivity': -1 });
};

UserSchema.statics.findByPushName = function(pushName: string) {
  return this.find({ 
    pushName: { $regex: pushName, $options: 'i' },
    'stats.isActive': true 
  }).sort({ 'stats.lastActivity': -1 });
};

UserSchema.statics.findTopUsers = function(limit: number = 10) {
  return this.find({ 'stats.isActive': true })
    .sort({ 'stats.totalMessages': -1 })
    .limit(limit);
};

// Métodos de instância
UserSchema.methods.updateActivity = function() {
  this.stats.lastActivity = new Date();
  return this.save();
};

UserSchema.methods.incrementMessages = function(count: number = 1) {
  this.stats.totalMessages += count;
  this.stats.lastActivity = new Date();
  return this.save();
};

UserSchema.methods.incrementCommands = function(count: number = 1) {
  this.stats.totalCommands += count;
  this.stats.lastActivity = new Date();
  return this.save();
};

UserSchema.methods.incrementGroups = function(count: number = 1) {
  this.stats.totalGroups += count;
  this.stats.lastActivity = new Date();
  return this.save();
};

UserSchema.methods.incrementReactions = function(count: number = 1) {
  this.stats.totalReactions += count;
  this.stats.lastActivity = new Date();
  return this.save();
};

UserSchema.methods.incrementReactionsReceived = function(count: number = 1) {
  this.stats.totalReactionsReceived += count;
  this.stats.lastActivity = new Date();
  return this.save();
};

UserSchema.methods.updateLastSeen = function() {
  this.profile.lastSeen = new Date();
  this.stats.lastActivity = new Date();
  return this.save();
};

UserSchema.methods.setAsAdmin = function() {
  this.isGlobalAdmin = true;
  this.stats.lastActivity = new Date();
  return this.save();
};

UserSchema.methods.removeAsAdmin = function() {
  this.isGlobalAdmin = false;
  this.stats.lastActivity = new Date();
  return this.save();
};

UserSchema.methods.block = function(reason?: string) {
  this.moderation.isBlocked = true;
  if (reason) this.moderation.blockReason = reason;
  this.stats.lastActivity = new Date();
  return this.save();
};

UserSchema.methods.unblock = function() {
  this.moderation.isBlocked = false;
  this.moderation.blockReason = undefined;
  this.stats.lastActivity = new Date();
  return this.save();
};

UserSchema.methods.mute = function(duration?: number) {
  this.moderation.isMuted = true;
  if (duration) {
    this.moderation.muteExpires = new Date(Date.now() + duration);
  }
  this.stats.lastActivity = new Date();
  return this.save();
};

UserSchema.methods.unmute = function() {
  this.moderation.isMuted = false;
  this.moderation.muteExpires = undefined;
  this.stats.lastActivity = new Date();
  return this.save();
};

UserSchema.methods.addWarning = function() {
  this.moderation.warnings += 1;
  this.stats.lastActivity = new Date();
  return this.save();
};

UserSchema.methods.clearWarnings = function() {
  this.moderation.warnings = 0;
  this.stats.lastActivity = new Date();
  return this.save();
};

UserSchema.methods.verify = function() {
  this.moderation.isVerified = true;
  this.stats.lastActivity = new Date();
  return this.save();
};

UserSchema.methods.unverify = function() {
  this.moderation.isVerified = false;
  this.stats.lastActivity = new Date();
  return this.save();
};

UserSchema.methods.updatePreferences = function(preferences: Partial<IUser['preferences']>) {
  this.preferences = { ...this.preferences, ...preferences };
  this.stats.lastActivity = new Date();
  return this.save();
};

UserSchema.methods.updateProfile = function(profile: Partial<IUser['profile']>) {
  this.profile = { ...this.profile, ...profile };
  this.stats.lastActivity = new Date();
  return this.save();
};

UserSchema.methods.addSocialConnection = function(type: keyof IUser['social'], userId: string) {
  if (!this.social[type].includes(userId)) {
    this.social[type].push(userId);
    this.stats.lastActivity = new Date();
    return this.save();
  }
  return Promise.resolve(this);
};

UserSchema.methods.removeSocialConnection = function(type: keyof IUser['social'], userId: string) {
  this.social[type] = this.social[type].filter((id: any) => id !== userId);
  this.stats.lastActivity = new Date();
  return this.save();
};

export const User = mongoose.models.User || mongoose.model<IUser>('User', UserSchema);
