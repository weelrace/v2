import mongoose, { Schema, Document } from 'mongoose';

export interface IGroupMemberV2 extends Document {
  groupJid: string;
  userJid: string;
  pushName: string;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  isActive: boolean;
  joinedAt: Date;
  leftAt: Date;
  removedAt: Date;
  addedBy: string;
  removedBy: string;
  actionType: string;
  stats: {
    totalMessages: number;
    totalCommands: number;
    totalWarnings: number;
    lastActivity: Date;
    firstMessageAt: Date;
    lastMessageAt: Date;
  };
  permissions: {
    canSendMessages: boolean;
    canChangeInfo: boolean;
    canAddMembers: boolean;
    canRemoveMembers: boolean;
    canPromote: boolean;
    canDemote: boolean;
  };
  moderation: {
    isMuted: boolean;
    muteExpires: Date;
    isBlacklisted: boolean;
    blacklistReason: string;
  };
  createdAt: Date;
  migrationSource: string;
  isMigrated: boolean;
  totalEntries: number;
  leftBy: string;
  wasRemoved: boolean;
}

const GroupMemberV2Schema = new Schema<IGroupMemberV2>({
  groupJid: {
    type: String,
    required: true,
    validate: {
      validator: function(v: string) {
        return v.endsWith('@g.us');
      },
      message: 'GroupJid deve terminar com @g.us'
    }
  },
  userJid: {
    type: String,
    required: true,
    validate: {
      validator: function(v: string) {
        return v.endsWith('@s.whatsapp.net') || v.endsWith('@lid');
      },
      message: 'UserJid deve terminar com @s.whatsapp.net ou @lid'
    }
  },
  pushName: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  isAdmin: {
    type: Boolean,
    default: false
  },
  isSuperAdmin: {
    type: Boolean,
    default: false
  },
  isActive: {
    type: Boolean,
    default: true
  },
  joinedAt: {
    type: Date,
    required: true,
    default: Date.now
  },
  leftAt: {
    type: Date
  },
  removedAt: {
    type: Date
  },
  addedBy: {
    type: String,
    validate: {
      validator: function(v: string) {
        return !v || v.endsWith('@s.whatsapp.net') || v.endsWith('@lid');
      },
      message: 'AddedBy deve terminar com @s.whatsapp.net ou @lid'
    }
  },
  removedBy: {
    type: String,
    validate: {
      validator: function(v: string) {
        return !v || v.endsWith('@s.whatsapp.net') || v.endsWith('@lid');
      },
      message: 'RemovedBy deve terminar com @s.whatsapp.net ou @lid'
    }
  },
  actionType: {
    type: String,
    enum: ['self', 'admin', 'bot'],
    default: 'self'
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
    totalWarnings: {
      type: Number,
      default: 0,
      min: 0
    },
    lastActivity: {
      type: Date,
      default: Date.now
    },
    firstMessageAt: {
      type: Date
    },
    lastMessageAt: {
      type: Date
    }
  },
  permissions: {
    canSendMessages: {
      type: Boolean,
      default: true
    },
    canChangeInfo: {
      type: Boolean,
      default: false
    },
    canAddMembers: {
      type: Boolean,
      default: false
    },
    canRemoveMembers: {
      type: Boolean,
      default: false
    },
    canPromote: {
      type: Boolean,
      default: false
    },
    canDemote: {
      type: Boolean,
      default: false
    }
  },
  moderation: {
    isMuted: {
      type: Boolean,
      default: false
    },
    muteExpires: {
      type: Date
    },
    isBlacklisted: {
      type: Boolean,
      default: false
    },
    blacklistReason: {
      type: String,
      trim: true,
      maxlength: 500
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
  isMigrated: {
    type: Boolean,
    default: false
  },
  totalEntries: {
    type: Number,
    default: 1,
    min: 1
  },
  leftBy: {
    type: String,
    trim: true
  },
  wasRemoved: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true,
  collection: 'groupmembers_v2'
});

// Índices
GroupMemberV2Schema.index({ groupJid: 1 });
GroupMemberV2Schema.index({ userJid: 1 });
GroupMemberV2Schema.index({ pushName: 1 });
GroupMemberV2Schema.index({ isAdmin: 1 });
GroupMemberV2Schema.index({ isSuperAdmin: 1 });
GroupMemberV2Schema.index({ isActive: 1 });
GroupMemberV2Schema.index({ joinedAt: 1 });
GroupMemberV2Schema.index({ leftAt: 1 });
GroupMemberV2Schema.index({ removedAt: 1 });
GroupMemberV2Schema.index({ addedBy: 1 });
GroupMemberV2Schema.index({ removedBy: 1 });
GroupMemberV2Schema.index({ actionType: 1 });
GroupMemberV2Schema.index({ 'stats.totalMessages': 1 });
GroupMemberV2Schema.index({ 'stats.totalCommands': 1 });
GroupMemberV2Schema.index({ 'stats.totalWarnings': 1 });
GroupMemberV2Schema.index({ 'stats.lastActivity': 1 });
GroupMemberV2Schema.index({ 'stats.firstMessageAt': 1 });
GroupMemberV2Schema.index({ 'stats.lastMessageAt': 1 });
GroupMemberV2Schema.index({ 'permissions.canSendMessages': 1 });
GroupMemberV2Schema.index({ 'permissions.canChangeInfo': 1 });
GroupMemberV2Schema.index({ 'permissions.canAddMembers': 1 });
GroupMemberV2Schema.index({ 'permissions.canRemoveMembers': 1 });
GroupMemberV2Schema.index({ 'permissions.canPromote': 1 });
GroupMemberV2Schema.index({ 'permissions.canDemote': 1 });
GroupMemberV2Schema.index({ 'moderation.isMuted': 1 });
GroupMemberV2Schema.index({ 'moderation.muteExpires': 1 });
GroupMemberV2Schema.index({ 'moderation.isBlacklisted': 1 });
GroupMemberV2Schema.index({ 'moderation.blacklistReason': 1 });
GroupMemberV2Schema.index({ createdAt: 1 });
GroupMemberV2Schema.index({ migrationSource: 1 });
GroupMemberV2Schema.index({ isMigrated: 1 });

export const GroupMemberV2 = mongoose.model<IGroupMemberV2>('GroupMemberV2', GroupMemberV2Schema);


