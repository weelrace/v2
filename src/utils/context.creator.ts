/**
 * Classe para criar contexto robusto das mensagens
 * Resolve problemas de criação de contexto
 */
export class ContextCreator {
    /**
     * Cria contexto de mensagem de forma robusta
     */
    static async createMessageContext(rawMessage: any): Promise<any> {
        try {
            // Validar entrada
            if (!rawMessage || typeof rawMessage !== 'object') {
                console.warn('[CONTEXT] ⚠️ Mensagem inválida recebida');
                return null;
            }

            // Extrair informações básicas com validação
            const remoteJid = rawMessage.remoteJid || rawMessage.key?.remoteJid || '';
            const participant = rawMessage.participant || rawMessage.key?.participant || '';
            const fromMe = rawMessage.fromMe || rawMessage.key?.fromMe || false;
            const messageId = rawMessage.id || rawMessage.key?.id || `msg_${Date.now()}`;
            
            // Verificar se é mensagem de grupo
            const isGroup = remoteJid?.includes('@g.us') || false;
            
            // Extrair texto da mensagem de forma robusta
            let conversation = null;
            let extendedText = null;
            let text = '';
            
            console.log('[CONTEXT] 🔍 Extraindo texto da mensagem...');
            console.log('[CONTEXT] 🔍 Raw message structure:', {
                hasConversation: !!rawMessage.conversation,
                hasExtendedText: !!rawMessage.extendedText,
                hasMessage: !!rawMessage.message,
                hasMessageConversation: !!rawMessage.message?.conversation,
                hasMessageExtendedText: !!rawMessage.message?.extendedTextMessage?.text
            });
            
            // Tentar extrair texto de diferentes formatos
            if (rawMessage.conversation) {
                conversation = rawMessage.conversation;
                text = conversation;
                console.log('[CONTEXT] ✅ Texto extraído de conversation:', text);
            }
            
            if (rawMessage.extendedText) {
                extendedText = rawMessage.extendedText;
                text = extendedText;
                console.log('[CONTEXT] ✅ Texto extraído de extendedText:', text);
            }
            
            // Verificar se tem mensagem aninhada
            if (rawMessage.message) {
                if (rawMessage.message.conversation) {
                    conversation = rawMessage.message.conversation;
                    text = conversation;
                    console.log('[CONTEXT] ✅ Texto extraído de message.conversation:', text);
                }
                
                if (rawMessage.message.extendedTextMessage?.text) {
                    extendedText = rawMessage.message.extendedTextMessage.text;
                    text = extendedText;
                    console.log('[CONTEXT] ✅ Texto extraído de message.extendedTextMessage.text:', text);
                }
            }
            
            console.log('[CONTEXT] 📝 Texto final extraído:', text);
            
            // Verificar se é comando
            const isCommand = this.isCommand(text);
            const { command, args } = this.extractCommand(text);
            
            console.log('[CONTEXT] 🎯 Análise de comando:', {
                isCommand,
                command,
                args,
                text: text.substring(0, 50) + (text.length > 50 ? '...' : '')
            });
            
            // Criar contexto completo
            const context = {
                // Informações básicas
                remoteJid,
                participant,
                fromMe,
                isGroup,
                messageId,
                timestamp: Date.now(),
                
                // Conteúdo da mensagem
                conversation,
                extendedText,
                text,
                
                // Análise de comando
                isCommand,
                command,
                args,
                
                // Metadados
                pushName: rawMessage.pushName || '',
                messageType: this.getMessageType(rawMessage),
                hasMedia: this.hasMedia(rawMessage),
                mediaType: this.getMediaType(rawMessage),
                
                // Informações de grupo
                groupMetadata: rawMessage.groupMetadata || null,
                isGroupAdmin: false, // Será preenchido depois se necessário
                isBotAdmin: false,   // Será preenchido depois se necessário
                
                // Contexto original para debug
                originalMessage: rawMessage
            };
            
            console.log('[CONTEXT] ✅ Contexto criado:', {
                remoteJid: context.remoteJid,
                participant: context.participant,
                isGroup: context.isGroup,
                isCommand: context.isCommand,
                command: context.command,
                text: context.text?.substring(0, 50) + (context.text?.length > 50 ? '...' : ''),
                args: context.args
            });
            
            return context;
            
        } catch (error) {
            console.error('[CONTEXT] ❌ Erro ao criar contexto:', error);
            return null;
        }
    }

    /**
     * Extrai comando e argumentos do texto
     */
    static extractCommand(text: string): { command: string; args: string[] } {
        console.log('[CONTEXT] 🔍 Extraindo comando do texto:', text);
        
        if (!text || typeof text !== 'string') {
            console.log('[CONTEXT] ❌ Texto inválido para extração de comando');
            return { command: '', args: [] };
        }
        
        const trimmedText = text.trim();
        if (!trimmedText) {
            console.log('[CONTEXT] ❌ Texto vazio após trim');
            return { command: '', args: [] };
        }
        
        const parts = trimmedText.split(' ');
        let command = parts[0]?.toLowerCase() || '';
        
        console.log('[CONTEXT] 🔍 Comando antes da remoção do prefixo:', command);
        
        // Remover prefixo "!" se existir
        if (command.startsWith('!')) {
            command = command.substring(1);
            console.log('[CONTEXT] ✅ Prefixo "!" removido, comando agora:', command);
        }
        
        const args = parts.slice(1);
        
        console.log('[CONTEXT] ✅ Comando extraído:', { command, args });
        
        return { command, args };
    }

    /**
     * Verifica se o texto é um comando
     */
    static isCommand(text: string, prefix: string = '!'): boolean {
        console.log('[CONTEXT] 🔍 Verificando se é comando:', { text, prefix });
        
        if (!text || typeof text !== 'string') {
            console.log('[CONTEXT] ❌ Texto inválido para verificação de comando');
            return false;
        }
        
        const result = text.trim().startsWith(prefix);
        console.log('[CONTEXT] ✅ É comando?', result);
        
        return result;
    }

    /**
     * Determina o tipo da mensagem
     */
    private static getMessageType(message: any): string {
        if (!message || !message.message) {
            return 'unknown';
        }
        
        const msg = message.message;
        
        if (msg.conversation) return 'conversation';
        if (msg.extendedTextMessage) return 'extendedTextMessage';
        if (msg.imageMessage) return 'imageMessage';
        if (msg.videoMessage) return 'videoMessage';
        if (msg.audioMessage) return 'audioMessage';
        if (msg.documentMessage) return 'documentMessage';
        if (msg.stickerMessage) return 'stickerMessage';
        if (msg.contactMessage) return 'contactMessage';
        if (msg.locationMessage) return 'locationMessage';
        if (msg.liveLocationMessage) return 'liveLocationMessage';
        if (msg.groupInviteMessage) return 'groupInviteMessage';
        if (msg.pollCreationMessage) return 'pollCreationMessage';
        if (msg.pollUpdateMessage) return 'pollUpdateMessage';
        if (msg.reactionMessage) return 'reactionMessage';
        if (msg.senderKeyDistributionMessage) return 'senderKeyDistributionMessage';
        if (msg.protocolMessage) return 'protocolMessage';
        
        return 'unknown';
    }

    /**
     * Verifica se a mensagem tem mídia
     */
    private static hasMedia(message: any): boolean {
        if (!message || !message.message) {
            return false;
        }
        
        const msg = message.message;
        const mediaTypes = [
            'imageMessage', 'videoMessage', 'audioMessage', 'documentMessage',
            'stickerMessage', 'contactMessage', 'locationMessage', 'liveLocationMessage'
        ];
        
        return mediaTypes.some(type => msg[type]);
    }

    /**
     * Determina o tipo de mídia
     */
    private static getMediaType(message: any): string | null {
        if (!message || !message.message) {
            return null;
        }
        
        const msg = message.message;
        
        if (msg.imageMessage) return 'image';
        if (msg.videoMessage) return 'video';
        if (msg.audioMessage) return 'audio';
        if (msg.documentMessage) return 'document';
        if (msg.stickerMessage) return 'sticker';
        if (msg.contactMessage) return 'contact';
        if (msg.locationMessage) return 'location';
        if (msg.liveLocationMessage) return 'liveLocation';
        
        return null;
    }

    /**
     * Valida se o contexto é válido
     */
    static isValidContext(context: any): boolean {
        if (!context || typeof context !== 'object') {
            return false;
        }
        
        const requiredFields = ['remoteJid', 'participant', 'fromMe', 'isGroup'];
        return requiredFields.every(field => context.hasOwnProperty(field));
    }

    /**
     * Cria contexto simplificado para debug
     */
    static createDebugContext(rawMessage: any): any {
        try {
            return {
                remoteJid: rawMessage?.remoteJid || rawMessage?.key?.remoteJid || 'unknown',
                participant: rawMessage?.participant || rawMessage?.key?.participant || 'unknown',
                fromMe: rawMessage?.fromMe || rawMessage?.key?.fromMe || false,
                messageType: this.getMessageType(rawMessage),
                hasMedia: this.hasMedia(rawMessage),
                timestamp: Date.now()
            };
        } catch (error) {
            return {
                error: 'Failed to create debug context',
                message: error instanceof Error ? error.message : String(error),
                timestamp: Date.now()
            };
        }
    }
}
