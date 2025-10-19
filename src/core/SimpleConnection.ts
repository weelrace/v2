/**
 * 🔗 SIMPLE CONNECTION - SISTEMA DE CONEXÃO SIMPLES
 * 
 * Baseado no sistema da pasta conexão, mas integrado com
 * o sistema de comandos existente (MessageHandlerV2)
 */

import { 
  makeWASocket, 
  useMultiFileAuthState, 
  DisconnectReason, 
  WASocket,
  WAMessage,
  WAMessageKey,
  fetchLatestBaileysVersion,
  makeCacheableSignalKeyStore,
  proto
} from '@whiskeysockets/baileys';
import { Boom } from '@hapi/boom';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { MessageHandlerV2 } from './v2/MessageHandlerV2';
import { HealthServer } from './HealthServer';
import { UnifiedWelcomeServiceV2 } from '@/services/v2/UnifiedWelcomeServiceV2';
const NodeCache = require('node-cache');
import * as qrcode from 'qrcode-terminal';
import { initializeStoreManager } from '@/services/StoreManager';

@injectable()
export class SimpleConnection {
  private sock: WASocket | null = null;
  private isConnecting = false;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 10;
  private baseReconnectDelay = 5000;
  private maxReconnectDelay = 30000;
  private botId: string = 'default';
  
  // Cache para retry de mensagens
  private msgRetryCounterCache = new NodeCache();
  
  // Serviços injetados
  private messageHandler: MessageHandlerV2;
  private healthServer: HealthServer;
  private welcomeService: UnifiedWelcomeServiceV2;

  constructor(
    @inject(TYPES.MessageHandlerV2) messageHandler: MessageHandlerV2,
    @inject(TYPES.HealthServer) healthServer: HealthServer,
    @inject(TYPES.UnifiedWelcomeServiceV2) welcomeService: UnifiedWelcomeServiceV2
  ) {
    this.messageHandler = messageHandler;
    this.healthServer = healthServer;
    this.welcomeService = welcomeService;
  }

  /**
   * 🚀 Inicia a conexão simples
   */
  public async start(): Promise<void> {
    try {
      console.log('🔗 [SimpleConnection] Iniciando conexão simples...');
      
      // Iniciar servidor de saúde
      await this.healthServer.start();
      
      // Iniciar conexão
      await this.startConnection();
      
      console.log('✅ [SimpleConnection] Conexão simples iniciada com sucesso!');
      
    } catch (error) {
      console.error('❌ [SimpleConnection] Erro ao iniciar:', error);
      throw error;
    }
  }

  /**
   * 🔌 Inicia conexão com WhatsApp (baseado na pasta conexão)
   */
  private async startConnection(): Promise<void> {
    try {
      console.log('🔌 [SimpleConnection] Conectando ao WhatsApp...');
      
      // Configurar autenticação - usar variável de ambiente se disponível
      const authDir = process.env.WHATSAPP_AUTH_DIR || './auth_info_baileys';
      this.botId = process.env.BOT_ID || 'default';
      
      console.log(`🔑 [SimpleConnection] Usando credenciais de: ${authDir}`);
      console.log(`🆔 [SimpleConnection] Bot ID: ${this.botId}`);
      
      const { state, saveCreds } = await useMultiFileAuthState(authDir);
      
      // Buscar versão mais recente
      const { version, isLatest } = await fetchLatestBaileysVersion();
      console.log(`📱 [SimpleConnection] Usando WA v${version.join('.')}, isLatest: ${isLatest}`);
      
      // Criar socket com configurações simples
      this.sock = makeWASocket({
        version,
        auth: {
          creds: state.creds,
          keys: makeCacheableSignalKeyStore(state.keys, console as any),
        },
        msgRetryCounterCache: this.msgRetryCounterCache,
        printQRInTerminal: false, // QR code customizado
        browser: [`${this.botId} Bot V3.2`, 'Chrome', '110.0.5563.64'],
        generateHighQualityLinkPreview: true,
        // Configurações simples
        connectTimeoutMs: 60000,
        keepAliveIntervalMs: 30000,
        retryRequestDelayMs: 2000,
        defaultQueryTimeoutMs: 30000,
        // Configurações de mensagens
        shouldIgnoreJid: (jid: string) => jid ? jid.endsWith('@broadcast') : false,
        getMessage: async (key: proto.IMessageKey): Promise<proto.IMessage | undefined> => undefined
      });

      // Configurar handlers de eventos
      this.setupEventHandlers(saveCreds);
      
      // ✅ NOVO: Inicializar StoreManager para resolução de menções
      try {
        initializeStoreManager(this.sock);
        console.log('✅ [SimpleConnection] StoreManager inicializado para resolução de menções');
      } catch (error) {
        console.warn('⚠️ [SimpleConnection] Erro ao inicializar StoreManager:', error);
      }
      
      console.log('✅ [SimpleConnection] Conexão inicializada!');
      
    } catch (error) {
      console.error('❌ [SimpleConnection] Erro ao conectar:', error);
      throw error;
    }
  }

  /**
   * 🔧 Configura handlers de eventos (baseado na pasta conexão)
   */
  private setupEventHandlers(saveCreds: () => void): void {
    if (!this.sock) return;

    // Handler principal de conexão
    this.sock.ev.on('connection.update', async (update: any) => {
      const { connection, lastDisconnect, qr } = update;
      
      // Exibir QR Code quando necessário
      if (qr) {
        console.log(`\n🔐 [${this.botId}] QR CODE GERADO - ESCANEIE COM SEU WHATSAPP`);
        console.log('═'.repeat(60));
        console.log(`📱 CONEXÃO: ${this.botId}`);
        console.log('1. Abra o WhatsApp no seu celular');
        console.log('2. Toque em ⋮ (três pontos) > Dispositivos conectados');
        console.log('3. Toque em "Conectar um dispositivo"');
        console.log('4. Escaneie o QR Code abaixo:');
        console.log('═'.repeat(60));
        
        // QR code visual para escaneamento
        qrcode.generate(qr, { 
          small: true   // QR code compacto para melhor legibilidade
        });
        
        console.log('═'.repeat(60));
        console.log(`⏳ Aguardando escaneamento para ${this.botId}...`);
        console.log('💡 Dica: Se o QR code sumir, aguarde alguns segundos para ele reaparecer');
        console.log('⏰ Tempo limite: 5 minutos para escanear');
        console.log('═'.repeat(60));
        
        return;
      }
      
      if (connection === 'close') {
        // Reconectar se não foi logout manual
        if ((lastDisconnect?.error as Boom)?.output?.statusCode !== DisconnectReason.loggedOut) {
          console.log(`🔄 [${this.botId}] Reconectando...`);
          setTimeout(() => this.startConnection(), 5000);
        } else {
          console.log('🚪 [SimpleConnection] Logout manual - não reconectando');
        }
      }
      
      if (connection === 'open') {
        console.log(`🎉 [${this.botId}] Conectado ao WhatsApp!`);
        this.isConnecting = false;
        this.reconnectAttempts = 0;
        
        // Inicializar bot após conexão bem-sucedida
        await this.initializeBot();
      }
      
      if (connection === 'connecting') {
        console.log(`🔄 [${this.botId}] Conectando...`);
        this.isConnecting = true;
      }
    });

    // Handler de credenciais
    this.sock.ev.on('creds.update', async () => {
      saveCreds();
      console.log(`💾 [${this.botId}] Credenciais salvas`);
    });

    // Handler de mensagens - INTEGRAÇÃO COM SISTEMA DE COMANDOS
    this.sock.ev.on('messages.upsert', async (upsert: any) => {
      if (upsert.type === 'notify') {
        for (const msg of upsert.messages) {
          if (!msg.key.fromMe) {
            // Usar MessageHandlerV2 existente para processar comandos
            await this.messageHandler.processMessage(this.sock, msg);
          }
        }
      }
    });
  }

  /**
   * 🤖 Inicializa o bot após conexão
   */
  private async initializeBot(): Promise<void> {
    try {
      console.log('🤖 [SimpleConnection] Inicializando bot...');
      
      // MessageHandlerV2 já está inicializado no construtor
      console.log('✅ [SimpleConnection] MessageHandlerV2 já inicializado');
      
      // Inicializar sistema de boas-vindas
      await this.initializeWelcomeService();
      
      console.log('🚀 [SimpleConnection] Bot pronto para receber comandos!');
      console.log('💡 [SimpleConnection] Use !menu para ver todos os comandos disponíveis');
      
    } catch (error) {
      console.error('❌ [SimpleConnection] Erro ao inicializar bot:', error);
    }
  }

  /**
   * 📤 Enviar mensagem
   */
  public async sendMessage(jid: string, message: any): Promise<boolean> {
    if (!this.sock) {
      console.error('❌ [SimpleConnection] Socket não disponível');
      return false;
    }
    
    try {
      await this.sock.sendMessage(jid, message);
      return true;
    } catch (error) {
      console.error('❌ [SimpleConnection] Erro ao enviar mensagem:', error);
      return false;
    }
  }

  /**
   * 📝 Enviar texto
   */
  public async sendText(jid: string, text: string): Promise<boolean> {
    return await this.sendMessage(jid, { text });
  }

  /**
   * 🖼️ Enviar imagem
   */
  public async sendImage(jid: string, imageBuffer: Buffer, caption: string = ''): Promise<boolean> {
    return await this.sendMessage(jid, { 
      image: imageBuffer, 
      caption: caption 
    });
  }

  /**
   * 🎭 Enviar sticker
   */
  public async sendSticker(jid: string, stickerBuffer: Buffer): Promise<boolean> {
    return await this.sendMessage(jid, { 
      sticker: stickerBuffer 
    });
  }

  /**
   * 🔘 Enviar botões
   */
  public async sendButtons(
    jid: string, 
    text: string, 
    buttons: Array<{ buttonId: string; buttonText: string; type: number }>
  ): Promise<boolean> {
    return await this.sendMessage(jid, { 
      text, 
      buttons: buttons.map(btn => ({
        buttonId: btn.buttonId,
        buttonText: { displayText: btn.buttonText },
        type: btn.type
      }))
    });
  }

  /**
   * 😊 Enviar reação
   */
  public async reactToMessage(jid: string, messageKey: any, emoji: string): Promise<boolean> {
    if (!this.sock) return false;
    
    try {
      await this.sock.sendMessage(jid, {
        react: {
          text: emoji,
          key: messageKey
        }
      });
      return true;
    } catch (error) {
      console.error('❌ [SimpleConnection] Erro ao enviar reação:', error);
      return false;
    }
  }

  /**
   * 🔧 Obter socket
   */
  public getSocket(): WASocket | null {
    return this.sock;
  }

  /**
   * 📊 Obter estatísticas
   */
  public getStats(): any {
    return {
      isConnected: this.sock !== null && !this.isConnecting,
      reconnectAttempts: this.reconnectAttempts,
      isOnline: this.sock !== null
    };
  }

  /**
   * 👋 Inicializar sistema de boas-vindas
   */
  private async initializeWelcomeService(): Promise<void> {
    try {
      console.log('🔧 [SimpleConnection] ===========================================');
      console.log('🔧 [SimpleConnection] INICIALIZANDO SISTEMA DE BOAS-VINDAS');
      console.log('🔧 [SimpleConnection] ===========================================');
      console.log('🔧 [SimpleConnection] Socket disponível:', !!this.sock);
      console.log('🔧 [SimpleConnection] WelcomeService disponível:', !!this.welcomeService);
      
      if (this.sock) {
        console.log('🚀 [SimpleConnection] Chamando welcomeService.initialize...');
        await this.welcomeService.initialize(this.sock);
        console.log('✅ [SimpleConnection] ===========================================');
        console.log('✅ [SimpleConnection] SISTEMA DE BOAS-VINDAS INICIALIZADO!');
        console.log('✅ [SimpleConnection] ===========================================');
      } else {
        console.error('❌ [SimpleConnection] Socket não disponível para inicializar boas-vindas');
      }
    } catch (error) {
      console.error('❌ [SimpleConnection] ===========================================');
      console.error('❌ [SimpleConnection] ERRO AO INICIALIZAR SISTEMA DE BOAS-VINDAS!');
      console.error('❌ [SimpleConnection] ===========================================');
      console.error('❌ [SimpleConnection] Erro:', error);
    }
  }

  /**
   * 🛑 Parar conexão
   */
  public async stop(): Promise<void> {
    try {
      console.log('🛑 [SimpleConnection] Parando conexão...');
      
      // 💾 SALVAR CREDENCIAIS ANTES DE PARAR
      await this.saveCredentialsBeforeStop();
      
      if (this.sock) {
        await this.sock.logout();
      }
      
      await this.healthServer.stop();
      
      console.log('✅ [SimpleConnection] Conexão parada');
      
    } catch (error) {
      console.error('❌ [SimpleConnection] Erro ao parar:', error);
    }
  }

  /**
   * 💾 Salva credenciais antes de parar a conexão
   */
  private async saveCredentialsBeforeStop(): Promise<void> {
    try {
      console.log('💾 [SimpleConnection] Salvando credenciais antes de parar...');
      
      if (this.sock && this.sock.ev) {
        // Forçar salvamento de credenciais
        this.sock.ev.emit('creds.update', {});
        console.log('💾 [SimpleConnection] Evento de salvamento de credenciais disparado');
        
        // Aguardar um pouco para garantir que o salvamento seja processado
        await new Promise(resolve => setTimeout(resolve, 500));
        console.log('✅ [SimpleConnection] Credenciais salvas com sucesso');
      } else {
        console.log('⚠️ [SimpleConnection] Socket não disponível - credenciais podem não ter sido salvas');
      }
      
    } catch (error) {
      console.error('❌ [SimpleConnection] Erro ao salvar credenciais:', error);
      // Não falhar o stop por causa de erro no salvamento
    }
  }
}
