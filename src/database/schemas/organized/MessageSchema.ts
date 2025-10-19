import mongoose, { Schema, Document } from 'mongoose';

/**
 * 💬 MESSAGE SCHEMA ORGANIZADO - BANCO NOVO
 * 
 * Schema unificado e otimizado para mensagens no banco novo.
 * Consolida informações de mensagens, contexto e metadados.
 */

export interface IMessage extends Document {
  // Identificação básica
  msgId: string;                // ID único da mensagem
  groupId?: string;             // ID do grupo (ou null se for privado)
  from: string;                 // Remetente
  to: string;                   // Destinatário
  timestamp: Date;              // Data/hora
  
  // Conteúdo da mensagem
  content: {
    type: string;               // Tipo da mensagem
    text?: string;              // Texto (se houver)
    media?: {                   // Metadados da mídia
      mime: string;
      filename: string;
      hash: string;
      size: number;
      url?: string;
      thumbnail?: string;
      duration?: number;
      caption?: string;
      width?: number;
      height?: number;
    };
    location?: {                // Localização
      latitude: number;
      longitude: number;
      name?: string;
      address?: string;
    };
    contact?: {                 // Contato
      name: string;
      number: string;
      jid?: string;
    };
    poll?: {                    // Enquete
      name: string;
      options: string[];
      selectableCount: number;
      allowMultipleAnswers: boolean;
    };
    list?: {                    // Lista
      name: string;
      description: string;
      buttonText: string;
      sections: Array<{
        title: string;
        rows: Array<{
          id: string;
          title: string;
          description?: string;
        }>;
      }>;
    };
  };
  
  // Contexto da mensagem
  context: {
    isReply: boolean;           // Se é uma resposta
    replyToMsgId?: string;      // ID da mensagem respondida
    isForwarded: boolean;       // Se foi encaminhada
    forwardedFrom?: string;     // De onde foi encaminhada
    isBroadcast: boolean;       // Se é broadcast
    broadcastId?: string;       // ID do broadcast
    isGroupMessage: boolean;    // Se é mensagem de grupo
    isPrivateMessage: boolean;  // Se é mensagem privada
    mentions: string[];         // Lista de IDs mencionados
    quotedMsgId?: string;       // ID da mensagem citada
    reactionTo?: string;        // Se for uma reação, ID da msg reagida
    isDeleted: boolean;         // Se foi apagada
    deletedAt?: Date;           // Quando foi apagada
    deletedBy?: string;         // Quem apagou
  };
  
  // Funcionalidades da Amanda
  amanda: {
    isFromBot: boolean;         // Se é mensagem do bot
    isCommand: boolean;         // Se é um comando
    commandName?: string;       // Nome do comando (se aplicável)
    commandArgs?: string[];     // Argumentos do comando (se aplicável)
    commandCategory?: string;   // Categoria do comando
    isAIResponse: boolean;      // Se é resposta da IA
    personality?: string;       // Personalidade usada na resposta
    processingTime?: number;    // Tempo de processamento em ms
    success: boolean;           // Se o comando foi executado com sucesso
    errorMessage?: string;      // Mensagem de erro (se houver)
    userLevel: string;          // Nível do usuário (member, admin, owner)
    botLevel: string;           // Nível do bot (member, admin, owner)
  };
  
  // Estatísticas e engajamento
  engagement: {
    reactions: Array<{
      emoji: string;
      users: string[];
      count: number;
    }>;
    views: number;              // Número de visualizações
    forwards: number;           // Número de encaminhamentos
    replies: number;            // Número de respostas
    isPinned: boolean;          // Se está fixada
    pinnedAt?: Date;            // Quando foi fixada
    pinnedBy?: string;          // Quem fixou
  };
  
  // Metadados técnicos
  metadata: {
    raw: any;                   // Payload original
    userAgent?: string;         // User agent (se disponível)
    ipAddress?: string;         // IP (se disponível)
    deviceInfo?: {              // Informações do dispositivo
      platform: string;
      version: string;
      manufacturer?: string;
      model?: string;
    };
    networkInfo?: {             // Informações de rede
      connectionType: string;
      quality: string;
    };
  };
  
  // Campos de auditoria
  migratedAt: Date;             // Data da migração
  migrationSource: string;      // Fonte dos dados migrados
  isArchived: boolean;          // Se está arquivada
  retentionPolicy: string;      // Política de retenção
  
  // Timestamps
  createdAt: Date;
  updatedAt: Date;
}

const MessageSchema = new Schema<IMessage>({
  // Identificação básica
  msgId: {
    type: String,
    required: true,
    unique: true,
    index: true,
    validate: {
      validator: function(v: string) {
        return v.length >= 10 && v.length <= 100;
      },
      message: 'msgId deve ter entre 10 e 100 caracteres'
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
  from: {
    type: String,
    required: true,
    index: true,
    validate: {
      validator: function(v: string) {
        return v.endsWith('@s.whatsapp.net') || v.endsWith('@lid') || v.endsWith('@g.us');
      },
      message: 'from deve ser um JID válido'
    }
  },
  to: {
    type: String,
    required: true,
    index: true,
    validate: {
      validator: function(v: string) {
        return v.endsWith('@s.whatsapp.net') || v.endsWith('@lid') || v.endsWith('@g.us');
      },
      message: 'to deve ser um JID válido'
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
  
  // Conteúdo da mensagem
  content: {
    type: {
      type: String,
      required: true,
      enum: [
        'text', 'image', 'video', 'audio', 'document', 'sticker', 
        'location', 'contact', 'reaction', 'system', 'notification',
        'group_invite', 'call', 'poll', 'list', 'button', 'template'
      ],
      index: true
    },
    text: {
      type: String,
      maxlength: 10000,
      validate: {
        validator: function(v: string) {
          return !v || v.trim().length > 0;
        },
        message: 'texto não pode estar vazio se fornecido'
      }
    },
    media: {
      mime: {
        type: String,
        maxlength: 100
      },
      filename: {
        type: String,
        maxlength: 255
      },
      hash: {
        type: String,
        maxlength: 64
      },
      size: {
        type: Number,
        min: 0,
        max: 100000000 // 100MB
      },
      url: {
        type: String,
        maxlength: 500,
        validate: {
          validator: function(v: string) {
            return !v || /^https?:\/\/.+/.test(v);
          },
          message: 'URL da mídia deve ser uma URL válida'
        }
      },
      thumbnail: {
        type: String,
        maxlength: 500,
        validate: {
          validator: function(v: string) {
            return !v || /^https?:\/\/.+/.test(v);
          },
          message: 'URL do thumbnail deve ser uma URL válida'
        }
      },
      duration: {
        type: Number,
        min: 0,
        max: 3600 // 1 hora
      },
      caption: {
        type: String,
        maxlength: 1000
      },
      width: {
        type: Number,
        min: 0,
        max: 10000
      },
      height: {
        type: Number,
        min: 0,
        max: 10000
      }
    },
    location: {
      latitude: {
        type: Number,
        min: -90,
        max: 90
      },
      longitude: {
        type: Number,
        min: -180,
        max: 180
      },
      name: {
        type: String,
        maxlength: 200
      },
      address: {
        type: String,
        maxlength: 500
      }
    },
    contact: {
      name: {
        type: String,
        maxlength: 100
      },
      number: {
        type: String,
        maxlength: 20
      },
      jid: {
        type: String,
        validate: {
          validator: function(v: string) {
            return !v || v.endsWith('@s.whatsapp.net') || v.endsWith('@lid');
          },
          message: 'JID do contato deve ser válido'
        }
      }
    },
    poll: {
      name: {
        type: String,
        maxlength: 200
      },
      options: [{
        type: String,
        maxlength: 100
      }],
      selectableCount: {
        type: Number,
        min: 1,
        max: 10
      },
      allowMultipleAnswers: {
        type: Boolean,
        default: false
      }
    },
    list: {
      name: {
        type: String,
        maxlength: 200
      },
      description: {
        type: String,
        maxlength: 500
      },
      buttonText: {
        type: String,
        maxlength: 50
      },
      sections: [{
        title: {
          type: String,
          maxlength: 100
        },
        rows: [{
          id: {
            type: String,
            maxlength: 50
          },
          title: {
            type: String,
            maxlength: 100
          },
          description: {
            type: String,
            maxlength: 200
          }
        }]
      }]
    }
  },
  
  // Contexto da mensagem
  context: {
    isReply: {
      type: Boolean,
      default: false,
      index: true
    },
    replyToMsgId: {
      type: String,
      index: true,
      validate: {
        validator: function(v: string) {
          return !v || (v.length >= 10 && v.length <= 100);
        },
        message: 'replyToMsgId deve ter entre 10 e 100 caracteres'
      }
    },
    isForwarded: {
      type: Boolean,
      default: false,
      index: true
    },
    forwardedFrom: {
      type: String,
      validate: {
        validator: function(v: string) {
          return !v || v.endsWith('@s.whatsapp.net') || v.endsWith('@lid') || v.endsWith('@g.us');
        },
        message: 'forwardedFrom deve ser um JID válido'
      }
    },
    isBroadcast: {
      type: Boolean,
      default: false,
      index: true
    },
    broadcastId: {
      type: String,
      maxlength: 100
    },
    isGroupMessage: {
      type: Boolean,
      default: false,
      index: true
    },
    isPrivateMessage: {
      type: Boolean,
      default: false,
      index: true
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
    quotedMsgId: {
      type: String,
      index: true,
      validate: {
        validator: function(v: string) {
          return !v || (v.length >= 10 && v.length <= 100);
        },
        message: 'quotedMsgId deve ter entre 10 e 100 caracteres'
      }
    },
    reactionTo: {
      type: String,
      index: true,
      validate: {
        validator: function(v: string) {
          return !v || (v.length >= 10 && v.length <= 100);
        },
        message: 'reactionTo deve ter entre 10 e 100 caracteres'
      }
    },
    isDeleted: {
      type: Boolean,
      default: false,
      index: true
    },
    deletedAt: {
      type: Date,
      index: true
    },
    deletedBy: {
      type: String,
      validate: {
        validator: function(v: string) {
          return !v || v.endsWith('@s.whatsapp.net') || v.endsWith('@lid');
        },
        message: 'deletedBy deve ser um JID válido'
      }
    }
  },
  
  // Funcionalidades da Amanda
  amanda: {
    isFromBot: {
      type: Boolean,
      default: false,
      index: true
    },
    isCommand: {
      type: Boolean,
      default: false,
      index: true
    },
    commandName: {
      type: String,
      maxlength: 50,
      validate: {
        validator: function(v: string) {
          return !v || /^[a-zA-Z0-9_]+$/.test(v);
        },
        message: 'commandName deve conter apenas letras, números e underscore'
      }
    },
    commandArgs: [{
      type: String,
      maxlength: 200
    }],
    commandCategory: {
      type: String,
      enum: [
        'admin', 'user', 'owner', 'utility', 'entertainment', 
        'music', 'download', 'ai', 'brincadeiras', 'misc', 
        'info', 'general', 'utils'
      ]
    },
    isAIResponse: {
      type: Boolean,
      default: false,
      index: true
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
    processingTime: {
      type: Number,
      min: 0,
      max: 30000,
      validate: {
        validator: function(v: number) {
          return !v || (v >= 0 && v <= 30000);
        },
        message: 'processingTime deve ser entre 0 e 30000ms'
      }
    },
    success: {
      type: Boolean,
      default: true,
      index: true
    },
    errorMessage: {
      type: String,
      maxlength: 1000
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
    }
  },
  
  // Estatísticas e engajamento
  engagement: {
    reactions: [{
      emoji: {
        type: String,
        maxlength: 10
      },
      users: [{
        type: String,
        validate: {
          validator: function(v: string) {
            return v.endsWith('@s.whatsapp.net') || v.endsWith('@lid');
          },
          message: 'users deve conter JIDs válidos'
        }
      }],
      count: {
        type: Number,
        default: 0,
        min: 0
      }
    }],
    views: {
      type: Number,
      default: 0,
      min: 0,
      index: true
    },
    forwards: {
      type: Number,
      default: 0,
      min: 0,
      index: true
    },
    replies: {
      type: Number,
      default: 0,
      min: 0,
      index: true
    },
    isPinned: {
      type: Boolean,
      default: false,
      index: true
    },
    pinnedAt: {
      type: Date,
      index: true
    },
    pinnedBy: {
      type: String,
      validate: {
        validator: function(v: string) {
          return !v || v.endsWith('@s.whatsapp.net') || v.endsWith('@lid');
        },
        message: 'pinnedBy deve ser um JID válido'
      }
    }
  },
  
  // Metadados técnicos
  metadata: {
    raw: {
      type: Schema.Types.Mixed,
      default: {}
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
    },
    deviceInfo: {
      platform: {
        type: String,
        maxlength: 50
      },
      version: {
        type: String,
        maxlength: 50
      },
      manufacturer: {
        type: String,
        maxlength: 50
      },
      model: {
        type: String,
        maxlength: 50
      }
    },
    networkInfo: {
      connectionType: {
        type: String,
        enum: ['wifi', 'cellular', 'ethernet', 'unknown']
      },
      quality: {
        type: String,
        enum: ['excellent', 'good', 'fair', 'poor']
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
    default: 'organized_schema',
    enum: ['organized_schema', 'manual', 'auto', 'import']
  },
  isArchived: {
    type: Boolean,
    default: false,
    index: true
  },
  retentionPolicy: {
    type: String,
    enum: ['short', 'medium', 'long', 'permanent'],
    default: 'medium',
    index: true
  }
}, {
  timestamps: true,
  collection: 'messages'
});

// Índices otimizados
MessageSchema.index({ msgId: 1 });
MessageSchema.index({ groupId: 1, timestamp: -1 });
MessageSchema.index({ from: 1, timestamp: -1 });
MessageSchema.index({ to: 1, timestamp: -1 });
MessageSchema.index({ timestamp: -1 });
MessageSchema.index({ 'content.type': 1, timestamp: -1 });
MessageSchema.index({ 'amanda.isFromBot': 1, timestamp: -1 });
MessageSchema.index({ 'amanda.isCommand': 1, timestamp: -1 });
MessageSchema.index({ 'amanda.commandName': 1, timestamp: -1 });
MessageSchema.index({ 'amanda.isAIResponse': 1, timestamp: -1 });
MessageSchema.index({ 'amanda.personality': 1, timestamp: -1 });
MessageSchema.index({ 'context.isReply': 1, timestamp: -1 });
MessageSchema.index({ 'context.isForwarded': 1, timestamp: -1 });
MessageSchema.index({ 'context.isGroupMessage': 1, timestamp: -1 });
MessageSchema.index({ 'context.isPrivateMessage': 1, timestamp: -1 });
MessageSchema.index({ 'context.isDeleted': 1, timestamp: -1 });
MessageSchema.index({ 'engagement.isPinned': 1, timestamp: -1 });
MessageSchema.index({ migratedAt: 1 });
MessageSchema.index({ isArchived: 1, timestamp: -1 });
MessageSchema.index({ retentionPolicy: 1, timestamp: -1 });
MessageSchema.index({ createdAt: -1 });
MessageSchema.index({ updatedAt: -1 });

// Índices compostos para consultas frequentes
MessageSchema.index({ 
  groupId: 1, 
  'amanda.isFromBot': 1, 
  timestamp: -1 
});

MessageSchema.index({ 
  from: 1, 
  'amanda.personality': 1, 
  timestamp: -1 
});

MessageSchema.index({ 
  groupId: 1, 
  'amanda.isAIResponse': 1, 
  timestamp: -1 
});

MessageSchema.index({ 
  'amanda.isCommand': 1, 
  'amanda.commandName': 1, 
  timestamp: -1 
});

MessageSchema.index({ 
  groupId: 1, 
  'content.type': 1, 
  timestamp: -1 
});

// Índice TTL para limpeza automática baseado na política de retenção
MessageSchema.index({ 
  timestamp: 1 
}, { 
  expireAfterSeconds: 0,
  partialFilterExpression: {
    retentionPolicy: { $in: ['short', 'medium'] }
  }
});

// Middleware para validação
MessageSchema.pre('save', function(next) {
  // Determinar se é mensagem de grupo ou privada
  if (this.groupId) {
    this.context.isGroupMessage = true;
    this.context.isPrivateMessage = false;
  } else {
    this.context.isGroupMessage = false;
    this.context.isPrivateMessage = true;
  }
  
  // Determinar se é resposta
  this.context.isReply = !!(this.context.replyToMsgId || this.context.quotedMsgId);
  
  // Atualizar contadores de reações
  this.engagement.reactions.forEach(reaction => {
    reaction.count = reaction.users.length;
  });
  
  next();
});

// Métodos estáticos
MessageSchema.statics.findByGroup = function(groupId: string, limit: number = 100) {
  return this.find({ groupId })
    .sort({ timestamp: -1 })
    .limit(limit);
};

MessageSchema.statics.findByUser = function(userId: string, limit: number = 100) {
  return this.find({ from: userId })
    .sort({ timestamp: -1 })
    .limit(limit);
};

MessageSchema.statics.findBotMessages = function(groupId?: string, limit: number = 100) {
  const filter: any = { 'amanda.isFromBot': true };
  if (groupId) filter.groupId = groupId;
  
  return this.find(filter)
    .sort({ timestamp: -1 })
    .limit(limit);
};

MessageSchema.statics.findAIResponses = function(groupId?: string, limit: number = 100) {
  const filter: any = { 'amanda.isAIResponse': true };
  if (groupId) filter.groupId = groupId;
  
  return this.find(filter)
    .sort({ timestamp: -1 })
    .limit(limit);
};

MessageSchema.statics.findCommands = function(groupId?: string, limit: number = 100) {
  const filter: any = { 'amanda.isCommand': true };
  if (groupId) filter.groupId = groupId;
  
  return this.find(filter)
    .sort({ timestamp: -1 })
    .limit(limit);
};

MessageSchema.statics.findByPersonality = function(personality: string, limit: number = 100) {
  return this.find({ 'amanda.personality': personality })
    .sort({ timestamp: -1 })
    .limit(limit);
};

MessageSchema.statics.findMediaMessages = function(groupId?: string, limit: number = 100) {
  const filter: any = { 
    'content.type': { 
      $in: ['image', 'video', 'audio', 'document', 'sticker'] 
    } 
  };
  if (groupId) filter.groupId = groupId;
  
  return this.find(filter)
    .sort({ timestamp: -1 })
    .limit(limit);
};

MessageSchema.statics.findReplies = function(msgId: string, limit: number = 100) {
  return this.find({ 
    $or: [
      { 'context.replyToMsgId': msgId },
      { 'context.quotedMsgId': msgId }
    ]
  })
    .sort({ timestamp: -1 })
    .limit(limit);
};

MessageSchema.statics.findReactions = function(msgId: string) {
  return this.find({ 'context.reactionTo': msgId });
};

MessageSchema.statics.findPinnedMessages = function(groupId?: string) {
  const filter: any = { 'engagement.isPinned': true };
  if (groupId) filter.groupId = groupId;
  
  return this.find(filter).sort({ 'engagement.pinnedAt': -1 });
};

MessageSchema.statics.getTopMessages = function(groupId?: string, limit: number = 10) {
  const filter: any = {};
  if (groupId) filter.groupId = groupId;
  
  return this.find(filter)
    .sort({ 'engagement.views': -1 })
    .limit(limit);
};

// Métodos de instância
MessageSchema.methods.markAsDeleted = function(deletedBy?: string) {
  this.context.isDeleted = true;
  this.context.deletedAt = new Date();
  if (deletedBy) {
    this.context.deletedBy = deletedBy;
  }
  return this.save();
};

MessageSchema.methods.restore = function() {
  this.context.isDeleted = false;
  this.context.deletedAt = undefined;
  this.context.deletedBy = undefined;
  return this.save();
};

MessageSchema.methods.archive = function() {
  this.isArchived = true;
  return this.save();
};

MessageSchema.methods.unarchive = function() {
  this.isArchived = false;
  return this.save();
};

MessageSchema.methods.setRetentionPolicy = function(policy: 'short' | 'medium' | 'long' | 'permanent') {
  this.retentionPolicy = policy;
  return this.save();
};

MessageSchema.methods.pin = function(pinnedBy: string) {
  this.engagement.isPinned = true;
  this.engagement.pinnedAt = new Date();
  this.engagement.pinnedBy = pinnedBy;
  return this.save();
};

MessageSchema.methods.unpin = function() {
  this.engagement.isPinned = false;
  this.engagement.pinnedAt = undefined;
  this.engagement.pinnedBy = undefined;
  return this.save();
};

MessageSchema.methods.addReaction = function(emoji: string, userId: string) {
  let reaction = this.engagement.reactions.find((r: any) => r.emoji === emoji);
  
  if (!reaction) {
    reaction = {
      emoji,
      users: [],
      count: 0
    };
    this.engagement.reactions.push(reaction);
  }
  
  if (!reaction.users.includes(userId)) {
    reaction.users.push(userId);
    reaction.count = reaction.users.length;
  }
  
  return this.save();
};

MessageSchema.methods.removeReaction = function(emoji: string, userId: string) {
  const reaction = this.engagement.reactions.find((r: any) => r.emoji === emoji);
  
  if (reaction) {
    reaction.users = reaction.users.filter((id: any) => id !== userId);
    reaction.count = reaction.users.length;
    
    // Remover reação se não há mais usuários
    if (reaction.users.length === 0) {
      this.engagement.reactions = this.engagement.reactions.filter((r: any) => r.emoji !== emoji);
    }
  }
  
  return this.save();
};

MessageSchema.methods.incrementViews = function(count: number = 1) {
  this.engagement.views += count;
  return this.save();
};

MessageSchema.methods.incrementForwards = function(count: number = 1) {
  this.engagement.forwards += count;
  return this.save();
};

MessageSchema.methods.incrementReplies = function(count: number = 1) {
  this.engagement.replies += count;
  return this.save();
};

MessageSchema.methods.markAsCommand = function(commandName: string, args?: string[], category?: string) {
  this.amanda.isCommand = true;
  this.amanda.commandName = commandName;
  if (args) this.amanda.commandArgs = args;
  if (category) this.amanda.commandCategory = category;
  return this.save();
};

MessageSchema.methods.markAsAIResponse = function(personality?: string, processingTime?: number) {
  this.amanda.isAIResponse = true;
  this.amanda.isFromBot = true;
  if (personality) this.amanda.personality = personality;
  if (processingTime) this.amanda.processingTime = processingTime;
  return this.save();
};

MessageSchema.methods.markAsFailed = function(errorMessage: string) {
  this.amanda.success = false;
  this.amanda.errorMessage = errorMessage;
  return this.save();
};

MessageSchema.methods.markAsSuccessful = function() {
  this.amanda.success = true;
  this.amanda.errorMessage = undefined;
  return this.save();
};

export const Message = mongoose.models.Message || mongoose.model<IMessage>('Message', MessageSchema);
