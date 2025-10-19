export interface StickerOptions {
  pack?: string;
  author?: string;
  fps?: number;
  type?: 'resize' | 'contain' | 'cover' | 'circle';
  quality?: number;
}

export interface ImageProcessingOptions {
  width?: number;
  height?: number;
  quality?: number;
  format?: 'png' | 'jpeg' | 'webp';
  type?: 'resize' | 'contain' | 'cover' | 'circle';
}

export interface ValidationResult {
  isValid: boolean;
  type?: string;
  size?: number;
  error?: string;
}

export interface VideoValidationResult {
  valid: boolean;
  duration?: number;
  error?: string;
}

export interface StickerCreationResult {
  success: boolean;
  buffer?: Buffer;
  error?: string;
  metadata?: {
    size: number;
    type: string;
    processingTime: number;
  };
}

export interface FallbackStrategy {
  name: string;
  execute: (mediaBuffer: Buffer, options: StickerOptions) => Promise<Buffer>;
  priority: number;
}

export interface StickerStats {
  totalCreated: number;
  byType: {
    text: number;
    image: number;
    video: number;
    emojiMix: number;
  };
  averageProcessingTime: number;
  errorRate: number;
  lastReset: Date;
}
