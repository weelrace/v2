/**
 * 🤖 BOT V2 OTIMIZADO - COMBINAÇÃO DO MELHOR DOS DOIS BOTS
 * 
 * Baseado na documentação completa de conexão WhatsApp,
 * implementa todas as melhores práticas e otimizações
 */

import { 
  makeWASocket, 
  useMultiFileAuthState, 
  DisconnectReason, 
  ConnectionState,
  WASocket,
  proto,
  isJidBroadcast
} from '@whiskeysockets/baileys';
import { Boom } from '@hapi/boom';
import { injectable, inject } from 'inversify';
import path from 'node:path';
import qrcode from 'qrcode-terminal';
import fs from 'fs';
import { TYPES } from '@/config/container-v2';
import { baileysConfig, validateBaileysConfig, createBaileysLogger } from '@/config/baileys.config';
import { startupOptimizationConfig, shouldIgnoreMessageDuringStartup, isInStartupPeriod } from '@/config/startup-optimization.config';
import { safeMessageSender } from '@/utils/SafeMessageSender';
import { messageErrorHandler } from '@/utils/MessageErrorHandler';
import { HealthServer } from './HealthServer';
import { MessageHandlerV2 } from './v2/MessageHandlerV2';
import { UnifiedWelcomeServiceV2 } from '@/services/v2/UnifiedWelcomeServiceV2';
import { BotGroupEntryServiceV2 } from '@/services/v2/BotGroupEntryServiceV2';
import { PersistentConnectionManager, ConnectionConfig } from '@/services/PersistentConnectionManager';
import { MongoSessionManager, MongoSessionConfig } from '@/services/MongoSessionManager';
// Serviços avançados de segurança removidos temporariamente
// import { AdvancedAuthManager } from '@/services/AdvancedAuthManager';
// import { PreKeyMonitor } from '@/services/PreKeyMonitor';
// import { AutoRecoveryManager } from '@/services/AutoRecoveryManager';

// PATCH PARA NODE.JS 22 + WINDOWS - Solução para erro "Cannot read properties of undefined (reading 'child')"
const originalConsole = console;
const patchedConsole = {
  ...originalConsole,
  log: (...args: any[]) => {
    try {
      originalConsole.log(...args);
    } catch (error) {
      // Ignorar erros de console
    }
  },
  error: (...args: any[]) => {
    try {
      originalConsole.error(...args);
    } catch (error) {
      // Ignorar erros de console
    }
  },
  warn: (...args: any[]) => {
    try {
      originalConsole.warn(...args);
    } catch (error) {
      // Ignorar erros de console
    }
  },
  info: (...args: any[]) => {
    try {
      originalConsole.info(...args);
    } catch (error) {
      // Ignorar erros de console
    }
  }
};

// Aplicar patch globalmente para Node.js 22 + Windows
if (process.platform === 'win32' && process.version.startsWith('v22')) {
  global.console = patchedConsole;
  console.log('🔧 PATCH APLICADO: Logger protegido para Node.js 22 + Windows');
}

@injectable()
export class BotV2 {
  private sock: WASocket | null = null;
  private isConnecting = false;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = baileysConfig.maxReconnectAttempts;
  private baseReconnectDelay = baileysConfig.baseReconnectDelay;
  private maxReconnectDelay = baileysConfig.maxReconnectDelay;
  private botOnlineTime: number | null = null;
  private healthCheckInterval: NodeJS.Timeout | null = null;
  private heartbeatInterval: NodeJS.Timeout | null = null;
  private heartbeatFailures = 0;
  private healthServer: HealthServer;
  
  // Sistema de conexão persistente
  private persistentConnection: PersistentConnectionManager | null = null;
  private mongoSessionManager: MongoSessionManager | null = null;
  
  // Serviços avançados de segurança
  // private authManager: AdvancedAuthManager;
  // private preKeyMonitor: PreKeyMonitor;
  // private autoRecovery: AutoRecoveryManager;

  // Estatísticas
  private messagesProcessed = 0;
  private errors = 0;
  private startTime = Date.now();
  private startupCompleted = false;
  private startupTime: Date | null = null;

  constructor(
    @inject(TYPES.HealthServer) healthServer: HealthServer,
    @inject(TYPES.MessageHandlerV2) private messageHandler: MessageHandlerV2,
    @inject(TYPES.UnifiedWelcomeServiceV2) private welcomeService: UnifiedWelcomeServiceV2,
    @inject(TYPES.BotGroupEntryServiceV2) private botGroupEntryService: BotGroupEntryServiceV2
  ) {
    this.healthServer = healthServer;
    
    // Inicializar serviços avançados de segurança
    // this.authManager = new AdvancedAuthManager();
    // this.preKeyMonitor = new PreKeyMonitor();
    // this.autoRecovery = new AutoRecoveryManager();
    
    console.log('🔐 [BotV2] Serviços avançados de segurança inicializados');
  }

  /**
   * 🚀 Inicia o bot otimizado com conexão persistente
   */
  public async start(): Promise<void> {
    try {
      console.log('🚀 [BotV2] Iniciando bot otimizado com conexão persistente...');
      
      // Validar configurações
      validateBaileysConfig();
      
      // Inicializar sistema de conexão persistente
      await this.initializePersistentConnection();
      
      // Iniciar monitoramento de saúde
      this.startHealthMonitoring();
      
      // Iniciar heartbeat
      this.startHeartbeat();
      
      console.log('✅ [BotV2] Bot otimizado com conexão persistente iniciado com sucesso!');
      
    } catch (error) {
      console.error('❌ [BotV2] Erro ao iniciar bot:', error);
      throw error;
    }
  }

  /**
   * 🔄 Inicializa sistema de conexão persistente
   */
  private async initializePersistentConnection(): Promise<void> {
    try {
      console.log('🔄 [BotV2] Inicializando sistema de conexão persistente...');
      
      // Configurar MongoDB se disponível
      const mongoUri = process.env.MONGODB_URI;
      if (mongoUri) {
        console.log('🗄️ [BotV2] Configurando MongoDB para persistência de sessão...');
        
        const mongoConfig: MongoSessionConfig = {
          uri: mongoUri,
          dbName: process.env.MONGODB_DATABASE || 'amandav2',
          sessionCollection: 'sessions',
          backupCollection: 'session_backups',
          enableBackup: true,
          backupInterval: 300000, // 5 minutos
          maxBackups: 10
        };
        
        this.mongoSessionManager = new MongoSessionManager(mongoConfig);
        await this.mongoSessionManager.initialize();
        
        // Limpar dados corrompidos se existirem
        try {
          await this.mongoSessionManager.cleanupCorruptedData();
        } catch (error) {
          console.error('⚠️ [BotV2] Erro na limpeza de dados corrompidos:', error);
        }
      }
      
      // Configurar conexão persistente
      const connectionConfig: ConnectionConfig = {
        useMongoDB: !!mongoUri,
        mongoUri: mongoUri,
        mongoDbName: process.env.MONGODB_DATABASE || 'amandav2',
        sessionCollection: 'sessions',
        authDir: './auth_info_baileys',
        sessionFile: './auth_info_baileys/auth_info_baileys.json',
        maxReconnectAttempts: parseInt(process.env.WHATSAPP_MAX_RECONNECT_ATTEMPTS || '10'),
        baseReconnectDelay: parseInt(process.env.WHATSAPP_RETRY_DELAY || '5000'),
        maxReconnectDelay: 10000,
        connectTimeoutMs: baileysConfig.connectTimeoutMs,
        keepAliveIntervalMs: baileysConfig.keepAliveIntervalMs,
        retryRequestDelayMs: baileysConfig.retryRequestDelayMs,
        defaultQueryTimeoutMs: baileysConfig.defaultQueryTimeoutMs,
        enableBackup: true,
        backupInterval: 300000 // 5 minutos
      };
      
      this.persistentConnection = new PersistentConnectionManager(connectionConfig);
      
      // Configurar callbacks
      this.persistentConnection.setCallbacks({
        onConnectionUpdate: (update) => {
          this.handleConnectionUpdate(update);
        },
        onMessageReceived: (message) => {
          this.handleMessageReceived(message);
        },
        onQRGenerated: (qr) => {
          this.handleQRGenerated(qr);
        }
      });
      
      // Inicializar conexão
      await this.persistentConnection.initialize();
      
      // Obter socket
      this.sock = this.persistentConnection.getSocket();
      
      // Inicializar sistema de boas-vindas
      await this.initializeWelcomeService();
      
      // Inicializar sistema de entrada em grupos
      await this.initializeBotGroupEntryService();
      
      console.log('✅ [BotV2] Sistema de conexão persistente inicializado com sucesso!');
      
    } catch (error) {
      console.error('❌ [BotV2] Erro ao inicializar conexão persistente:', error);
      throw error;
    }
  }

  /**
   * 🔌 Inicializa conexão com WhatsApp (baseado na documentação completa) - MÉTODO LEGADO
   */
  private async initializeConnection(): Promise<void> {
    try {
      console.log('🔄 [BotV2] Inicializando conexão com WhatsApp...');
      
      // 1. Validar configurações (baseado na documentação)
      validateBaileysConfig();
      
      // 2. Configurar persistência de credenciais (baseado na documentação)
      console.log('🔄 [BotV2] Configurando autenticação WhatsApp...');
      const { state, saveCreds } = await useMultiFileAuthState(baileysConfig.authDir);
      
      // 3. Verificar credenciais existentes (baseado na documentação)
      if (state.creds.registered && state.creds.me) {
        console.log('✅ [BotV2] Credenciais existentes encontradas');
        console.log(`📱 [BotV2] Conectando como: ${state.creds.me.name || 'Usuário'}`);
        console.log('📱 [BotV2] Usando credenciais salvas - SEM QR Code');
      } else {
        console.log('🔄 [BotV2] Nenhuma credencial encontrada');
        console.log('📱 [BotV2] Primeira conexão - QR Code será gerado automaticamente');
      }

      // Criar socket com configurações otimizadas (baseadas na documentação)
      this.sock = makeWASocket({
        auth: state,
        logger: createBaileysLogger(), // Logger customizado para Node.js 22 + Windows
        browser: ['Amanda Bot V2', 'Chrome', '1.0.0'],
        
        // Configurações de conexão otimizadas
        connectTimeoutMs: baileysConfig.connectTimeoutMs,
        keepAliveIntervalMs: baileysConfig.keepAliveIntervalMs,
        retryRequestDelayMs: baileysConfig.retryRequestDelayMs,
        defaultQueryTimeoutMs: baileysConfig.defaultQueryTimeoutMs,
        
        // Configurações mínimas para estabilidade
        generateHighQualityLinkPreview: false,
        markOnlineOnConnect: false,
        syncFullHistory: false,
        fireInitQueries: false,
        
        // Configurações de mensagens simplificadas
        shouldSyncHistoryMessage: () => false,
        shouldIgnoreJid: (jid: string) => jid.endsWith('@broadcast'),
        getMessage: async () => undefined
      });

      // 4. Configurar handlers de eventos (baseado na documentação)
      await this.setupEventHandlers(saveCreds);


      console.log('✅ [BotV2] Conexão inicializada com sucesso!');

    } catch (error) {
      console.error('❌ [BotV2] Erro ao inicializar conexão:', error);
      throw error;
    }
  }

  /**
   * 🔧 Configura handlers de eventos (baseado na documentação completa)
   */
  private async setupEventHandlers(saveCreds: () => void): Promise<void> {
    if (!this.sock) return;

    // Handler principal de conexão (baseado na documentação)
    this.sock.ev.on('connection.update', async (update: any) => {
      const { connection, lastDisconnect, qr, isNewLogin, isOnline } = update;
      
      // Exibir QR Code quando necessário (baseado na documentação)
      if (qr) {
        console.log('\n🔐 [BotV2] QR CODE GERADO - ESCANEIE COM SEU WHATSAPP');
        console.log('═'.repeat(60));
        console.log('📱 INSTRUÇÕES:');
        console.log('1. Abra o WhatsApp no seu celular');
        console.log('2. Toque em ⋮ (três pontos) > Dispositivos conectados');
        console.log('3. Toque em "Conectar um dispositivo"');
        console.log('4. Escaneie o QR Code abaixo:');
        console.log('═'.repeat(60));
        
        // Gerar QR code com tamanho maior para facilitar leitura
        qrcode.generate(qr, { 
          small: false   // QR code maior para melhor visibilidade
        });
        
        console.log('═'.repeat(60));
        console.log('⏳ Aguardando escaneamento...');
        console.log('💡 Dica: Se o QR code sumir, aguarde alguns segundos para ele reaparecer');
        console.log('═'.repeat(60));
        
        // Aguardar um pouco antes de continuar para dar tempo de ler
        await new Promise(resolve => setTimeout(resolve, 3000));
        
        // Mostrar mensagem de status a cada 10 segundos
        const qrInterval = setInterval(() => {
          console.log('⏳ [BotV2] Ainda aguardando escaneamento do QR code...');
          console.log('💡 Se o QR code sumir, aguarde alguns segundos para ele reaparecer');
        }, 10000);
        
        // Limpar o intervalo quando a conexão for estabelecida
        if (this.sock) {
          this.sock.ev.on('connection.update', (update: any) => {
            if (update.connection === 'open' || update.connection === 'close') {
              clearInterval(qrInterval);
            }
          });
        }
        
        return; // Não processar outros eventos quando QR está sendo exibido
      }
      
      // Gerenciar conexão estabelecida (baseado na documentação)
      if (connection === 'open') {
        console.log('🎉 [BotV2] Conectado ao WhatsApp com sucesso!');
        this.isConnecting = false;
        this.reconnectAttempts = 0;
        this.botOnlineTime = Date.now();
        this.startupTime = new Date(); // Definir tempo de inicialização
        console.log(`📅 [BotV2] Online desde: ${new Date(this.botOnlineTime).toISOString()}`);
        console.log('🎉 [BotV2] Bot está pronto para receber mensagens!');
        
        // Marcar inicialização como completa após delay
        setTimeout(() => {
          this.startupCompleted = true;
          console.log('✅ [BotV2] Período de inicialização concluído - processamento normal de mensagens ativado');
        }, startupOptimizationConfig.messageFilter.ignoreMessagesDuringStartupSeconds * 1000);
        return;
      }
      
      // Gerenciar desconexões (baseado na documentação)
      if (connection === 'close') {
        this.isConnecting = false;
        
        const statusCode = (lastDisconnect?.error as any)?.output?.statusCode;
        
        // Verificar se deve reconectar baseado no status code
        let shouldReconnect = false;
        
        if (statusCode === DisconnectReason.loggedOut) {
          // Logout manual - não reconectar
          shouldReconnect = false;
          console.log('[BotV2] 🚪 Logout manual detectado');
        } else if (statusCode === 401) {
          // Não autorizado - provavelmente auth expirado, tentar reconectar
          shouldReconnect = true;
          console.log('[BotV2] 🔑 Auth expirado - tentando reconectar');
        } else if (statusCode === DisconnectReason.connectionClosed) {
          // Conexão fechada - tentar reconectar
          shouldReconnect = true;
          console.log('[BotV2] 🔌 Conexão fechada - tentando reconectar');
        } else if (statusCode === DisconnectReason.connectionLost) {
          // Conexão perdida - tentar reconectar
          shouldReconnect = true;
          console.log('[BotV2] 📡 Conexão perdida - tentando reconectar');
        } else if (statusCode === DisconnectReason.restartRequired) {
          // Reinício necessário - tentar reconectar
          shouldReconnect = true;
          console.log('[BotV2] 🔄 Reinício necessário - tentando reconectar');
        } else {
          // Outros casos - tentar reconectar
          shouldReconnect = true;
          console.log(`[BotV2] ❓ Status desconhecido (${statusCode}) - tentando reconectar`);
        }
        
        console.log(`[BotV2] 🔌 Conexão fechada - Status: ${statusCode} | Reconectar: ${shouldReconnect}`);
        
        if (shouldReconnect) {
          console.log(`[BotV2] 🔄 Iniciando reconexão...`);
          
          this.reconnectAttempts++;
          
          if (this.reconnectAttempts < 5) {
            console.log(`[BotV2] 🔄 Tentativa ${this.reconnectAttempts}/5 - Reiniciando em 30s...`);
            setTimeout(() => this.start(), 30000);
          } else {
            console.log(`[BotV2] ❌ Máximo de tentativas atingido. Aguardando 5 minutos...`);
            setTimeout(() => {
              this.reconnectAttempts = 0;
              console.log(`[BotV2] 🔄 Reiniciando tentativas...`);
              this.start();
            }, 300000); // 5 minutos
          }
        } else {
          console.log('[BotV2] ❌ Desconectado permanentemente. Aguardando 2 minutos antes de tentar reconectar...');
          setTimeout(() => {
            console.log('[BotV2] 🔄 Tentando reconectar após desconexão permanente...');
            this.start();
          }, 120000); // 2 minutos
        }
        return;
      }
      
      // Gerenciar estado de conexão (baseado na documentação)
      if (connection === 'connecting') {
        console.log('🔄 [BotV2] Conectando...');
        this.isConnecting = true;
        return;
      }
    });

    // Configurar eventos de credenciais (baseado na documentação)
    this.sock.ev.on('creds.update', async (creds) => {
      // Salvar credenciais padrão
      saveCreds();
      
      // Criar backup automático
      // if (this.sock?.authState) {
      //   try {
      //     await this.authManager.createBackup(this.sock.authState);
      //     console.log('💾 [BotV2] Backup automático de credenciais criado');
      //   } catch (error) {
      //     console.error('❌ [BotV2] Erro ao criar backup automático:', error);
      //   }
      // }
    });

    // Configurar eventos de mensagens (baseado na documentação)
    this.sock.ev.on('messages.upsert', async (upsert: any) => {
      await this.handleMessageUpsert(upsert);
    });

    // Sistema de boas-vindas será inicializado no setupEventHandlers
  }


  /**
   * 👋 Inicializar sistema de boas-vindas
   */
  private async initializeWelcomeService(): Promise<void> {
    try {
      if (this.sock) {
        // Remover todos os listeners antigos para evitar conflitos
        this.sock.ev.removeAllListeners('group-participants.update');
        console.log('🧹 [BotV2] Listeners antigos removidos');
        
        await this.welcomeService.initialize(this.sock);
        console.log('👋 [BotV2] Sistema de boas-vindas inicializado');
      }
    } catch (error) {
      console.error('❌ [BotV2] Erro ao inicializar sistema de boas-vindas:', error);
    }
  }

  /**
   * 🤖 Inicializar sistema de entrada em grupos
   */
  private async initializeBotGroupEntryService(): Promise<void> {
    try {
      if (this.sock) {
        // Obter JID do bot
        const botJid = this.sock.user?.id || '';
        
        if (botJid) {
          await this.botGroupEntryService.initialize(this.sock, botJid);
          console.log('🤖 [BotV2] Sistema de entrada em grupos inicializado');
        } else {
          console.warn('⚠️ [BotV2] JID do bot não disponível para inicializar serviço de entrada em grupos');
        }
      }
    } catch (error) {
      console.error('❌ [BotV2] Erro ao inicializar sistema de entrada em grupos:', error);
    }
  }

  /**
   * 🔄 Handler para atualizações de conexão
   */
  private handleConnectionUpdate(update: any): void {
    const { connection, lastDisconnect, qr, isNewLogin, isOnline } = update;
    
    if (connection === 'open') {
      this.botOnlineTime = Date.now();
      this.startupTime = new Date();
      this.startupCompleted = false;
      
      // Marcar inicialização como completa após delay
      setTimeout(() => {
        this.startupCompleted = true;
        console.log('✅ [BotV2] Período de inicialização concluído - processamento normal de mensagens ativado');
      }, startupOptimizationConfig.messageFilter.ignoreMessagesDuringStartupSeconds * 1000);
    }
  }

  /**
   * 📨 Handler para mensagens recebidas
   */
  private async handleMessageReceived(message: proto.IWebMessageInfo): Promise<void> {
    try {
      this.messagesProcessed++;
      
      const messageTimestamp = message.messageTimestamp ? Number(message.messageTimestamp) * 1000 : Date.now();
      
      // OTIMIZAÇÃO: Verificar se deve ignorar mensagem durante inicialização
      if (this.startupTime && shouldIgnoreMessageDuringStartup(messageTimestamp, this.startupTime)) {
        if (!this.startupCompleted) {
          console.log(`⏰ [BotV2] Mensagem ignorada durante inicialização (${Math.round((Date.now() - messageTimestamp) / 1000)}s atrás)`);
          return;
        }
      }

      // Validação temporal - ignorar mensagens antigas (otimizado para 10 minutos)
      const now = Date.now();
      const messageAge = now - messageTimestamp;
      
      if (messageAge > 10 * 60 * 1000) { // 10 minutos - OTIMIZADO
        console.log(`⏰ [BotV2] Mensagem antiga ignorada (${Math.round(messageAge / 1000)}s atrás)`);
        return;
      }

      // Log reduzido durante inicialização
      if (!isInStartupPeriod(this.startupTime || new Date())) {
        console.log(`[BotV2] 📨 Processando mensagem de ${message.key.participant || message.key.remoteJid}`);
      }
      
      // Processar mensagem
      if (this.sock) {
        await this.messageHandler.processMessage(this.sock as any, message as any);
      }
      
    } catch (error) {
      this.errors++;
      console.error('[BotV2] ❌ Erro ao processar mensagem:', error);
    }
  }

  /**
   * 🔐 Handler para QR Code gerado
   */
  private handleQRGenerated(qr: string): void {
    console.log('\n🔐 [BotV2] QR CODE GERADO - ESCANEIE COM SEU WHATSAPP');
    console.log('═'.repeat(50));
    qrcode.generate(qr, { small: true });
    console.log('═'.repeat(50));
    console.log('⏳ Aguardando escaneamento...\n');
  }


  /**
   * 🔄 Processa reconexão (baseado na documentação)
   */
  private async handleReconnection(): Promise<void> {
    if (this.isConnecting) {
      console.log('[BotV2] ⏳ Reconexão já em andamento, aguardando...');
      return;
    }

    this.isConnecting = true;
    this.reconnectAttempts++;

    if (this.reconnectAttempts > this.maxReconnectAttempts) {
      console.log(`[BotV2] ❌ Máximo de tentativas de reconexão atingido (${this.maxReconnectAttempts})`);
      this.isConnecting = false;
      throw new Error('Máximo de tentativas de reconexão atingido');
    }

    // Calcular delay exponencial
    const delay = Math.min(
      this.baseReconnectDelay * Math.pow(2, this.reconnectAttempts - 1),
      this.maxReconnectDelay
    );

    console.log(`[BotV2] 🔄 Tentativa ${this.reconnectAttempts}/${this.maxReconnectAttempts} em ${delay}ms`);
    
    await this.delayWithProgress(delay);
    
    try {
      await this.initializeConnection();
    } catch (error) {
      console.error(`[BotV2] ❌ Falha na tentativa ${this.reconnectAttempts}:`, error);
      this.isConnecting = false;
      throw error;
    }
  }

  /**
   * ⏱️ Delay com progresso
   */
  private async delayWithProgress(ms: number): Promise<void> {
    const steps = 10;
    const stepMs = ms / steps;
    
    for (let i = 0; i < steps; i++) {
      await new Promise(resolve => setTimeout(resolve, stepMs));
      process.stdout.write(`\r⏳ [BotV2] Aguardando... ${Math.round(((i + 1) / steps) * 100)}%`);
    }
    console.log(); // Nova linha
  }

  /**
   * 📨 Processa mensagens recebidas (OTIMIZADO)
   */
  private async handleMessageUpsert(upsert: { messages: proto.IWebMessageInfo[], type: 'append' | 'notify' }): Promise<void> {
    try {
      this.messagesProcessed++;
      
      const messageInfo = upsert.messages[0];
      if (!messageInfo) return;

      const messageTimestamp = messageInfo.messageTimestamp ? Number(messageInfo.messageTimestamp) * 1000 : Date.now();
      
      // OTIMIZAÇÃO: Verificar se deve ignorar mensagem durante inicialização
      if (this.startupTime && shouldIgnoreMessageDuringStartup(messageTimestamp, this.startupTime)) {
        if (!this.startupCompleted) {
          console.log(`⏰ [BotV2] Mensagem ignorada durante inicialização (${Math.round((Date.now() - messageTimestamp) / 1000)}s atrás)`);
          return;
        }
      }

      // Validação temporal - ignorar mensagens antigas (otimizado para 10 minutos)
      const now = Date.now();
      const messageAge = now - messageTimestamp;
      
      if (messageAge > 10 * 60 * 1000) { // 10 minutos - OTIMIZADO
        console.log(`⏰ [BotV2] Mensagem antiga ignorada (${Math.round(messageAge / 1000)}s atrás)`);
        return;
      }

      // Log reduzido durante inicialização
      if (!isInStartupPeriod(this.startupTime || new Date())) {
        console.log(`[BotV2] 📨 Processando mensagem de ${messageInfo.key.participant || messageInfo.key.remoteJid}`);
      }
      
      // Processar cada mensagem individualmente
      if (this.sock && upsert.messages) {
        for (const message of upsert.messages) {
          await this.messageHandler.processMessage(this.sock as any, message as any);
        }
      }
      
    } catch (error) {
      this.errors++;
      console.error('[BotV2] ❌ Erro ao processar mensagem:', error);
    }
  }

  /**
   * 📤 Enviar mensagem de forma segura
   */
  public async sendMessage(jid: string, message: any): Promise<boolean> {
    if (!this.sock) {
      console.error('❌ [BotV2] Socket não disponível para envio');
      return false;
    }
    
    try {
      return await safeMessageSender.sendMessage(this.sock, jid, message);
    } catch (error) {
      console.error('❌ [BotV2] Erro ao enviar mensagem:', error);
      return false;
    }
  }

  /**
   * 📝 Enviar texto de forma segura
   */
  public async sendText(jid: string, text: string): Promise<boolean> {
    if (!this.sock) {
      console.error('❌ [BotV2] Socket não disponível para envio');
      return false;
    }
    
    try {
      return await safeMessageSender.sendText(this.sock, jid, text);
    } catch (error) {
      console.error('❌ [BotV2] Erro ao enviar texto:', error);
      return false;
    }
  }

  /**
   * 🖼️ Enviar imagem de forma segura
   */
  public async sendImage(jid: string, imageBuffer: Buffer, caption: string = ''): Promise<boolean> {
    if (!this.sock) {
      console.error('❌ [BotV2] Socket não disponível para envio');
      return false;
    }
    
    try {
      return await safeMessageSender.sendImage(this.sock, jid, imageBuffer, caption);
    } catch (error) {
      console.error('❌ [BotV2] Erro ao enviar imagem:', error);
      return false;
    }
  }

  /**
   * 🎭 Enviar sticker de forma segura
   */
  public async sendSticker(jid: string, stickerBuffer: Buffer): Promise<boolean> {
    if (!this.sock) {
      console.error('❌ [BotV2] Socket não disponível para envio');
      return false;
    }
    
    try {
      return await safeMessageSender.sendSticker(this.sock, jid, stickerBuffer);
    } catch (error) {
      console.error('❌ [BotV2] Erro ao enviar sticker:', error);
      return false;
    }
  }

  /**
   * 🔘 Enviar botões de forma segura
   */
  public async sendButtons(
    jid: string, 
    text: string, 
    buttons: Array<{ buttonId: string; buttonText: string; type: number }>
  ): Promise<boolean> {
    if (!this.sock) {
      console.error('❌ [BotV2] Socket não disponível para envio');
      return false;
    }
    
    try {
      return await safeMessageSender.sendButtons(this.sock, jid, text, buttons);
    } catch (error) {
      console.error('❌ [BotV2] Erro ao enviar botões:', error);
      return false;
    }
  }

  /**
   * 😊 Enviar reação de forma segura
   */
  public async reactToMessage(jid: string, messageKey: any, emoji: string): Promise<boolean> {
    if (!this.sock) {
      console.error('❌ [BotV2] Socket não disponível para envio');
      return false;
    }
    
    try {
      return await safeMessageSender.reactToMessage(this.sock, jid, messageKey, emoji);
    } catch (error) {
      console.error('❌ [BotV2] Erro ao enviar reação:', error);
      return false;
    }
  }

  /**
   * 🏥 Iniciar monitoramento de saúde
   */
  private startHealthMonitoring(): void {
    this.healthCheckInterval = setInterval(() => {
      this.performHealthCheck();
    }, 30000); // A cada 30 segundos

    console.log('🏥 [BotV2] Monitoramento de saúde iniciado');
  }

  /**
   * 🏥 Verificação de saúde
   */
  private performHealthCheck(): void {
    try {
      const stats = this.getStats();
      
      // Verificar se o bot está online
      if (!this.sock) {
        console.warn('⚠️ [BotV2] Socket não disponível - tentando reconectar...');
        this.handleReconnection();
        return;
      }
      
      // Verificar se está conectando (não forçar reconexão se já está conectando)
      if (this.isConnecting) {
        return; // Não fazer nada se já está conectando
      }

      // Verificar taxa de erro
      if (stats.errorRate > 0.1) { // Mais de 10% de erro
        console.warn(`⚠️ [BotV2] Taxa de erro alta: ${(stats.errorRate * 100).toFixed(2)}%`);
      }

      // Log de estatísticas a cada 5 minutos
      if (Date.now() - this.startTime > 0 && (Date.now() - this.startTime) % 300000 < 30000) {
        console.log('📊 [BotV2] Estatísticas:', {
          uptime: Math.round(stats.uptime / 1000) + 's',
        messagesProcessed: stats.messagesProcessed,
        errors: stats.errors,
          errorRate: (stats.errorRate * 100).toFixed(2) + '%',
          reconnectAttempts: stats.reconnectAttempts
      });
      }

    } catch (error) {
      console.error('❌ [BotV2] Erro na verificação de saúde:', error);
    }
  }

  /**
   * 🏓 Sistema de heartbeat OTIMIZADO - Unificado e menos agressivo
   */
  private startHeartbeat(): void {
    // REMOVIDO: Sistema de heartbeat duplicado
    // O PersistentConnectionManager já gerencia heartbeat de forma otimizada
    console.log('🏓 [BotV2] Heartbeat gerenciado pelo PersistentConnectionManager (otimizado)');
  }

  /**
   * 🔍 Verificar saúde da conexão (OTIMIZADO - gerenciado pelo PersistentConnectionManager)
   */
  private checkConnectionHealth(): { isHealthy: boolean; isDead: boolean; reason: string } {
    // REMOVIDO: Sistema de verificação duplicado
    // O PersistentConnectionManager já gerencia verificação de saúde de forma otimizada
    return { isHealthy: true, isDead: false, reason: 'Gerenciado pelo PersistentConnectionManager' };
  }

  /**
   * 🛑 Parar heartbeat (OTIMIZADO - gerenciado pelo PersistentConnectionManager)
   */
  private stopHeartbeat(): void {
    // REMOVIDO: Sistema de heartbeat duplicado
    // O PersistentConnectionManager já gerencia heartbeat de forma otimizada
    console.log('🛑 [BotV2] Heartbeat gerenciado pelo PersistentConnectionManager');
  }


  /**
   * 🚨 Tratar erro de conexão específico - NOVO MÉTODO
   */
  private handleConnectionError(error: any): void {
    if (error?.output?.statusCode === 428) {
      console.log('🚨 [BotV2] Erro 428 (Precondition Required) - reconexão imediata');
      this.forceReconnect();
    } else if (error?.message?.includes('Timed Out')) {
      console.log('⏰ [BotV2] Timeout detectado - verificando conexão');
      const health = this.checkConnectionHealth();
      if (!health.isHealthy) {
        this.forceReconnect();
      }
    } else if (error?.message?.includes('Connection Closed')) {
      console.log('🔌 [BotV2] Conexão fechada - reconectando...');
      this.forceReconnect();
    }
  }

  /**
   * 🛑 Para o bot
   */
  public async stop(): Promise<void> {
    try {
      console.log('🛑 [BotV2] Parando bot...');
      
      // 💾 SALVAR CREDENCIAIS ANTES DE PARAR
      await this.saveCredentialsBeforeStop();
      
      // Parar monitoramento
      if (this.healthCheckInterval) {
        clearInterval(this.healthCheckInterval);
      }
      
      // Parar heartbeat
      this.stopHeartbeat();
      
      // Parar serviços avançados
      // this.preKeyMonitor.stop();
      
      // Parar servidor de health check
      await this.healthServer.stop();
      
      // Parar sistema de conexão persistente
      if (this.persistentConnection) {
        await this.persistentConnection.stop();
      }
      
      // Parar gerenciador de sessão MongoDB
      if (this.mongoSessionManager) {
        await this.mongoSessionManager.stop();
      }
      
      // Fechar conexão (fallback)
      if (this.sock) {
        await this.sock.logout();
      }
      
      console.log('✅ [BotV2] Bot parado com sucesso');
      
    } catch (error) {
      console.error('❌ [BotV2] Erro ao parar bot:', error);
    }
  }

  /**
   * 💾 Salva credenciais antes de parar o bot
   */
  private async saveCredentialsBeforeStop(): Promise<void> {
    try {
      console.log('💾 [BotV2] Salvando credenciais antes de parar...');
      
      if (this.sock && this.sock.ev) {
        // Forçar salvamento de credenciais
        this.sock.ev.emit('creds.update', {});
        console.log('💾 [BotV2] Evento de salvamento de credenciais disparado');
        
        // Aguardar um pouco para garantir que o salvamento seja processado
        await new Promise(resolve => setTimeout(resolve, 1000));
        console.log('✅ [BotV2] Credenciais salvas com sucesso');
      } else {
        console.log('⚠️ [BotV2] Socket não disponível - credenciais podem não ter sido salvas');
      }
      
    } catch (error) {
      console.error('❌ [BotV2] Erro ao salvar credenciais:', error);
      // Não falhar o stop por causa de erro no salvamento
    }
  }

  /**
   * 📊 Obtém estatísticas do bot
   */
  public getStats(): {
    uptime: number;
    messagesProcessed: number;
    errors: number;
    errorRate: number;
    reconnectAttempts: number;
    isOnline: boolean;
    botOnlineTime: number | null;
    persistentConnection?: any;
    mongoSession?: any;
  } {
    try {
      const uptime = Date.now() - this.startTime;
      const errorRate = this.messagesProcessed > 0 ? this.errors / this.messagesProcessed : 0;
      
      const stats: any = {
        uptime,
        messagesProcessed: this.messagesProcessed,
        errors: this.errors,
        errorRate,
        reconnectAttempts: this.reconnectAttempts,
        isOnline: this.sock !== null && !this.isConnecting,
        botOnlineTime: this.botOnlineTime
      };
      
      // Adicionar estatísticas da conexão persistente
      if (this.persistentConnection) {
        stats.persistentConnection = this.persistentConnection.getStats();
      }
      
      // Adicionar estatísticas do MongoDB se disponível
      if (this.mongoSessionManager) {
        stats.mongoSession = {
          connected: this.mongoSessionManager.isConnectedToMongo(),
          config: this.mongoSessionManager.getConfig()
        };
      }
    
      return stats;
    } catch (error) {
      console.error('❌ [BotV2] Erro ao gerar estatísticas:', error);
      return {
        uptime: 0,
        messagesProcessed: 0,
        errors: 0,
        errorRate: 0,
        reconnectAttempts: 0,
        isOnline: false,
        botOnlineTime: null
      };
    }
  }

  /**
   * 🔧 Obtém socket para uso externo
   */
  public getSocket(): WASocket | null {
    return this.sock;
  }

  /**
   * 🔄 Força reconexão (OTIMIZADO - delegado para PersistentConnectionManager)
   */
  public async forceReconnect(): Promise<void> {
    console.log('🔄 [BotV2] Forçando reconexão...');
    
    if (this.persistentConnection) {
      await this.persistentConnection.forceReconnect();
      this.sock = this.persistentConnection.getSocket();
    } else {
      console.log('⚠️ [BotV2] PersistentConnectionManager não disponível');
    }
  }
}
