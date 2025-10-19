/**
 * 🔗 MULTI CONNECTION MANAGER
 * 
 * Sistema para gerenciar múltiplas conexões WhatsApp
 * buscando credenciais automaticamente da pasta chaves
 */

import { 
  makeWASocket, 
  useMultiFileAuthState, 
  DisconnectReason, 
  WASocket,
  fetchLatestBaileysVersion,
  makeCacheableSignalKeyStore
} from '@whiskeysockets/baileys';
import { Boom } from '@hapi/boom';
import { injectable } from 'inversify';
import * as fs from 'fs';
import * as path from 'path';
import NodeCache from 'node-cache';
import qrcode from 'qrcode-terminal';

export interface ConnectionConfig {
  id: string;
  name: string;
  authPath: string;
  isActive: boolean;
  socket?: WASocket;
  isConnected: boolean;
  lastConnected?: Date;
  reconnectAttempts: number;
}

@injectable()
export class MultiConnectionManager {
  private connections: Map<string, ConnectionConfig> = new Map();
  private activeConnections: Set<string> = new Set();
  private maxReconnectAttempts = 10;
  private baseReconnectDelay = 5000;
  private maxReconnectDelay = 30000;
  
  // Cache para retry de mensagens
  private msgRetryCounterCache = new NodeCache();

  constructor() {
    this.initializeConnections();
  }

  /**
   * 🔍 Inicializa conexões buscando credenciais na pasta chaves
   */
  private initializeConnections(): void {
    try {
      console.log('🔍 [MultiConnectionManager] Buscando credenciais na pasta chaves...');
      
      // Caminho para a pasta chaves (ajuste conforme necessário)
      const chavesPath = path.join(process.cwd(), '..', 'chaves');
      
      if (!fs.existsSync(chavesPath)) {
        console.log('⚠️ [MultiConnectionManager] Pasta chaves não encontrada, usando auth_info_baileys padrão');
        this.addDefaultConnection();
        return;
      }

      // Buscar todas as pastas auth_bot*
      const authFolders = fs.readdirSync(chavesPath)
        .filter(folder => folder.startsWith('auth_bot'))
        .sort((a, b) => {
          const numA = parseInt(a.replace('auth_bot', ''));
          const numB = parseInt(b.replace('auth_bot', ''));
          return numA - numB;
        });

      console.log(`📁 [MultiConnectionManager] Encontradas ${authFolders.length} pastas de credenciais:`);
      authFolders.forEach(folder => console.log(`   - ${folder}`));

      if (authFolders.length === 0) {
        console.log('⚠️ [MultiConnectionManager] Nenhuma pasta auth_bot encontrada, usando auth_info_baileys padrão');
        this.addDefaultConnection();
        return;
      }

      // Criar configurações para cada pasta encontrada
      authFolders.forEach(folder => {
        const authPath = path.join(chavesPath, folder);
        const connectionId = folder.replace('auth_bot', '');
        
        this.connections.set(connectionId, {
          id: connectionId,
          name: `Bot ${connectionId}`,
          authPath: authPath,
          isActive: false,
          isConnected: false,
          reconnectAttempts: 0
        });
      });

      console.log(`✅ [MultiConnectionManager] ${this.connections.size} conexões configuradas`);

    } catch (error) {
      console.error('❌ [MultiConnectionManager] Erro ao inicializar conexões:', error);
      this.addDefaultConnection();
    }
  }

  /**
   * 🔧 Adiciona conexão padrão usando auth_info_baileys
   */
  private addDefaultConnection(): void {
    const defaultAuthPath = path.join(process.cwd(), 'auth_info_baileys');
    
    this.connections.set('default', {
      id: 'default',
      name: 'Bot Padrão',
      authPath: defaultAuthPath,
      isActive: false,
      isConnected: false,
      reconnectAttempts: 0
    });

    console.log('✅ [MultiConnectionManager] Conexão padrão adicionada');
  }

  /**
   * 🚀 Inicia todas as conexões disponíveis
   */
  public async startAllConnections(): Promise<void> {
    console.log('🚀 [MultiConnectionManager] Iniciando todas as conexões...');
    
    const connectionPromises = Array.from(this.connections.values()).map(connection => 
      this.startConnection(connection.id)
    );

    await Promise.allSettled(connectionPromises);
    
    console.log(`✅ [MultiConnectionManager] ${this.activeConnections.size} conexões ativas`);
  }

  /**
   * 🔌 Inicia uma conexão específica
   */
  public async startConnection(connectionId: string): Promise<boolean> {
    try {
      const connection = this.connections.get(connectionId);
      if (!connection) {
        console.error(`❌ [MultiConnectionManager] Conexão ${connectionId} não encontrada`);
        return false;
      }

      console.log(`🔌 [MultiConnectionManager] Iniciando conexão ${connection.name}...`);

      // Verificar se a pasta de credenciais existe
      if (!fs.existsSync(connection.authPath)) {
        console.log(`⚠️ [MultiConnectionManager] Pasta de credenciais não encontrada: ${connection.authPath}`);
        console.log(`📁 [MultiConnectionManager] Criando pasta de credenciais...`);
        fs.mkdirSync(connection.authPath, { recursive: true });
      }

      // Configurar autenticação
      const { state, saveCreds } = await useMultiFileAuthState(connection.authPath);
      
      // Buscar versão mais recente
      const { version, isLatest } = await fetchLatestBaileysVersion();
      console.log(`📱 [MultiConnectionManager] ${connection.name} - WA v${version.join('.')}, isLatest: ${isLatest}`);
      
      // Criar socket
      const socket = makeWASocket({
        version,
        auth: {
          creds: state.creds,
          keys: makeCacheableSignalKeyStore(state.keys, console as any),
        },
        msgRetryCounterCache: this.msgRetryCounterCache,
        printQRInTerminal: false,
        browser: [`${connection.name}`, 'Chrome', '110.0.5563.64'],
        generateHighQualityLinkPreview: true,
        connectTimeoutMs: 60000,
        keepAliveIntervalMs: 30000,
        retryRequestDelayMs: 2000,
        defaultQueryTimeoutMs: 30000,
        shouldIgnoreJid: (jid: string) => jid ? jid.endsWith('@broadcast') : false,
        getMessage: async () => undefined
      });

      // Atualizar configuração da conexão
      connection.socket = socket;
      connection.isActive = true;

      // Configurar handlers de eventos
      this.setupEventHandlers(connection, saveCreds);
      
      console.log(`✅ [MultiConnectionManager] ${connection.name} inicializado!`);
      return true;

    } catch (error) {
      console.error(`❌ [MultiConnectionManager] Erro ao iniciar conexão ${connectionId}:`, error);
      return false;
    }
  }

  /**
   * 🔧 Configura handlers de eventos para uma conexão
   */
  private setupEventHandlers(connection: ConnectionConfig, saveCreds: () => void): void {
    if (!connection.socket) return;

    // Handler de conexão
    connection.socket.ev.on('connection.update', async (update: any) => {
      const { connection: connStatus, lastDisconnect, qr } = update;
      
      // Exibir QR Code quando necessário
      if (qr) {
        console.log(`\n🔐 [${connection.name}] QR CODE GERADO - ESCANEIE COM SEU WHATSAPP`);
        console.log('═'.repeat(60));
        console.log(`📱 CONEXÃO: ${connection.name}`);
        console.log('1. Abra o WhatsApp no seu celular');
        console.log('2. Toque em ⋮ (três pontos) > Dispositivos conectados');
        console.log('3. Toque em "Conectar um dispositivo"');
        console.log('4. Escaneie o QR Code abaixo:');
        console.log('═'.repeat(60));
        
        qrcode.generate(qr, { small: true });
        
        console.log('═'.repeat(60));
        console.log(`⏳ Aguardando escaneamento para ${connection.name}...`);
        console.log('═'.repeat(60));
        
        return;
      }
      
      if (connStatus === 'close') {
        if ((lastDisconnect?.error as Boom)?.output?.statusCode !== DisconnectReason.loggedOut) {
          console.log(`🔄 [${connection.name}] Reconectando...`);
          connection.reconnectAttempts++;
          
          if (connection.reconnectAttempts <= this.maxReconnectAttempts) {
            const delay = Math.min(
              this.baseReconnectDelay * Math.pow(2, connection.reconnectAttempts),
              this.maxReconnectDelay
            );
            
            setTimeout(() => this.startConnection(connection.id), delay);
          } else {
            console.log(`❌ [${connection.name}] Máximo de tentativas de reconexão atingido`);
            connection.isActive = false;
          }
        } else {
          console.log(`🚪 [${connection.name}] Logout manual - não reconectando`);
          connection.isActive = false;
        }
      }
      
      if (connStatus === 'open') {
        console.log(`🎉 [${connection.name}] Conectado ao WhatsApp!`);
        connection.isConnected = true;
        connection.lastConnected = new Date();
        connection.reconnectAttempts = 0;
        this.activeConnections.add(connection.id);
      }
      
      if (connStatus === 'connecting') {
        console.log(`🔄 [${connection.name}] Conectando...`);
        connection.isConnected = false;
      }
    });

    // Handler de credenciais
    connection.socket.ev.on('creds.update', async () => {
      saveCreds();
      console.log(`💾 [${connection.name}] Credenciais salvas`);
    });

    // Handler de mensagens
    connection.socket.ev.on('messages.upsert', async (upsert: any) => {
      if (upsert.type === 'notify') {
        for (const msg of upsert.messages) {
          if (!msg.key.fromMe) {
            // Aqui você pode processar mensagens para cada conexão
            console.log(`📨 [${connection.name}] Mensagem recebida de ${msg.key.remoteJid}`);
            // TODO: Integrar com MessageHandlerV2 para cada conexão
          }
        }
      }
    });
  }

  /**
   * 📊 Obter estatísticas de todas as conexões
   */
  public getConnectionsStats(): any {
    const stats = {
      total: this.connections.size,
      active: this.activeConnections.size,
      connected: 0,
      connections: [] as any[]
    };

    this.connections.forEach(connection => {
      if (connection.isConnected) stats.connected++;
      
      stats.connections.push({
        id: connection.id,
        name: connection.name,
        isActive: connection.isActive,
        isConnected: connection.isConnected,
        lastConnected: connection.lastConnected,
        reconnectAttempts: connection.reconnectAttempts
      });
    });

    return stats;
  }

  /**
   * 🔌 Obter socket de uma conexão específica
   */
  public getSocket(connectionId: string): WASocket | null {
    const connection = this.connections.get(connectionId);
    return connection?.socket || null;
  }

  /**
   * 📤 Enviar mensagem através de uma conexão específica
   */
  public async sendMessage(connectionId: string, jid: string, message: any): Promise<boolean> {
    const socket = this.getSocket(connectionId);
    if (!socket) {
      console.error(`❌ [MultiConnectionManager] Socket não disponível para conexão ${connectionId}`);
      return false;
    }
    
    try {
      await socket.sendMessage(jid, message);
      return true;
    } catch (error) {
      console.error(`❌ [MultiConnectionManager] Erro ao enviar mensagem via ${connectionId}:`, error);
      return false;
    }
  }

  /**
   * 🛑 Parar todas as conexões
   */
  public async stopAllConnections(): Promise<void> {
    console.log('🛑 [MultiConnectionManager] Parando todas as conexões...');
    
    const stopPromises = Array.from(this.connections.values()).map(async (connection) => {
      if (connection.socket) {
        try {
          await connection.socket.logout();
          console.log(`✅ [MultiConnectionManager] ${connection.name} desconectado`);
        } catch (error) {
          console.error(`❌ [MultiConnectionManager] Erro ao desconectar ${connection.name}:`, error);
        }
      }
    });

    await Promise.allSettled(stopPromises);
    
    this.activeConnections.clear();
    console.log('✅ [MultiConnectionManager] Todas as conexões paradas');
  }

  /**
   * 🔄 Reiniciar uma conexão específica
   */
  public async restartConnection(connectionId: string): Promise<boolean> {
    console.log(`🔄 [MultiConnectionManager] Reiniciando conexão ${connectionId}...`);
    
    const connection = this.connections.get(connectionId);
    if (connection?.socket) {
      try {
        await connection.socket.logout();
      } catch (error) {
        console.error(`❌ [MultiConnectionManager] Erro ao desconectar ${connectionId}:`, error);
      }
    }
    
    return await this.startConnection(connectionId);
  }

  /**
   * 📋 Listar todas as conexões disponíveis
   */
  public listConnections(): ConnectionConfig[] {
    return Array.from(this.connections.values());
  }
}
