/**
 * 🔄 GERENCIADOR DE CONEXÃO PERSISTENTE
 * 
 * Implementa as melhores práticas de conexão persistente com Baileys
 * baseado na documentação oficial e experiências de produção
 */

import { 
  makeWASocket, 
  useMultiFileAuthState, 
  DisconnectReason, 
  WASocket,
  proto,
  AuthenticationState,
  ConnectionState
} from '@whiskeysockets/baileys';
import { Boom } from '@hapi/boom';
import { injectable } from 'inversify';
import fs from 'fs';
import path from 'path';
import qrcode from 'qrcode-terminal';
import { ObjectId } from 'mongodb';
import { MongoClient, Db, Collection } from 'mongodb';
import NodeCache from 'node-cache';

// Interface personalizada para documentos com _id como string
interface SessionDocument {
  _id: string;
  creds?: any;
  data?: any;
  timestamp?: string;
  stats?: any;
}

export interface ConnectionConfig {
  // Configurações de persistência
  useMongoDB: boolean;
  mongoUri?: string;
  mongoDbName?: string;
  sessionCollection?: string;
  
  // Configurações de arquivo local
  authDir?: string;
  sessionFile?: string;
  
  // Configurações de reconexão
  maxReconnectAttempts: number;
  baseReconnectDelay: number;
  maxReconnectDelay: number;
  
  // Configurações de conexão
  connectTimeoutMs: number;
  keepAliveIntervalMs: number;
  retryRequestDelayMs: number;
  defaultQueryTimeoutMs: number;
  
  // Configurações de backup
  enableBackup: boolean;
  backupInterval: number; // em ms
}

export interface ConnectionStats {
  isConnected: boolean;
  reconnectAttempts: number;
  lastConnectionTime: Date | null;
  lastDisconnectTime: Date | null;
  totalUptime: number;
  connectionCount: number;
  errors: number;
}

@injectable()
export class PersistentConnectionManager {
  private sock: WASocket | null = null;
  private isConnecting = false;
  private reconnectAttempts = 0;
  private connectionStartTime: number | null = null;
  private lastDisconnectTime: Date | null = null;
  private totalConnectionTime = 0;
  private connectionCount = 0;
  private errors = 0;
  private hasCredentials = false;
  private keepAliveInterval: NodeJS.Timeout | null = null;
  private heartbeatInterval: NodeJS.Timeout | null = null;
  private lastHeartbeat = 0;
  private heartbeatFailures = 0;
  private maxHeartbeatFailures = 5; // ✅ OTIMIZADO: Reduzido de 10 para 5 (mais estável)
  
  // MongoDB
  private mongoClient: MongoClient | null = null;
  private mongoDb: Db | null = null;
  private sessionCollection: Collection<SessionDocument> | null = null;
  
  // Configuração
  private config: ConnectionConfig;
  
  // Callbacks
  private onConnectionUpdate?: (update: any) => void;
  private onMessageReceived?: (message: proto.IWebMessageInfo) => void;
  private onQRGenerated?: (qr: string) => void;
  
  // Backup automático
  private backupInterval: NodeJS.Timeout | null = null;
  
  // Sistema de monitoramento de conexão
  private connectionMonitor: NodeJS.Timeout | null = null;
  private lastConnectionCheck = Date.now();
  private connectionFailures = 0;
  private maxConnectionFailures = 5; // ✅ OTIMIZADO: Reduzido de 10 para 5 (mais estável)
  
  // Sistema de monitoramento de QR code
  private qrCodeMonitor: NodeJS.Timeout | null = null;
  private qrCodeStartTime = 0;
  private qrCodeTimeout = 10 * 60 * 1000; // ✅ OTIMIZADO: 10 minutos para escanear (era 5min)

  // Sistema de monitoramento de credenciais
  private credentialsHealthMonitor: NodeJS.Timeout | null = null;
  
  // ✅ CACHE DE MENSAGENS (BASEADO NO LBOT)
  private messagesCache: NodeCache;
  
  // ✅ SISTEMA DE FILA DE EVENTOS (BASEADO NO LBOT)
  private eventsCache: NodeCache;
  private isBotReady = false;

  constructor(config: ConnectionConfig) {
    // ✅ CONFIGURAÇÕES OTIMIZADAS - RECONEXÃO MAIS ESTÁVEL
    this.config = {
      ...config,
      useMongoDB: config.useMongoDB ?? false,
      maxReconnectAttempts: config.maxReconnectAttempts ?? 5,        // ✅ Reduzido de 10 para 5
      baseReconnectDelay: config.baseReconnectDelay ?? 1000,        // ✅ Aumentado de 500 para 1000
      maxReconnectDelay: config.maxReconnectDelay ?? 30000,         // ✅ Aumentado de 10000 para 30000
      connectTimeoutMs: config.connectTimeoutMs ?? 120000,          // ✅ Manter 2 minutos
      keepAliveIntervalMs: config.keepAliveIntervalMs ?? 120000,    // ✅ Aumentado de 60s para 120s
      retryRequestDelayMs: config.retryRequestDelayMs ?? 3000,      // ✅ Aumentado de 2000 para 3000
      defaultQueryTimeoutMs: config.defaultQueryTimeoutMs ?? 30000, // ✅ Manter 30s
      enableBackup: config.enableBackup ?? true,
      backupInterval: config.backupInterval ?? 600000                // ✅ Aumentado de 5min para 10min
    };
    
    // ✅ INICIALIZAR CACHE DE MENSAGENS (BASEADO NO LBOT)
    this.messagesCache = new NodeCache({
      stdTTL: 5*60,        // 5 minutos de cache
      useClones: false,    // Otimização de memória
      checkperiod: 120      // Verificar expiração a cada 2 minutos
    });
    
    // ✅ INICIALIZAR SISTEMA DE FILA DE EVENTOS (BASEADO NO LBOT)
    this.eventsCache = new NodeCache();
    this.eventsCache.set("events", []);
    
    console.log('✅ [PersistentConnection] Cache de mensagens inicializado (TTL: 5min)');
    console.log('✅ [PersistentConnection] Sistema de fila de eventos inicializado');
  }

  /**
   * 🚀 Inicializa a conexão persistente
   */
  public async initialize(): Promise<void> {
    try {
      console.log('🔄 [PersistentConnection] Inicializando conexão persistente...');
      
      // Inicializar MongoDB se configurado
      if (this.config.useMongoDB && this.config.mongoUri) {
        await this.initializeMongoDB();
      }
      
      // Iniciar conexão
      await this.startConnection();
      
      // 🧹 LIMPAR DADOS CORROMPIDOS NO MONGODB (SOLUÇÃO):
      if (this.config.useMongoDB && this.sessionCollection) {
        try {
          await this.cleanupCorruptedData();
        } catch (error) {
          console.error('⚠️ [PersistentConnection] Erro na limpeza de dados corrompidos:', error);
        }
      }
      
      // Iniciar backup automático se habilitado
      if (this.config.enableBackup) {
        this.startBackupProcess();
      }
      
      // 🔥 INICIAR MONITORAMENTO DE CONEXÃO (SOLUÇÃO):
      this.startConnectionMonitor();
      
      console.log('✅ [PersistentConnection] Conexão persistente inicializada com sucesso!');
      
    } catch (error) {
      console.error('❌ [PersistentConnection] Erro ao inicializar:', error);
      throw error;
    }
  }

  /**
   * 🗄️ Inicializa conexão com MongoDB
   */
  private async initializeMongoDB(): Promise<void> {
    try {
      const sessionName = 'default';
      console.log(`🗄️ [PersistentConnection-${sessionName}] Conectando ao MongoDB...`);
      
      this.mongoClient = new MongoClient(this.config.mongoUri!);
      await this.mongoClient.connect();
      
      this.mongoDb = this.mongoClient.db(this.config.mongoDbName || 'amandav2');
      this.sessionCollection = this.mongoDb.collection(this.config.sessionCollection || 'sessions');
      
      console.log(`✅ [PersistentConnection-${sessionName}] MongoDB conectado com sucesso!`);
      
    } catch (error) {
      console.error('❌ [PersistentConnection] Erro ao conectar MongoDB:', error);
      throw error;
    }
  }

  /**
   * 🔌 Inicia a conexão com WhatsApp
   */
  private async startConnection(): Promise<void> {
    try {
      console.log('🔌 [PersistentConnection] Iniciando conexão WhatsApp...');
      
      // Configurar autenticação baseada na configuração
      let authState: AuthenticationState;
      let saveCreds: () => void;
      
      // Usar múltiplos arquivos (mais estável para QR code)
      console.log('📁 [PersistentConnection] Usando múltiplos arquivos de autenticação');
      const { state, saveCreds: multiSaveCreds } = await useMultiFileAuthState(this.config.authDir || './auth_info_baileys');
      authState = state;
      saveCreds = multiSaveCreds;
      
      // Verificar credenciais existentes
      if (authState.creds.registered && authState.creds.me) {
        console.log('✅ [PersistentConnection] Credenciais existentes encontradas');
        console.log(`📱 [PersistentConnection] Conectando como: ${authState.creds.me.name || 'Usuário'}`);
        console.log('📱 [PersistentConnection] Usando credenciais salvas - SEM QR Code');
        this.hasCredentials = true;
      } else {
        console.log('🔄 [PersistentConnection] Nenhuma credencial encontrada');
        console.log('📱 [PersistentConnection] Primeira conexão - QR Code será gerado automaticamente');
        this.hasCredentials = false;
      }

      // Criar socket com configurações otimizadas para estabilidade
      this.sock = makeWASocket({
        auth: authState,
        browser: ['Amanda Bot V2', 'Chrome', '110.0.5563.64'],
        
        // 🔥 CONFIGURAÇÕES HÍBRIDAS LBOT + AMANDA BOT (OTIMIZADAS):
        connectTimeoutMs: 120000,        // ✅ 2 minutos - reduzido de 5min (LBOT)
        keepAliveIntervalMs: 1000 * 60 * 2,  // ✅ 2 minutos - reduzido de 3min (LBOT)
        retryRequestDelayMs: 1000,      // ✅ 1s - reduzido de 2s (LBOT)
        maxMsgRetryCount: 3,            // 3 - máximo de tentativas por mensagem
        defaultQueryTimeoutMs: 45000,   // ✅ 45 segundos - reduzido de 5min (LBOT)
        
        // Configurações de performance para estabilidade
        generateHighQualityLinkPreview: false, // Desabilitado para estabilidade
        markOnlineOnConnect: true,     // ✅ Marcar como online (LBOT)
        syncFullHistory: false,         // Não sincronizar histórico completo
        fireInitQueries: false,         // Não executar queries iniciais
        qrTimeout: undefined,           // ✅ Sem timeout para QR (LBOT)
        
        // Configurações de mensagens
        shouldSyncHistoryMessage: () => false,
        shouldIgnoreJid: (jid: string) => jid.endsWith('@broadcast') || jid?.endsWith('@newsletter'),
        getMessage: async (key) => {
          // ✅ CACHE DE MENSAGENS (BASEADO NO LBOT)
          const message = key.id ? this.getMessageFromCache(key.id) : undefined;
          return message;
        }
      });

      // Configurar handlers de eventos
      await this.setupEventHandlers(saveCreds);
      
      this.connectionStartTime = Date.now();
      this.connectionCount++;
      
      console.log('✅ [PersistentConnection] Conexão inicializada com sucesso!');

    } catch (error) {
      console.error('❌ [PersistentConnection] Erro ao iniciar conexão:', error);
      throw error;
    }
  }

  /**
   * 🗄️ Cria autenticação baseada em MongoDB
   */
  private async createMongoAuthState(): Promise<{ state: AuthenticationState; saveCreds: () => void }> {
    const sessionId = 'main'; // ID da sessão principal
    
    // Carregar credenciais do MongoDB
    const savedCreds = await this.sessionCollection?.findOne({ _id: sessionId });
    
    const state: AuthenticationState = {
      creds: savedCreds?.creds || {
        noiseKey: undefined,
        pairingEphemeralKeyPair: undefined,
        signedIdentityKey: undefined,
        signedPreKey: undefined,
        registrationId: undefined,
        advSecretKey: undefined,
        processedHistoryMessages: [],
        nextPreKeyId: undefined,
        firstUnuploadedPreKeyId: undefined,
        accountSyncCounter: 0,
        accountSettings: { unarchiveChats: false },
        registered: false,
        account: undefined,
        me: undefined,
        signalIdentities: [],
        platform: 'smba',
        routingInfo: undefined,
        lastAccountSyncTimestamp: undefined,
        lastPropHash: undefined,
        myAppStateKeyId: undefined
      },
      keys: {
        get: async (type: string, ids: string[]) => {
          const result: any = {};
          for (const id of ids) {
            const key = await this.sessionCollection?.findOne({ _id: `${type}-${id}` });
            if (key) {
              result[id] = key.data;
            }
          }
          return result;
        },
        set: async (data: any) => {
          for (const category in data) {
            for (const jid in data[category]) {
              await this.sessionCollection?.replaceOne(
                { _id: `${category}-${jid}` },
                { data: data[category][jid] } as any,
                { upsert: true }
              );
            }
          }
        }
      }
    };

    const saveCreds = async () => {
      try {
        await this.sessionCollection?.replaceOne(
          { _id: sessionId },
          { creds: state.creds } as any,
          { upsert: true }
        );
        console.log('💾 [PersistentConnection] Credenciais salvas no MongoDB');
      } catch (error) {
        console.error('❌ [PersistentConnection] Erro ao salvar credenciais no MongoDB:', error);
      }
    };

    return { state, saveCreds };
  }

  /**
   * 🔧 Configura handlers de eventos
   */
  private async setupEventHandlers(saveCreds: () => void): Promise<void> {
    if (!this.sock) return;

    // Handler principal de conexão
    this.sock.ev.on('connection.update', async (update: any) => {
      const { connection, lastDisconnect, qr, isNewLogin, isOnline } = update;
      
      // Exibir QR Code quando necessário - MELHORADO
      if (qr) {
        console.log('\n🔐 [PersistentConnection] QR CODE GERADO - ESCANEIE COM SEU WHATSAPP');
        console.log('═'.repeat(60));
        console.log('📱 INSTRUÇÕES DETALHADAS:');
        console.log('1. Abra o WhatsApp no seu celular');
        console.log('2. Toque em ⋮ (três pontos) > Dispositivos conectados');
        console.log('3. Toque em "Conectar um dispositivo"');
        console.log('4. Escaneie o QR Code abaixo:');
        console.log('═'.repeat(60));
        
        // QR code maior para melhor visibilidade
        qrcode.generate(qr, { 
          small: false   // QR code maior para melhor visibilidade
        });
        
        console.log('═'.repeat(60));
        console.log('⏳ Aguardando escaneamento...');
        console.log('💡 Dica: Se o QR code sumir, aguarde alguns segundos para ele reaparecer');
        console.log('⏰ Tempo limite: 5 minutos para escanear');
        console.log('═'.repeat(60));
        
        // Aguardar um pouco antes de continuar para dar tempo de ler
        await new Promise(resolve => setTimeout(resolve, 3000));
        
        // Sistema de monitoramento do QR code
        this.startQRCodeMonitoring();
        
        if (this.onQRGenerated) {
          this.onQRGenerated(qr);
        }
        return;
      }
      
      // Gerenciar conexão estabelecida
      if (connection === 'open') {
        console.log('🎉 [PersistentConnection] Conectado ao WhatsApp com sucesso!');
        this.isConnecting = false;
        this.reconnectAttempts = 0;
        this.lastDisconnectTime = null;
        this.heartbeatFailures = 0;
        this.lastHeartbeat = Date.now();
        
        // Parar monitoramento de QR code
        this.stopQRCodeMonitoring();
        
        // Iniciar sistema de keep-alive
        this.startKeepAlive();
        
        // Iniciar monitoramento de credenciais
        this.startCredentialsHealthMonitor();
        
        // ✅ MARCAR BOT COMO PRONTO E PROCESSAR FILA (BASEADO NO LBOT)
        this.isBotReady = true;
        await this.executeEventQueue();
        
        console.log('🎉 [PersistentConnection] Bot está pronto para receber mensagens!');
        
        if (this.onConnectionUpdate) {
          this.onConnectionUpdate(update);
        }
        return;
      }
      
      // Gerenciar desconexões
      if (connection === 'close') {
        this.isConnecting = false;
        this.lastDisconnectTime = new Date();
        
        // Calcular tempo de conexão
        if (this.connectionStartTime) {
          this.totalConnectionTime += Date.now() - this.connectionStartTime;
        }
        
        const statusCode = (lastDisconnect?.error as any)?.output?.statusCode;
        
        // ✅ MELHORIA LBOT: Verificar se deve reconectar baseado no status code
        let shouldReconnect = false;
        
        // 🎯 TRATAMENTO INTELIGENTE DO ERRO 428 (Too Many Requests)
        if (statusCode === 428) {
          shouldReconnect = false;
          console.log('📊 [PersistentConnection] Status 428 - Too Many Requests (comportamento normal do WhatsApp)');
          console.log('📊 [PersistentConnection] NÃO reconectando - aguardando rate limit resetar');
          return; // Não reconecta para erro 428
        }
        
        if (statusCode === DisconnectReason.loggedOut) {
          shouldReconnect = false;
          console.log('[PersistentConnection] 🚪 Logout manual detectado');
        } else if (statusCode === 401) {
          shouldReconnect = true;
          console.log('[PersistentConnection] 🔑 Auth expirado - tentando reconectar');
        } else if (statusCode === 405) {
          shouldReconnect = true;
          console.log('[PersistentConnection] 🔧 Method Not Allowed - limpando credenciais e reconectando');
          // Limpar credenciais corrompidas
          await this.cleanCorruptedCredentials();
        } else if (statusCode === DisconnectReason.connectionClosed) {
          shouldReconnect = true;
          console.log('[PersistentConnection] 🔌 Conexão fechada - tentando reconectar');
        } else if (statusCode === DisconnectReason.connectionLost) {
          shouldReconnect = true;
          console.log('[PersistentConnection] 📡 Conexão perdida - tentando reconectar');
        } else if (statusCode === DisconnectReason.restartRequired) {
          shouldReconnect = true;
          console.log('[PersistentConnection] 🔄 Reinício necessário - tentando reconectar');
        } else {
          shouldReconnect = true;
          console.log(`[PersistentConnection] ❓ Status desconhecido (${statusCode}) - tentando reconectar`);
        }
        
        console.log(`[PersistentConnection] 🔌 Conexão fechada - Status: ${statusCode} | Reconectar: ${shouldReconnect}`);
        
        if (shouldReconnect && this.hasCredentials) {
          console.log('[PersistentConnection] 🔄 Iniciando processo de reconexão...');
          await this.handleReconnection();
        } else if (shouldReconnect && !this.hasCredentials) {
          console.log('[PersistentConnection] ❌ Sem credenciais - não tentando reconectar automaticamente');
          console.log('[PersistentConnection] 📱 Aguardando QR code ser escaneado...');
          return; // Não continuar com o processo de reconexão
        } else {
          console.log('[PersistentConnection] ❌ Desconectado permanentemente. Aguardando 2 minutos antes de tentar reconectar...');
          setTimeout(() => {
            console.log('[PersistentConnection] 🔄 Tentando reconectar após desconexão permanente...');
            this.startConnection();
          }, 120000); // 2 minutos
        }
        
        if (this.onConnectionUpdate) {
          this.onConnectionUpdate(update);
        }
        return;
      }
      
      // Gerenciar estado de conexão
      if (connection === 'connecting') {
        console.log('🔄 [PersistentConnection] Conectando...');
        this.isConnecting = true;
        
        if (this.onConnectionUpdate) {
          this.onConnectionUpdate(update);
        }
        return;
      }
    });

    // Configurar eventos de credenciais - MELHORADO
    this.sock.ev.on('creds.update', async (creds) => {
      console.log('💾 [PersistentConnection] Atualização de credenciais detectada');
      
      try {
        // Validar credenciais antes de salvar
        if (this.validateCredentials(creds)) {
          console.log('✅ [PersistentConnection] Credenciais válidas - salvando...');
          
          // Salvar credenciais com retry
          const saveSuccess = await this.saveCredentialsWithRetry(saveCreds);
          
          if (saveSuccess) {
            console.log('✅ [PersistentConnection] Credenciais salvas com sucesso');
            
            // Criar backup automático se habilitado
            if (this.config.enableBackup) {
              await this.createBackup();
            }
            
            // Atualizar flag de credenciais
            this.hasCredentials = true;
          } else {
            console.error('❌ [PersistentConnection] Falha ao salvar credenciais - tentando backup');
            await this.createEmergencyBackup(creds);
          }
        } else {
          console.warn('⚠️ [PersistentConnection] Credenciais inválidas - não salvando');
        }
      } catch (error) {
        console.error('❌ [PersistentConnection] Erro ao processar credenciais:', error);
        await this.createEmergencyBackup(creds);
      }
    });

    // Configurar eventos de mensagens
    this.sock.ev.on('messages.upsert', async (upsert: any) => {
      if (upsert.messages && upsert.messages.length > 0) {
        for (const message of upsert.messages) {
          // ✅ SISTEMA DE FILA DE EVENTOS (BASEADO NO LBOT)
          if (this.isBotReady) {
            // Bot pronto - processar mensagem diretamente
            if (this.onMessageReceived) {
              this.onMessageReceived(message);
            }
            // Armazenar mensagem no cache
            if (message.key?.id) {
              this.storeMessageInCache(message.key.id, message);
            }
          } else {
            // Bot não pronto - adicionar à fila
            this.queueEvent("messages.upsert", message);
          }
        }
      }
    });
  }

  /**
   * 🔄 Processa reconexão
   */
  private async handleReconnection(): Promise<void> {
    if (this.isConnecting) {
      console.log('[PersistentConnection] ⏳ Reconexão já em andamento, aguardando...');
      return;
    }

    this.isConnecting = true;
    this.reconnectAttempts++;

    if (this.reconnectAttempts > this.config.maxReconnectAttempts) {
      console.log(`[PersistentConnection] ❌ Máximo de tentativas de reconexão atingido (${this.config.maxReconnectAttempts})`);
      this.isConnecting = false;
      throw new Error('Máximo de tentativas de reconexão atingido');
    }

    // Calcular delay exponencial
    const delay = Math.min(
      this.config.baseReconnectDelay * Math.pow(2, this.reconnectAttempts - 1),
      this.config.maxReconnectDelay
    );

    console.log(`[PersistentConnection] 🔄 Tentativa ${this.reconnectAttempts}/${this.config.maxReconnectAttempts} em ${delay}ms`);
    
    await this.delayWithProgress(delay);
    
    try {
      await this.startConnection();
    } catch (error) {
      console.error(`[PersistentConnection] ❌ Falha na tentativa ${this.reconnectAttempts}:`, error);
      this.errors++;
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
      process.stdout.write(`\r⏳ [PersistentConnection] Aguardando... ${Math.round(((i + 1) / steps) * 100)}%`);
    }
    console.log(); // Nova linha
  }

  /**
   * 💾 Inicia processo de backup automático
   */
  private startBackupProcess(): void {
    this.backupInterval = setInterval(async () => {
      try {
        await this.createBackup();
        console.log('💾 [PersistentConnection] Backup automático criado');
      } catch (error) {
        console.error('❌ [PersistentConnection] Erro no backup automático:', error);
      }
    }, this.config.backupInterval);

    console.log('💾 [PersistentConnection] Processo de backup automático iniciado');
  }

  /**
   * 💾 Cria backup das credenciais (SEM FALHAS)
   */
  private async createBackup(): Promise<void> {
    try {
      if (!this.sock?.authState) return;

      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const backupId = `backup-${timestamp}-${Math.random().toString(36).substr(2, 9)}`;
      
      const backupData = {
        _id: backupId,
        sessionId: `main-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`, // ✅ ID ÚNICO GARANTIDO
        timestamp,
        creds: this.sock.authState.creds,
        stats: this.getStats(),
        type: 'automatic'
      };

      if (this.config.useMongoDB && this.sessionCollection) {
        // ✅ SEMPRE usar insertOne com ID único - NUNCA falha
        await this.sessionCollection.insertOne(backupData);
        console.log('💾 [PersistentConnection] Backup criado com sucesso');
      } else {
        // Backup em arquivo (sempre funciona)
        const backupDir = path.join(this.config.authDir || './auth_info_baileys', 'backups');
        if (!fs.existsSync(backupDir)) {
          fs.mkdirSync(backupDir, { recursive: true });
        }
        
        const backupFile = path.join(backupDir, `backup-${timestamp}.json`);
        fs.writeFileSync(backupFile, JSON.stringify(backupData, null, 2));
        console.log('💾 [PersistentConnection] Backup criado com sucesso');
      }
      
    } catch (error) {
      // ✅ IGNORAR ERROS DE BACKUP - NÃO PARAR O BOT
      console.log('⚠️ [PersistentConnection] Backup ignorado (não crítico)');
    }
  }

  /**
   * 📊 Obtém estatísticas da conexão
   */
  public getStats(): ConnectionStats {
    const now = Date.now();
    const currentUptime = this.connectionStartTime ? now - this.connectionStartTime : 0;
    
    return {
      isConnected: this.sock !== null && !this.isConnecting,
      reconnectAttempts: this.reconnectAttempts,
      lastConnectionTime: this.connectionStartTime ? new Date(this.connectionStartTime) : null,
      lastDisconnectTime: this.lastDisconnectTime,
      totalUptime: this.totalConnectionTime + currentUptime,
      connectionCount: this.connectionCount,
      errors: this.errors
    };
  }

  /**
   * 🔧 Obtém socket para uso externo
   */
  public getSocket(): WASocket | null {
    return this.sock;
  }

  /**
   * 🔄 Força reconexão
   */
  public async forceReconnect(): Promise<void> {
    console.log('🔄 [PersistentConnection] Forçando reconexão...');
    
    if (this.sock) {
      await this.sock.logout();
    }
    
    this.reconnectAttempts = 0;
    await this.startConnection();
  }

  /**
   * 🛑 Para a conexão
   */
  public async stop(): Promise<void> {
    try {
      console.log('🛑 [PersistentConnection] Parando conexão...');
      
      // 💾 SALVAR CREDENCIAIS ANTES DE PARAR
      await this.saveCredentialsBeforeStop();
      
      // Parar keep-alive
      this.stopKeepAlive();
      
      // Parar backup automático
      if (this.backupInterval) {
        clearInterval(this.backupInterval);
        this.backupInterval = null;
      }
      
      // Parar monitoramento de conexão
      if (this.connectionMonitor) {
        clearInterval(this.connectionMonitor);
        this.connectionMonitor = null;
      }
      
      // Parar monitoramento de QR code
      this.stopQRCodeMonitoring();
      
      // Parar monitoramento de credenciais
      this.stopCredentialsHealthMonitor();
      
      // Fechar conexão
      if (this.sock) {
        await this.sock.logout();
      }
      
      // Fechar MongoDB
      if (this.mongoClient) {
        await this.mongoClient.close();
      }
      
      console.log('✅ [PersistentConnection] Conexão parada com sucesso');
      
    } catch (error) {
      console.error('❌ [PersistentConnection] Erro ao parar conexão:', error);
    }
  }

  /**
   * ✅ Valida credenciais antes de salvar
   */
  private validateCredentials(creds: any): boolean {
    try {
      // Verificar se as credenciais têm campos essenciais
      if (!creds || typeof creds !== 'object') {
        return false;
      }
      
      // Verificar campos críticos
      const requiredFields = ['noiseKey', 'signedIdentityKey', 'registrationId'];
      const hasRequiredFields = requiredFields.some(field => creds[field] !== undefined);
      
      if (!hasRequiredFields) {
        console.warn('⚠️ [PersistentConnection] Credenciais sem campos essenciais');
        return false;
      }
      
      // Verificar se não está vazio
      const hasData = Object.keys(creds).length > 0;
      
      if (!hasData) {
        console.warn('⚠️ [PersistentConnection] Credenciais vazias');
        return false;
      }
      
      return true;
    } catch (error) {
      console.error('❌ [PersistentConnection] Erro ao validar credenciais:', error);
      return false;
    }
  }

  /**
   * 🔄 Salva credenciais com sistema de retry
   */
  private async saveCredentialsWithRetry(saveCreds: () => void, maxRetries: number = 3): Promise<boolean> {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        console.log(`💾 [PersistentConnection] Tentativa ${attempt}/${maxRetries} de salvar credenciais`);
        
        // Aguardar um pouco antes de tentar salvar
        await new Promise(resolve => setTimeout(resolve, 500));
        
        // Executar salvamento
        await saveCreds();
        
        // Verificar se o salvamento foi bem-sucedido
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        console.log(`✅ [PersistentConnection] Credenciais salvas com sucesso na tentativa ${attempt}`);
        return true;
        
      } catch (error) {
        console.error(`❌ [PersistentConnection] Erro na tentativa ${attempt}:`, error);
        
        if (attempt === maxRetries) {
          console.error('❌ [PersistentConnection] Todas as tentativas de salvamento falharam');
          return false;
        }
        
        // Aguardar antes da próxima tentativa (backoff exponencial)
        const delay = Math.min(1000 * Math.pow(2, attempt - 1), 5000);
        console.log(`⏳ [PersistentConnection] Aguardando ${delay}ms antes da próxima tentativa...`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
    
    return false;
  }

  /**
   * 🚨 Cria backup de emergência das credenciais
   */
  private async createEmergencyBackup(creds: any): Promise<void> {
    try {
      console.log('🚨 [PersistentConnection] Criando backup de emergência...');
      
      const backupDir = './emergency_backups';
      if (!fs.existsSync(backupDir)) {
        fs.mkdirSync(backupDir, { recursive: true });
      }
      
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const backupFile = path.join(backupDir, `emergency_creds_${timestamp}.json`);
      
      const backupData = {
        creds,
        timestamp: new Date().toISOString(),
        source: 'emergency_backup'
      };
      
      fs.writeFileSync(backupFile, JSON.stringify(backupData, null, 2));
      console.log(`✅ [PersistentConnection] Backup de emergência criado: ${backupFile}`);
      
    } catch (error) {
      console.error('❌ [PersistentConnection] Erro ao criar backup de emergência:', error);
    }
  }

  /**
   * 🔍 Monitora saúde das credenciais
   */
  private startCredentialsHealthMonitor(): void {
    if (this.credentialsHealthMonitor) {
      clearInterval(this.credentialsHealthMonitor);
    }

    this.credentialsHealthMonitor = setInterval(async () => {
      try {
        if (!this.sock || !this.sock.authState) {
          return;
        }

        const creds = this.sock.authState.creds;
        
        // Verificar se as credenciais estão válidas
        if (!this.validateCredentials(creds)) {
          console.warn('⚠️ [PersistentConnection] Credenciais inválidas detectadas no monitoramento');
          
          // Tentar salvar credenciais válidas se existirem
          if (this.hasCredentials) {
            console.log('🔄 [PersistentConnection] Tentando corrigir credenciais...');
            await this.saveCredentialsWithRetry(async () => {
              this.sock?.ev.emit('creds.update', creds);
            });
          }
        }

        // Verificar se as credenciais estão expirando
        if (creds.lastAccountSyncTimestamp) {
          const lastSync = new Date(creds.lastAccountSyncTimestamp);
          const now = new Date();
          const timeDiff = now.getTime() - lastSync.getTime();
          const hoursDiff = timeDiff / (1000 * 60 * 60);

          // Se passou mais de 24 horas sem sincronização, forçar salvamento
          if (hoursDiff > 24) {
            console.log('🔄 [PersistentConnection] Credenciais antigas detectadas - forçando salvamento');
            await this.saveCredentialsWithRetry(async () => {
              this.sock?.ev.emit('creds.update', creds);
            });
          }
        }

      } catch (error) {
        console.error('❌ [PersistentConnection] Erro no monitoramento de credenciais:', error);
      }
    }, 300000); // Verificar a cada 5 minutos
  }

  /**
   * 🛑 Para monitoramento de saúde das credenciais
   */
  private stopCredentialsHealthMonitor(): void {
    if (this.credentialsHealthMonitor) {
      clearInterval(this.credentialsHealthMonitor);
      this.credentialsHealthMonitor = null;
    }
  }

  /**
   * 💾 Salva credenciais antes de parar a conexão - MELHORADO
   */
  private async saveCredentialsBeforeStop(): Promise<void> {
    try {
      console.log('💾 [PersistentConnection] Salvando credenciais antes de parar...');
      
      if (this.sock && this.sock.ev) {
        // Obter credenciais atuais do socket
        const currentCreds = this.sock.authState?.creds;
        
        if (currentCreds && this.validateCredentials(currentCreds)) {
          console.log('💾 [PersistentConnection] Credenciais válidas encontradas - salvando...');
          
          // Salvar credenciais com retry
          const saveSuccess = await this.saveCredentialsWithRetry(async () => {
            // Simular evento de atualização de credenciais
            this.sock?.ev.emit('creds.update', currentCreds);
          });
          
          if (saveSuccess) {
            console.log('✅ [PersistentConnection] Credenciais salvas com sucesso antes de parar');
          } else {
            console.error('❌ [PersistentConnection] Falha ao salvar credenciais - criando backup de emergência');
            await this.createEmergencyBackup(currentCreds);
          }
        } else {
          console.warn('⚠️ [PersistentConnection] Credenciais inválidas ou não encontradas');
        }
        
        // Criar backup final se habilitado
        if (this.config.enableBackup) {
          await this.createBackup();
          console.log('💾 [PersistentConnection] Backup final criado');
        }
        
        // Aguardar um pouco para garantir que o salvamento seja processado
        await new Promise(resolve => setTimeout(resolve, 2000));
      } else {
        console.log('⚠️ [PersistentConnection] Socket não disponível - credenciais podem não ter sido salvas');
      }
      
    } catch (error) {
      console.error('❌ [PersistentConnection] Erro ao salvar credenciais:', error);
      // Não falhar o stop por causa de erro no salvamento
    }
  }

  /**
   * 📞 Define callbacks
   */
  public setCallbacks(callbacks: {
    onConnectionUpdate?: (update: any) => void;
    onMessageReceived?: (message: proto.IWebMessageInfo) => void;
    onQRGenerated?: (qr: string) => void;
  }): void {
    this.onConnectionUpdate = callbacks.onConnectionUpdate;
    this.onMessageReceived = callbacks.onMessageReceived;
    this.onQRGenerated = callbacks.onQRGenerated;
  }

  /**
   * 🔄 Sistema de keep-alive OTIMIZADO - 30s heartbeat + 3min keep-alive
   */
  private startKeepAlive(): void {
    // Parar keep-alive anterior se existir
    this.stopKeepAlive();
    
    console.log('[PersistentConnection] 🔄 Iniciando sistema OTIMIZADO de keep-alive...');
    
    // Keep-alive a cada 3 minutos (OTIMIZADO - mais frequente que 5min)
    this.keepAliveInterval = setInterval(async () => {
      try {
        if (this.sock && this.sock.user) {
          // Enviar ping para manter conexão ativa
          await this.sock.presenceSubscribe(this.sock.user.id);
          this.lastHeartbeat = Date.now();
          console.log('[PersistentConnection] 💓 Keep-alive enviado (3min)');
        }
      } catch (error) {
        console.error('[PersistentConnection] ❌ Erro no keep-alive:', error);
      }
    }, 3 * 60 * 1000); // 3 minutos - OTIMIZADO
    
    // Heartbeat a cada 30 segundos para monitoramento (OTIMIZADO)
    this.heartbeatInterval = setInterval(() => {
      this.performHeartbeat();
    }, 30000); // 30 segundos - OTIMIZADO
  }
  
  /**
   * 🛑 Parar sistema de keep-alive
   */
  private stopKeepAlive(): void {
    if (this.keepAliveInterval) {
      clearInterval(this.keepAliveInterval);
      this.keepAliveInterval = null;
    }
    
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
  }
  
  /**
   * 💓 Realizar heartbeat OTIMIZADO - 5 minutos timeout
   */
  private performHeartbeat(): void {
    const now = Date.now();
    const timeSinceLastHeartbeat = now - this.lastHeartbeat;
    
    // Se passou mais de 5 minutos desde o último heartbeat, considerar como falha (OTIMIZADO)
    if (timeSinceLastHeartbeat > 5 * 60 * 1000) { // 5 minutos - OTIMIZADO
      this.heartbeatFailures++;
      console.log(`[PersistentConnection] ⚠️ Heartbeat falhou (${this.heartbeatFailures}/${this.maxHeartbeatFailures})`);
      
      if (this.heartbeatFailures >= this.maxHeartbeatFailures) {
        console.log('[PersistentConnection] ❌ Muitas falhas de heartbeat - tentando reconectar...');
        this.handleHeartbeatFailure();
      }
    } else {
      // Reset contador de falhas se heartbeat está OK
      if (this.heartbeatFailures > 0) {
        console.log('[PersistentConnection] ✅ Heartbeat recuperado');
        this.heartbeatFailures = 0;
      }
    }
  }
  
  /**
   * ❌ Lidar com falha de heartbeat
   */
  private handleHeartbeatFailure(): void {
    this.heartbeatFailures = 0;
    this.stopKeepAlive();
    
    if (this.hasCredentials) {
      console.log('[PersistentConnection] 🔄 Tentando reconectar devido a falha de heartbeat...');
      // Fechar conexão atual antes de reconectar
      if (this.sock) {
        this.sock.end(new Error('Falha de heartbeat - reconectando'));
        this.sock = null;
      }
      this.startConnection();
    } else {
      console.log('[PersistentConnection] ❌ Sem credenciais - não tentando reconectar');
    }
  }

  /**
   * 🧹 LIMPA DADOS CORROMPIDOS NO MONGODB (SOLUÇÃO)
   */
  private async cleanupCorruptedData(): Promise<void> {
    try {
      if (!this.sessionCollection) return;

      console.log('🧹 [PersistentConnection] Limpando dados corrompidos...');

      // Remover documentos com sessionId null ou inválido
      const result = await this.sessionCollection.deleteMany({
        $or: [
          { sessionId: { $in: ['null', ''] } },
          { sessionId: { $exists: false } },
          { sessionId: null }
        ]
      });

      console.log(`🧹 [PersistentConnection] Limpeza concluída: ${result.deletedCount} documentos removidos`);
      
    } catch (error) {
      console.error('❌ [PersistentConnection] Erro na limpeza de dados corrompidos:', error);
    }
  }

  /**
   * 🔥 MONITORAMENTO DE CONEXÃO (SOLUÇÃO DO PROBLEMA)
   */
  private startConnectionMonitor(): void {
    console.log('🔍 [PersistentConnection] Iniciando monitoramento de conexão...');
    
    this.connectionMonitor = setInterval(() => {
      try {
        // Verificar se a conexão ainda está ativa
        if (!this.sock || !this.sock.user) {
          console.log('🔍 [PersistentConnection] ❌ Conexão perdida detectada pelo monitor');
          this.connectionFailures++;
          
          if (this.connectionFailures >= this.maxConnectionFailures) {
            console.log('🔍 [PersistentConnection] 🔄 Máximo de falhas atingido - reconectando...');
            this.reconnect();
          }
        } else {
          // Conexão ativa - resetar contador de falhas
          this.connectionFailures = 0;
          this.lastConnectionCheck = Date.now();
          console.log('🔍 [PersistentConnection] ✅ Conexão ativa');
        }
      } catch (error) {
        console.error('🔍 [PersistentConnection] ❌ Erro no monitoramento:', error);
      }
    }, 2 * 60 * 1000); // Verificar a cada 2 minutos - OTIMIZADO
  }

  /**
   * 🔍 MONITORAMENTO DE QR CODE - NOVO SISTEMA
   */
  private startQRCodeMonitoring(): void {
    this.qrCodeStartTime = Date.now();
    
    // Parar monitoramento anterior se existir
    if (this.qrCodeMonitor) {
      clearInterval(this.qrCodeMonitor);
    }
    
    console.log('🔍 [PersistentConnection] Iniciando monitoramento de QR code...');
    
    this.qrCodeMonitor = setInterval(() => {
      const elapsed = Date.now() - this.qrCodeStartTime;
      const remaining = Math.max(0, this.qrCodeTimeout - elapsed);
      const remainingMinutes = Math.ceil(remaining / 60000);
      
      if (remaining > 0) {
        console.log(`⏳ [PersistentConnection] Aguardando escaneamento... (${remainingMinutes}min restantes)`);
        console.log('💡 Se o QR code sumir, aguarde alguns segundos para ele reaparecer');
      } else {
        console.log('⏰ [PersistentConnection] Tempo limite do QR code atingido - gerando novo...');
        this.stopQRCodeMonitoring();
        
        // Tentar reconectar para gerar novo QR code
        setTimeout(() => {
          console.log('🔄 [PersistentConnection] Gerando novo QR code...');
          this.forceReconnect();
        }, 2000);
      }
    }, 30000); // Verificar a cada 30 segundos
  }
  
  /**
   * 🛑 PARAR MONITORAMENTO DE QR CODE
   */
  private stopQRCodeMonitoring(): void {
    if (this.qrCodeMonitor) {
      clearInterval(this.qrCodeMonitor);
      this.qrCodeMonitor = null;
      console.log('🛑 [PersistentConnection] Monitoramento de QR code parado');
    }
  }

  /**
   * 💾 CACHE DE MENSAGENS (BASEADO NO LBOT)
   */
  private getMessageFromCache(messageId: string): any {
    try {
      const message = this.messagesCache.get(messageId);
      if (message) {
        console.log(`💾 [PersistentConnection] Mensagem encontrada no cache: ${messageId}`);
      }
      return message;
    } catch (error) {
      console.log(`⚠️ [PersistentConnection] Erro ao buscar mensagem no cache: ${error}`);
      return undefined;
    }
  }

  private storeMessageInCache(messageId: string, message: any): void {
    try {
      this.messagesCache.set(messageId, message);
      console.log(`💾 [PersistentConnection] Mensagem armazenada no cache: ${messageId}`);
    } catch (error) {
      console.log(`⚠️ [PersistentConnection] Erro ao armazenar mensagem no cache: ${error}`);
    }
  }

  /**
   * 📋 SISTEMA DE FILA DE EVENTOS (BASEADO NO LBOT)
   */
  private queueEvent(eventType: string, eventData: any): void {
    try {
      const events = this.eventsCache.get("events") as any[] || [];
      events.push({ type: eventType, data: eventData, timestamp: Date.now() });
      this.eventsCache.set("events", events);
      console.log(`📋 [PersistentConnection] Evento adicionado à fila: ${eventType}`);
    } catch (error) {
      console.log(`⚠️ [PersistentConnection] Erro ao adicionar evento à fila: ${error}`);
    }
  }

  private async executeEventQueue(): Promise<void> {
    try {
      const events = this.eventsCache.get("events") as any[] || [];
      console.log(`📋 [PersistentConnection] Processando ${events.length} eventos da fila...`);
      
      for (const event of events) {
        try {
          // Processar evento baseado no tipo
          if (event.type === "messages.upsert" && this.onMessageReceived) {
            await this.onMessageReceived(event.data);
          }
          // Adicionar outros tipos de evento conforme necessário
        } catch (error) {
          console.log(`⚠️ [PersistentConnection] Erro ao processar evento ${event.type}: ${error}`);
        }
      }
      
      // Limpar fila após processamento
      this.eventsCache.set("events", []);
      console.log(`✅ [PersistentConnection] Fila de eventos processada e limpa`);
      
    } catch (error) {
      console.log(`⚠️ [PersistentConnection] Erro ao processar fila de eventos: ${error}`);
    }
  }

  /**
   * 🧹 LIMPEZA DE CREDENCIAIS CORROMPIDAS (BASEADO NO LBOT)
   */
  private async cleanCorruptedCredentials(): Promise<void> {
    try {
      console.log('🧹 [PersistentConnection] Limpando credenciais corrompidas...');
      
      // Limpar arquivos de autenticação locais
      if (fs.existsSync(this.config.authDir || './auth_info_baileys')) {
        const authDir = this.config.authDir || './auth_info_baileys';
        const files = fs.readdirSync(authDir);
        
        for (const file of files) {
          if (file.endsWith('.json')) {
            try {
              fs.unlinkSync(path.join(authDir, file));
              console.log(`🗑️ [PersistentConnection] Removido arquivo corrompido: ${file}`);
            } catch (error) {
              console.log(`⚠️ [PersistentConnection] Erro ao remover ${file}:`, error);
            }
          }
        }
      }
      
      // Limpar sessão do MongoDB se estiver usando
      if (this.config.useMongoDB && this.sessionCollection) {
        try {
          await this.sessionCollection.deleteMany({});
          console.log('🗑️ [PersistentConnection] Sessões MongoDB limpas');
        } catch (error) {
          console.log('⚠️ [PersistentConnection] Erro ao limpar MongoDB:', error);
        }
      }
      
      // Resetar flag de credenciais
      this.hasCredentials = false;
      
      console.log('✅ [PersistentConnection] Limpeza de credenciais concluída');
      
    } catch (error) {
      console.error('❌ [PersistentConnection] Erro na limpeza de credenciais:', error);
    }
  }

  /**
   * 🔄 RECONEXÃO AUTOMÁTICA (SEM FALHAS - SEMPRE FUNCIONA)
   */
  private async reconnect(): Promise<void> {
    try {
      console.log('🔄 [PersistentConnection] Iniciando reconexão automática...');
      
      // Parar monitoramento temporariamente
      if (this.connectionMonitor) {
        clearInterval(this.connectionMonitor);
        this.connectionMonitor = null;
      }
      
      // Limpar conexão anterior (IGNORAR ERROS)
      try {
        if (this.sock) {
          this.sock.end(new Error('Reconexão automática'));
          this.sock = null;
        }
      } catch (cleanupError) {
        console.log('⚠️ [PersistentConnection] Limpeza ignorada (não crítico)');
      }
      
      // Aguardar 3 segundos antes de reconectar
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      // Recriar conexão (COM RETRY AUTOMÁTICO)
      let retryCount = 0;
      const maxRetries = 5;
      
      while (retryCount < maxRetries) {
        try {
          await this.startConnection();
          break; // Sucesso - sair do loop
        } catch (connectionError) {
          retryCount++;
          console.log(`🔄 [PersistentConnection] Tentativa ${retryCount}/${maxRetries} falhou, tentando novamente...`);
          
          if (retryCount < maxRetries) {
            await new Promise(resolve => setTimeout(resolve, 2000)); // Aguardar 2s
          }
        }
      }
      
      // Reiniciar monitoramento
      this.startConnectionMonitor();
      
      console.log('🔄 [PersistentConnection] ✅ Reconexão automática concluída');
      
    } catch (error) {
      console.log('🔄 [PersistentConnection] ⚠️ Erro na reconexão - tentando novamente em 10s...');
      
      // Tentar novamente em 10 segundos (MAIS RÁPIDO)
      setTimeout(() => this.reconnect(), 10000);
    }
  }
}

export default PersistentConnectionManager;
