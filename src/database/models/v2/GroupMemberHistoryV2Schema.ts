import mongoose, { Schema, Document } from 'mongoose';

export interface IGroupMemberHistoryV2 extends Document {
  groupJid: string;
  userJid: string;
  action: string;
  timestamp: Date;
  performedBy: string;
  reason: string;
  metadata: any;
  createdAt: Date;
  migrationSource: string;
  isMigrated: boolean;
  context: any;
  userId: string;
}

const GroupMemberHistoryV2Schema = new Schema<IGroupMemberHistoryV2>({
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
  action: {
    type: String,
    required: true,
    enum: ['joined', 'left', 'removed', 'added']
  },
  timestamp: {
    type: Date,
    required: true,
    default: Date.now
  },
  performedBy: {
    type: String,
    validate: {
      validator: function(v: string) {
        return !v || v.endsWith('@s.whatsapp.net') || v.endsWith('@lid');
      },
      message: 'PerformedBy deve terminar com @s.whatsapp.net ou @lid'
    }
  },
  reason: {
    type: String,
    trim: true,
    maxlength: 500
  },
  metadata: {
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
  isMigrated: {
    type: Boolean,
    default: false
  },
  context: {
    type: Schema.Types.Mixed,
    default: {}
  },
  userId: {
    type: String,
    trim: true
  }
}, {
  timestamps: true,
  collection: 'groupmemberhistory_v2'
});

// Índices
GroupMemberHistoryV2Schema.index({ groupJid: 1 });
GroupMemberHistoryV2Schema.index({ userJid: 1 });
GroupMemberHistoryV2Schema.index({ action: 1 });
GroupMemberHistoryV2Schema.index({ timestamp: 1 });
GroupMemberHistoryV2Schema.index({ performedBy: 1 });
GroupMemberHistoryV2Schema.index({ createdAt: 1 });
GroupMemberHistoryV2Schema.index({ migrationSource: 1 });
GroupMemberHistoryV2Schema.index({ isMigrated: 1 });

export const GroupMemberHistoryV2 = mongoose.model<IGroupMemberHistoryV2>('GroupMemberHistoryV2', GroupMemberHistoryV2Schema);