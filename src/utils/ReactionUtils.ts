/**
 * ReactionUtils - Utilitários para Reações de Confirmação
 * Sistema de reações para substituir mensagens de confirmação
 */

import { WASocket } from '@whiskeysockets/baileys';
import Logger from '@/utils/Logger';

export class ReactionUtils {
    /**
     * Reagir com ✅ para sucesso
     */
    static async reactSuccess(sock: WASocket, message: any): Promise<void> {
        try {
            await sock.sendMessage(message.key.remoteJid, {
                react: {
                    text: '✅',
                    key: message.key
                }
            });
        } catch (error) {
            Logger.error('Erro ao reagir com sucesso', { error });
        }
    }

    /**
     * Reagir com ❌ para erro
     */
    static async reactError(sock: WASocket, message: any): Promise<void> {
        try {
            await sock.sendMessage(message.key.remoteJid, {
                react: {
                    text: '❌',
                    key: message.key
                }
            });
        } catch (error) {
            Logger.error('Erro ao reagir com erro', { error });
        }
    }

    /**
     * Reagir com ⏳ para processamento
     */
    static async reactProcessing(sock: WASocket, message: any): Promise<void> {
        try {
            await sock.sendMessage(message.key.remoteJid, {
                react: {
                    text: '⏳',
                    key: message.key
                }
            });
        } catch (error) {
            Logger.error('Erro ao reagir com processamento', { error });
        }
    }

    /**
     * Reagir com 🎵 para música
     */
    static async reactMusic(sock: WASocket, message: any): Promise<void> {
        try {
            await sock.sendMessage(message.key.remoteJid, {
                react: {
                    text: '🎵',
                    key: message.key
                }
            });
        } catch (error) {
            Logger.error('Erro ao reagir com música', { error });
        }
    }

    /**
     * Reagir com 🎨 para figurinha
     */
    static async reactSticker(sock: WASocket, message: any): Promise<void> {
        try {
            await sock.sendMessage(message.key.remoteJid, {
                react: {
                    text: '🎨',
                    key: message.key
                }
            });
        } catch (error) {
            Logger.error('Erro ao reagir com figurinha', { error });
        }
    }

    /**
     * Reagir com 📸 para foto
     */
    static async reactPhoto(sock: WASocket, message: any): Promise<void> {
        try {
            await sock.sendMessage(message.key.remoteJid, {
                react: {
                    text: '📸',
                    key: message.key
                }
            });
        } catch (error) {
            Logger.error('Erro ao reagir com foto', { error });
        }
    }

    /**
     * Reagir com 🎬 para vídeo
     */
    static async reactVideo(sock: WASocket, message: any): Promise<void> {
        try {
            await sock.sendMessage(message.key.remoteJid, {
                react: {
                    text: '🎬',
                    key: message.key
                }
            });
        } catch (error) {
            Logger.error('Erro ao reagir com vídeo', { error });
        }
    }

    /**
     * Reagir com ⚙️ para processamento técnico
     */
    static async reactTechnical(sock: WASocket, message: any): Promise<void> {
        try {
            await sock.sendMessage(message.key.remoteJid, {
                react: {
                    text: '⚙️',
                    key: message.key
                }
            });
        } catch (error) {
            Logger.error('Erro ao reagir com técnico', { error });
        }
    }

    /**
     * Reagir com 📥 para download
     */
    static async reactDownload(sock: WASocket, message: any): Promise<void> {
        try {
            await sock.sendMessage(message.key.remoteJid, {
                react: {
                    text: '📥',
                    key: message.key
                }
            });
        } catch (error) {
            Logger.error('Erro ao reagir com download', { error });
        }
    }

    /**
     * Reagir com 🎛️ para efeito de áudio
     */
    static async reactAudioEffect(sock: WASocket, message: any): Promise<void> {
        try {
            await sock.sendMessage(message.key.remoteJid, {
                react: {
                    text: '🎛️',
                    key: message.key
                }
            });
        } catch (error) {
            Logger.error('Erro ao reagir com efeito de áudio', { error });
        }
    }

    /**
     * Reagir com 👁️ para visualização
     */
    static async reactView(sock: WASocket, message: any): Promise<void> {
        try {
            await sock.sendMessage(message.key.remoteJid, {
                react: {
                    text: '👁️',
                    key: message.key
                }
            });
        } catch (error) {
            Logger.error('Erro ao reagir com visualização', { error });
        }
    }

    /**
     * Reagir com emoji customizado
     */
    static async reactCustom(sock: WASocket, message: any, emoji: string): Promise<void> {
        try {
            await sock.sendMessage(message.key.remoteJid, {
                react: {
                    text: emoji,
                    key: message.key
                }
            });
        } catch (error) {
            Logger.error('Erro ao reagir com emoji customizado', { error, emoji });
        }
    }

    /**
     * Reagir com múltiplos emojis em sequência
     */
    static async reactSequence(sock: WASocket, message: any, emojis: string[], delay: number = 500): Promise<void> {
        try {
            for (const emoji of emojis) {
                await sock.sendMessage(message.key.remoteJid, {
                    react: {
                        text: emoji,
                        key: message.key
                    }
                });
                await new Promise(resolve => setTimeout(resolve, delay));
            }
        } catch (error) {
            Logger.error('Erro ao reagir com sequência', { error, emojis });
        }
    }
}
