// Interfaces para o sistema de downloads
import { PassThrough } from 'stream';

export interface YTInfo {
  id_video: string;
  title: string;
  description: string;
  duration: number;
  channel: string;
  is_live: boolean;
  duration_formatted: string;
  url: string | PassThrough; // Pode ser URL string ou PassThrough stream
}

export interface FacebookMedia {
  title: string;
  duration: number;
  thumbnail: string;
  url: string;
  quality: 'SD' | 'HD';
}

export interface InstagramMedia {
  type: 'image' | 'video';
  url: string;
  author: string;
  description: string;
  likes: number;
  multiple?: string[]; // Para posts com múltiplas mídias
}

export interface XMedia {
  type: 'image' | 'video';
  url: string;
  author: string;
  description: string;
  multiple?: string[]; // Para posts com múltiplas mídias
}

export interface TiktokMedia {
  type: 'video' | 'image';
  url: string;
  author: string;
  description: string;
  profile: string;
  multiple?: string[]; // Para carrosséis
}

export interface GoogleImage {
  url: string;
  title: string;
  source: string;
}

export interface DownloadResult {
  success: boolean;
  data?: any;
  error?: string;
  type?: 'audio' | 'video' | 'image';
}

export interface ConversionOptions {
  quality?: number;
  format?: string;
  duration?: number;
  maxDuration?: number;
}

export interface PlatformConfig {
  maxDuration: number;
  supportedFormats: string[];
  requiresUrl: boolean;
  supportsSearch: boolean;
}

export const PLATFORM_CONFIGS: Record<string, PlatformConfig> = {
  youtube: {
    maxDuration: 360, // 6 minutos
    supportedFormats: ['mp4', 'mp3', 'webm'],
    requiresUrl: false,
    supportsSearch: true
  },
  facebook: {
    maxDuration: 360, // 6 minutos
    supportedFormats: ['mp4'],
    requiresUrl: true,
    supportsSearch: false
  },
  instagram: {
    maxDuration: 0, // Sem limite específico
    supportedFormats: ['jpg', 'mp4'],
    requiresUrl: true,
    supportsSearch: false
  },
  twitter: {
    maxDuration: 0, // Sem limite específico
    supportedFormats: ['jpg', 'mp4'],
    requiresUrl: true,
    supportsSearch: false
  },
  tiktok: {
    maxDuration: 0, // Sem limite específico
    supportedFormats: ['mp4', 'jpg'],
    requiresUrl: true,
    supportsSearch: false
  },
  google: {
    maxDuration: 0, // Não aplicável
    supportedFormats: ['jpg', 'png', 'gif'],
    requiresUrl: false,
    supportsSearch: true
  }
};
