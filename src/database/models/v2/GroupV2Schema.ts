import mongoose, { Schema, Document } from 'mongoose';

export interface IGroupV2 extends Document {
  groupId: string;
  name: string;
  subject: string;
  owner: string;
  description: string;
  inviteCode: string;
  createdAtPlatform: Date;
  settings: {
    whoCanSendMessages: 'everyone' | 'admins' | 'all';
    whoCanChangeInfo: 'everyone' | 'admins';
    whoCanAddMembers: 'everyone' | 'admins';
    whoCanRemoveMembers: 'everyone' | 'admins';
    whoCanPromote: 'everyone' | 'admins';
    whoCanDemote: 'everyone' | 'admins';
    prefix: string;
    aiEnabled: boolean;
    welcomeEnabled: boolean;
    goodbyeEnabled: boolean;
    antilinkEnabled: boolean;
    antifakeEnabled: boolean;
    antifloodEnabled: boolean;
    autoReplyEnabled: boolean;
    anonimatoEnabled: boolean;
    autostickerEnabled: boolean;
    stickerEnabled: boolean;
    musicEnabled: boolean;
    revealDeletedEnabled: boolean;
    activePersonality: string;
    disabledCommands: string[];
    blacklist: string[];
    wordFilter: string[];
  };
  participantCount: number;
  participants: {
    total: number;
    admins: number;
    members: number;
    adminsList: string[];
    membersList: string[];
  };
  lastSync: Date;
  metadataRaw: Record<string, unknown>;
  createdAt: Date;
  migrationSource: string;
  migratedAt: Date;
  totalMessages: number;
  totalCommands: number;
  isActive: boolean;
  updatedAt: Date;
  admins: string[];
  stats: {
    totalMessages: number;
    totalCommands: number;
    totalMembers: number;
    totalAdmins: number;
    lastActivity: Date;
    isActive: boolean;
    peakActivityHour: number;
    mostActiveUser: string;
    mostUsedCommand: string;
    mostUsedPersonality: string;
  };
  messages: {
    welcome: {
      enabled: boolean;
      message: string;
    };
    goodbye: {
      enabled: boolean;
      message: string;
    };
    rules: string;
    description: string;
  };
  metadata: {
    raw: any;
    tags: string[];
    category: string;
    isPublic: boolean;
    isVerified: boolean;
  };
  // Campos para stickers personalizados
  customStickers: {
    removeSticker: string;
    banSticker: string;
    muteSticker: string;
  };
  // ✅ NOVO: Histórico de entrada/saída de membros por grupo
  memberHistory: {
    participantId: string;
    action: 'joined' | 'left';
    timestamp: Date;
    groupId: string;
  }[];
}

const GroupV2Schema = new Schema<IGroupV2>({
  groupId: {
    type: String,
    required: true,
    unique: true,
    validate: {
      validator: function(v: string) {
        return v.endsWith('@g.us');
      },
      message: 'GroupId deve terminar com @g.us'
    }
  },
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200
  },
  subject: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200
  },
  owner: {
    type: String,
    required: true,
    validate: {
      validator: function(v: string) {
        return v.endsWith('@s.whatsapp.net') || v.endsWith('@lid');
      },
      message: 'Owner deve terminar com @s.whatsapp.net ou @lid'
    }
  },
  createdAtPlatform: {
    type: Date,
    default: Date.now
  },
  description: {
    type: String,
    trim: true,
    maxlength: 5000
  },
  settings: {
    whoCanSendMessages: {
      type: String,
      enum: ['everyone', 'admins', 'all'],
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
    whoCanPromote: {
      type: String,
      enum: ['everyone', 'admins'],
      default: 'admins'
    },
    whoCanDemote: {
      type: String,
      enum: ['everyone', 'admins'],
      default: 'admins'
    },
    prefix: {
      type: String,
      default: '!',
      maxlength: 5
    },
    aiEnabled: {
      type: Boolean,
      default: true
    },
    welcomeEnabled: {
      type: Boolean,
      default: true
    },
    goodbyeEnabled: {
      type: Boolean,
      default: true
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
    },
    autoReplyEnabled: {
      type: Boolean,
      default: false
    },
    anonimatoEnabled: {
      type: Boolean,
      default: false
    },
    autostickerEnabled: {
      type: Boolean,
      default: false
    },
    stickerEnabled: {
      type: Boolean,
      default: true
    },
    musicEnabled: {
      type: Boolean,
      default: true
    },
    revealDeletedEnabled: {
      type: Boolean,
      default: false
    },
    activePersonality: {
      type: String,
      enum: [
        'padrao', 'amante', 'casada', 'desviada', 'macumbeira', 'cartomante',
        'astrologa', 'coach_quantica', 'anitta', 'patroa', 'policial', 'faria_limer',
        'dr_fritz', 'crente', 'nerd', 'tia', 'morty', 'fofoqueira', 'cupido',
        'dona_do_jogo', 'tim_vendas', 'group', 'private', 'sys_light', 'default'
      ],
      default: 'padrao'
    },
    disabledCommands: [{
      type: String,
      trim: true
    }],
    blacklist: [{
      type: String,
      trim: true
    }],
    wordFilter: [{
      type: String,
      trim: true
    }]
  },
  participantCount: {
    type: Number,
    default: 0,
    min: 0
  },
  participants: {
    total: {
      type: Number,
      default: 0,
      min: 0
    },
    admins: {
      type: Number,
      default: 0,
      min: 0
    },
    members: {
      type: Number,
      default: 0,
      min: 0
    },
    adminsList: [{
      type: String,
      trim: true
    }],
    membersList: [{
      type: String,
      trim: true
    }]
  },
  lastSync: {
    type: Date,
    default: Date.now
  },
  metadataRaw: {
    type: Schema.Types.Mixed,
    default: {}
  },
  createdAt: {
    type: Date,
    required: true,
    default: Date.now
  },
  migrationSource: {
    type: String,
    default: 'v2'
  },
  migratedAt: {
    type: Date,
    default: Date.now
  },
  totalMessages: {
    type: Number,
    default: 0,
    min: 0
  },
  totalCommands: {
    type: Number,
    default: 0,
    min: 0
  },
  isActive: {
    type: Boolean,
    default: true
  },
  updatedAt: {
    type: Date,
    default: Date.now
  },
  admins: [{
    type: String,
    trim: true
  }],
  stats: {
    totalMessages: {
      type: Number,
      default: 0,
      min: 0
    },
    totalCommands: {
      type: Number,
      default: 0,
      min: 0
    },
    totalMembers: {
      type: Number,
      default: 0,
      min: 0
    },
    totalAdmins: {
      type: Number,
      default: 0,
      min: 0
    },
    lastActivity: {
      type: Date,
      default: Date.now
    },
    isActive: {
      type: Boolean,
      default: true
    },
    peakActivityHour: {
      type: Number,
      default: 0,
      min: 0,
      max: 23
    },
    mostActiveUser: {
      type: String,
      default: ''
    },
    mostUsedCommand: {
      type: String,
      default: ''
    },
    mostUsedPersonality: {
      type: String,
      default: 'default'
    }
  },
  messages: {
    welcome: {
      enabled: {
        type: Boolean,
        default: true
      },
      message: {
        type: String,
        default: '👋 Olá [@usr],  BEM-VINDO AO [ndg]! 🎉[br]📝 Apresente-se para a família [ndg]:\n✨ Nome/apelido:\n🎂 Idade:\n🏡 Onde mora:\n🎯 O que mais curte:\n🌈 Sexualidade:\n💞 Relacionamento:\n📩 Privado: ON/OFF[br]📷 Não esqueça da foto com visualização normal![br]⚠️ Não esqueça de ler as regras! ⚠️'
      }
    },
    goodbye: {
      enabled: {
        type: Boolean,
        default: true
      },
      message: {
        type: String,
        default: '👋 [@usr] saiu do grupo [ndg]! Até logo!'
      }
    },
    rules: {
      type: String,
      default: ''
    },
    description: {
      type: String,
      default: ''
    }
  },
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
      default: 'general'
    },
    isPublic: {
      type: Boolean,
      default: false
    },
    isVerified: {
      type: Boolean,
      default: false
    }
  },
  // Campos para stickers personalizados
  customStickers: {
    removeSticker: {
      type: String,
      default: ''
    },
    banSticker: {
      type: String,
      default: ''
    },
    muteSticker: {
      type: String,
      default: ''
    }
  },
  // ✅ NOVO: Histórico de entrada/saída de membros por grupo
  memberHistory: [{
    participantId: {
      type: String,
      required: true
    },
    action: {
      type: String,
      enum: ['joined', 'left'],
      required: true
    },
    timestamp: {
      type: Date,
      default: Date.now
    },
    groupId: {
      type: String,
      required: true
    }
  }]
}, {
  timestamps: true,
  collection: 'groups_v2'
});

// Índices
GroupV2Schema.index({ groupId: 1 });
GroupV2Schema.index({ name: 1 });
GroupV2Schema.index({ subject: 1 });
GroupV2Schema.index({ owner: 1 });
GroupV2Schema.index({ createdAtPlatform: 1 });
GroupV2Schema.index({ 'settings.aiEnabled': 1 });
GroupV2Schema.index({ 'settings.welcomeEnabled': 1 });
GroupV2Schema.index({ 'settings.antilinkEnabled': 1 });
GroupV2Schema.index({ 'settings.antifakeEnabled': 1 });
GroupV2Schema.index({ 'settings.antifloodEnabled': 1 });
GroupV2Schema.index({ participantCount: 1 });
GroupV2Schema.index({ isActive: 1 });
GroupV2Schema.index({ migratedAt: 1 });

export const GroupV2 = mongoose.model<IGroupV2>('GroupV2', GroupV2Schema);