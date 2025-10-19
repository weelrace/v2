import mongoose, { Schema, Document } from 'mongoose';

export interface IMemberV2 extends Document {
  id: string;
  number: string;
  pushName: string;
  isBot: boolean;
  lastSeen: Date;
  profilePicUrl: string;
  isOwner: boolean;
  isGlobalAdmin: boolean;
  isBlocked: boolean;
  isVerified: boolean;
  stats: {
    totalMessages: number;
    totalCommands: number;
    totalGroups: number;
    lastActivity: Date;
  };
  preferences: {
    language: string;
    timezone: string;
    notifications: boolean;
    privacy: {
      showLastSeen: boolean;
      showProfilePic: boolean;
      showStatus: boolean;
    };
  };
  socialMedia: {
    instagram: string;
    twitter: string;
    facebook: string;
  };
  personalInfo: {
    signo: string;
    idade: number;
    cidade: string;
    estado: string;
  };
  createdAt: Date;
  migrationSource: string;
  isActive: boolean;
  updatedAt: Date;
  raw: any;
  name: string;
  displayName: string;
  joinedAt: Date;
  totalMessages: number;
  totalCommands: number;
  totalGroups: number;
  lastActivity: Date;
}

const MemberV2Schema = new Schema<IMemberV2>({
  id: {
    type: String,
    required: true,
    unique: true,
    validate: {
      validator: function(v: string) {
        return v.endsWith('@s.whatsapp.net') || v.endsWith('@lid.whatsapp.net') || v.endsWith('@lid');
      },
      message: 'ID deve terminar com @s.whatsapp.net, @lid.whatsapp.net ou @lid'
    }
  },
  number: {
    type: String,
    required: true,
    validate: {
      validator: function(v: string) {
        return /^\d+$/.test(v);
      },
      message: 'Número deve conter apenas dígitos'
    }
  },
  pushName: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  isBot: {
    type: Boolean,
    default: false
  },
  lastSeen: {
    type: Date,
    default: Date.now
  },
  profilePicUrl: {
    type: String,
    trim: true,
    validate: {
      validator: function(v: string) {
        // 🔧 CORREÇÃO: Aceitar caminhos locais do Windows e Linux
        return !v || 
               v.startsWith('http') || 
               v.startsWith('file://') || 
               v.includes('media/') ||
               v.includes('\\') ||  // Caminhos Windows
               v.includes('/') ||    // Caminhos Linux/Unix
               v.endsWith('.jpg') || 
               v.endsWith('.jpeg') || 
               v.endsWith('.png') || 
               v.endsWith('.webp') ||
               v.endsWith('.gif');
      },
      message: 'ProfilePicUrl deve ser uma URL válida ou caminho de arquivo local'
    }
  },
  isOwner: {
    type: Boolean,
    default: false
  },
  isGlobalAdmin: {
    type: Boolean,
    default: false
  },
  isBlocked: {
    type: Boolean,
    default: false
  },
  isVerified: {
    type: Boolean,
    default: false
  },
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
    totalGroups: {
      type: Number,
      default: 0,
      min: 0
    },
    lastActivity: {
      type: Date,
      default: Date.now
    }
  },
  preferences: {
    language: {
      type: String,
      default: 'pt-BR',
      enum: ['pt-BR', 'en-US', 'es-ES', 'fr-FR']
    },
    timezone: {
      type: String,
      default: 'America/Sao_Paulo'
    },
    notifications: {
      type: Boolean,
      default: true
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
      }
    }
  },
  socialMedia: {
    instagram: {
      type: String,
      trim: true,
      validate: {
        validator: function(v: string) {
          return !v || /^[a-zA-Z0-9._]+$/.test(v);
        },
        message: 'Instagram deve conter apenas letras, números, pontos e underscores'
      }
    },
    twitter: {
      type: String,
      trim: true
    },
    facebook: {
      type: String,
      trim: true
    }
  },
  personalInfo: {
    signo: {
      type: String,
      trim: true,
      enum: ['Áries', 'Touro', 'Gêmeos', 'Câncer', 'Leão', 'Virgem', 'Libra', 'Escorpião', 'Sagitário', 'Capricórnio', 'Aquário', 'Peixes']
    },
    idade: {
      type: Number,
      min: 0,
      max: 120
    },
    cidade: {
      type: String,
      trim: true,
      maxlength: 100
    },
    estado: {
      type: String,
      trim: true,
      maxlength: 2
    }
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
  isActive: {
    type: Boolean,
    default: true
  },
  updatedAt: {
    type: Date,
    default: Date.now
  },
  raw: {
    type: Schema.Types.Mixed,
    default: {}
  },
  name: {
    type: String,
    trim: true,
    maxlength: 100
  },
  displayName: {
    type: String,
    trim: true,
    maxlength: 100
  },
  joinedAt: {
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
  totalGroups: {
    type: Number,
    default: 0,
    min: 0
  },
  lastActivity: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true,
  collection: 'members_v2'
});

// Índices
MemberV2Schema.index({ id: 1 });
MemberV2Schema.index({ number: 1 });
MemberV2Schema.index({ pushName: 1 });
MemberV2Schema.index({ isBot: 1 });
MemberV2Schema.index({ isOwner: 1 });
MemberV2Schema.index({ isGlobalAdmin: 1 });
MemberV2Schema.index({ isBlocked: 1 });
MemberV2Schema.index({ isVerified: 1 });
MemberV2Schema.index({ 'stats.totalMessages': 1 });
MemberV2Schema.index({ 'stats.totalCommands': 1 });
MemberV2Schema.index({ 'stats.totalGroups': 1 });
MemberV2Schema.index({ 'stats.lastActivity': 1 });
MemberV2Schema.index({ 'preferences.language': 1 });
MemberV2Schema.index({ 'preferences.timezone': 1 });
MemberV2Schema.index({ 'preferences.notifications': 1 });
MemberV2Schema.index({ 'socialMedia.instagram': 1 });
MemberV2Schema.index({ 'personalInfo.signo': 1 });
MemberV2Schema.index({ 'personalInfo.idade': 1 });
MemberV2Schema.index({ 'personalInfo.cidade': 1 });
MemberV2Schema.index({ 'personalInfo.estado': 1 });
MemberV2Schema.index({ createdAt: 1 });
MemberV2Schema.index({ migrationSource: 1 });
MemberV2Schema.index({ isActive: 1 });

export const MemberV2 = mongoose.model<IMemberV2>('MemberV2', MemberV2Schema);