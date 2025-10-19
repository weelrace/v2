/**
 * Interface para confissões pendentes no jogo de anonimato
 */
export interface PendingAnonimatoConfession {
  senderId: string;
  confessionText: string;
  eligibleGroups: { id: string; name: string; }[];
  selectedGroupId?: string; // Para armazenar a escolha do usuário
  timestamp: number; // Timestamp da criação
  expiresAt: number; // Timestamp de expiração (5 minutos)
}

/**
 * Interface para dados de confissão processada
 */
export interface ProcessedAnonimatoConfession {
  confessionText: string;
  mentions: string[]; // JIDs dos usuários mencionados
  processedText: string; // Texto com números substituídos por menções
}

/**
 * Interface para grupos elegíveis para confissão
 */
export interface EligibleGroup {
  id: string;
  name: string;
  isActive: boolean;
  botIsAdmin: boolean;
  userIsMember: boolean;
}
