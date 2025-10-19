import { Schema, Document, model } from 'mongoose';
import { COLLECTION_NAMES } from '@/database/models/v2/index';

export interface IGroupUnified extends Document {
  groupId: string;
  name?: string;
  subject?: string;
  owner?: string;
  createdAtPlatform?: Date;
  description?: string;
  settings?: {
    welcomeEnabled?: boolean;
    goodbyeEnabled?: boolean;
    aiEnabled?: boolean;
    antilinkEnabled?: boolean;
    antifakeEnabled?: boolean;
    antifloodEnabled?: boolean;
    autoReplyEnabled?: boolean;
    anonimatoEnabled?: boolean;
    autostickerEnabled?: boolean;
    revealDeletedEnabled?: boolean;
    activePersonality?: string;
    disabledCommands?: string[];
    blacklist?: string[];
    wordFilter?: string[];
    [key: string]: any;
  };
  messages?: {
    welcome?: {
      message?: string;
      enabled?: boolean;
    };
    goodbye?: {
      message?: string;
      enabled?: boolean;
    };
    [key: string]: any;
  };
  participantCount?: number;
  participants?: { id: string; isAdmin: boolean; isSuperAdmin: boolean; joinedAt: Date }[];
  createdAt: Date;
  updatedAt: Date;
  migrationSource?: string;
  totalMessages?: number;
  totalCommands?: number;
  isActive?: boolean;
  admins?: string[];
  stats?: {
    daily?: { date: Date; messages: number; commands: number }[];
    totalMessages?: number;
    totalCommands?: number;
    lastActivity?: Date;
  };
  metadata?: { [key: string]: any };
  events?: { type: string; timestamp: Date; data: any }[];
  roles?: { name: string; members: string[] }[];
  customStickers?: { name: string; url: string }[];
  lastSync?: Date;
  migratedAt?: Date;
  memberHistory?: { id: string; action: 'join' | 'leave'; timestamp: Date }[];
}

const GroupUnifiedSchema = new Schema<IGroupUnified>({
  groupId: { type: String, required: true, unique: true, index: true },
  name: { type: String },
  subject: { type: String },
  owner: { type: String },
  createdAtPlatform: { type: Date },
  description: { type: String },
  settings: { type: Object, default: {} },
  messages: { type: Object, default: {} },
  participantCount: { type: Number, default: 0 },
  participants: [{ 
    id: { type: String, required: true },
    isAdmin: { type: Boolean, default: false },
    isSuperAdmin: { type: Boolean, default: false },
    joinedAt: { type: Date, default: Date.now }
  }],
  migrationSource: { type: String },
  totalMessages: { type: Number, default: 0 },
  totalCommands: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true },
  admins: { type: [String], default: [] },
  stats: { type: Object, default: {} },
  metadata: { type: Object, default: {} },
  events: [{ 
    type: { type: String, required: true },
    timestamp: { type: Date, default: Date.now },
    data: { type: Schema.Types.Mixed }
  }],
  roles: [{ 
    name: { type: String, required: true },
    members: [{ type: String }]
  }],
  customStickers: [{ 
    name: { type: String, required: true },
    url: { type: String, required: true }
  }],
  lastSync: { type: Date },
  migratedAt: { type: Date },
  memberHistory: [{ 
    id: { type: String, required: true },
    action: { type: String, enum: ['join', 'leave'], required: true },
    timestamp: { type: Date, default: Date.now }
  }],
}, { timestamps: true, collection: COLLECTION_NAMES.GROUPS_UNIFIED });

export const GroupUnified = model<IGroupUnified>('GroupUnified', GroupUnifiedSchema);
