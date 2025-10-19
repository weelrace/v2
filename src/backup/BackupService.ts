/**
 * 💾 SERVIÇO DE BACKUP AUTOMÁTICO - VERSÃO REFATORADA
 * 
 * Sistema de backup automático para proteção de dados,
 * incluindo backup incremental, compressão e restauração.
 */

import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { MongoClient } from 'mongodb';
import * as fs from 'fs';
import * as path from 'path';
import * as zlib from 'zlib';
import { promisify } from 'util';

export interface BackupConfig {
  enabled: boolean;
  interval: number; // em milissegundos
  maxBackups: number;
  compressionLevel: number;
  backupPath: string;
  collections: string[];
}

export interface BackupInfo {
  id: string;
  timestamp: Date;
  size: number;
  collections: string[];
  status: 'success' | 'failed' | 'in_progress';
  duration: number;
  error?: string;
}

@injectable()
export class BackupService {
  private config: BackupConfig;
  private isRunning: boolean = false;
  private backupInterval: NodeJS.Timeout | null = null;
  private backupHistory: BackupInfo[] = [];

  constructor(
    @inject(TYPES.MongoClient) private mongoClient: MongoClient
  ) {
    this.config = {
      enabled: true,
      interval: 24 * 60 * 60 * 1000, // 24 horas
      maxBackups: 10,
      compressionLevel: 6,
      backupPath: './backups',
      collections: [
        'members_v2',
        'groups_v2',
        'groupmembers_v2',
        'group_member_profiles',
        'roles_v2',
        'validation_logs',
        'messages_v2',
        'commandlogs_v2',
        'system_metrics',
        'system_alerts'
      ]
    };
  }

  /**
   * Inicia o serviço de backup automático
   */
  public async startBackupService(): Promise<void> {
    if (this.isRunning) {
      console.log('⚠️ [BackupService] Serviço de backup já está ativo');
      return;
    }

    console.log('🚀 [BackupService] Iniciando serviço de backup automático...');
    
    // Criar diretório de backup se não existir
    await this.ensureBackupDirectory();
    
    // Executar backup inicial
    await this.createBackup();
    
    // Configurar backup automático
    this.isRunning = true;
    this.backupInterval = setInterval(async () => {
      await this.createBackup();
    }, this.config.interval);

    console.log('✅ [BackupService] Serviço de backup iniciado com sucesso');
  }

  /**
   * Para o serviço de backup
   */
  public stopBackupService(): void {
    if (!this.isRunning) {
      console.log('⚠️ [BackupService] Serviço de backup não está ativo');
      return;
    }

    console.log('🛑 [BackupService] Parando serviço de backup...');
    
    this.isRunning = false;
    if (this.backupInterval) {
      clearInterval(this.backupInterval);
      this.backupInterval = null;
    }

    console.log('✅ [BackupService] Serviço de backup parado com sucesso');
  }

  /**
   * Cria um backup manual
   */
  public async createBackup(): Promise<BackupInfo> {
    const backupId = `backup_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const startTime = Date.now();

    const backupInfo: BackupInfo = {
      id: backupId,
      timestamp: new Date(),
      size: 0,
      collections: this.config.collections,
      status: 'in_progress',
      duration: 0
    };

    try {
      console.log(`💾 [BackupService] Iniciando backup ${backupId}...`);

      // Criar diretório do backup
      const backupDir = path.join(this.config.backupPath, backupId);
      await fs.promises.mkdir(backupDir, { recursive: true });

      // Fazer backup de cada coleção
      const db = this.mongoClient.db('amandav2');
      let totalSize = 0;

      for (const collectionName of this.config.collections) {
        try {
          const collection = db.collection(collectionName);
          const documents = await collection.find({}).toArray();
          
          if (documents.length > 0) {
            const data = JSON.stringify(documents, null, 2);
            const compressed = await this.compressData(data);
            
            const filePath = path.join(backupDir, `${collectionName}.json.gz`);
            await fs.promises.writeFile(filePath, compressed);
            
            const fileSize = (await fs.promises.stat(filePath)).size;
            totalSize += fileSize;
            
            console.log(`✅ [BackupService] Coleção ${collectionName}: ${documents.length} documentos, ${fileSize} bytes`);
          } else {
            console.log(`⚠️ [BackupService] Coleção ${collectionName}: vazia`);
          }
        } catch (error) {
          console.error(`❌ [BackupService] Erro ao fazer backup da coleção ${collectionName}:`, error);
        }
      }

      // Criar arquivo de metadados
      const metadata = {
        id: backupId,
        timestamp: backupInfo.timestamp,
        collections: this.config.collections,
        totalSize,
        version: '1.0.0',
        createdBy: 'BackupService'
      };

      await fs.promises.writeFile(
        path.join(backupDir, 'metadata.json'),
        JSON.stringify(metadata, null, 2)
      );

      // Atualizar informações do backup
      backupInfo.size = totalSize;
      backupInfo.status = 'success';
      backupInfo.duration = Date.now() - startTime;

      this.backupHistory.push(backupInfo);

      // Limpar backups antigos
      await this.cleanupOldBackups();

      console.log(`✅ [BackupService] Backup ${backupId} concluído: ${totalSize} bytes em ${backupInfo.duration}ms`);

      return backupInfo;

    } catch (error) {
      backupInfo.status = 'failed';
      backupInfo.error = error instanceof Error ? error.message : String(error);
      backupInfo.duration = Date.now() - startTime;

      console.error(`❌ [BackupService] Erro ao criar backup ${backupId}:`, error);
      return backupInfo;
    }
  }

  /**
   * Restaura dados de um backup
   */
  public async restoreBackup(backupId: string): Promise<boolean> {
    try {
      console.log(`🔄 [BackupService] Iniciando restauração do backup ${backupId}...`);

      const backupDir = path.join(this.config.backupPath, backupId);
      
      // Verificar se o backup existe
      if (!fs.existsSync(backupDir)) {
        throw new Error(`Backup ${backupId} não encontrado`);
      }

      // Ler metadados
      const metadataPath = path.join(backupDir, 'metadata.json');
      const metadata = JSON.parse(await fs.promises.readFile(metadataPath, 'utf8'));

      const db = this.mongoClient.db('amandav2');

      // Restaurar cada coleção
      for (const collectionName of metadata.collections) {
        const filePath = path.join(backupDir, `${collectionName}.json.gz`);
        
        if (fs.existsSync(filePath)) {
          const compressedData = await fs.promises.readFile(filePath);
          const decompressedData = await this.decompressData(compressedData);
          const documents = JSON.parse(decompressedData);

          // Limpar coleção existente
          await db.collection(collectionName).deleteMany({});

          // Inserir documentos
          if (documents.length > 0) {
            await db.collection(collectionName).insertMany(documents);
            console.log(`✅ [BackupService] Restaurada coleção ${collectionName}: ${documents.length} documentos`);
          }
        }
      }

      console.log(`✅ [BackupService] Restauração do backup ${backupId} concluída com sucesso`);
      return true;

    } catch (error) {
      console.error(`❌ [BackupService] Erro ao restaurar backup ${backupId}:`, error);
      return false;
    }
  }

  /**
   * Lista todos os backups disponíveis
   */
  public async listBackups(): Promise<BackupInfo[]> {
    try {
      const backupDirs = await fs.promises.readdir(this.config.backupPath);
      const backups: BackupInfo[] = [];

      for (const dir of backupDirs) {
        if (dir.startsWith('backup_')) {
          const metadataPath = path.join(this.config.backupPath, dir, 'metadata.json');
          
          if (fs.existsSync(metadataPath)) {
            const metadata = JSON.parse(await fs.promises.readFile(metadataPath, 'utf8'));
            const stats = await fs.promises.stat(path.join(this.config.backupPath, dir));
            
            backups.push({
              id: metadata.id,
              timestamp: new Date(metadata.timestamp),
              size: metadata.totalSize,
              collections: metadata.collections,
              status: 'success',
              duration: 0
            });
          }
        }
      }

      return backups.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

    } catch (error) {
      console.error('❌ [BackupService] Erro ao listar backups:', error);
      return [];
    }
  }

  /**
   * Compressa dados usando gzip
   */
  private async compressData(data: string): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      zlib.gzip(data, { level: this.config.compressionLevel }, (error, result) => {
        if (error) {
          reject(error);
        } else {
          resolve(result);
        }
      });
    });
  }

  /**
   * Descomprime dados gzip
   */
  private async decompressData(data: Buffer): Promise<string> {
    return new Promise((resolve, reject) => {
      zlib.gunzip(data, (error, result) => {
        if (error) {
          reject(error);
        } else {
          resolve(result.toString());
        }
      });
    });
  }

  /**
   * Garante que o diretório de backup existe
   */
  private async ensureBackupDirectory(): Promise<void> {
    if (!fs.existsSync(this.config.backupPath)) {
      await fs.promises.mkdir(this.config.backupPath, { recursive: true });
      console.log(`📁 [BackupService] Diretório de backup criado: ${this.config.backupPath}`);
    }
  }

  /**
   * Remove backups antigos
   */
  private async cleanupOldBackups(): Promise<void> {
    try {
      const backups = await this.listBackups();
      
      if (backups.length > this.config.maxBackups) {
        const backupsToDelete = backups.slice(this.config.maxBackups);
        
        for (const backup of backupsToDelete) {
          const backupDir = path.join(this.config.backupPath, backup.id);
          await fs.promises.rm(backupDir, { recursive: true, force: true });
          console.log(`🗑️ [BackupService] Backup antigo removido: ${backup.id}`);
        }
      }
    } catch (error) {
      console.error('❌ [BackupService] Erro ao limpar backups antigos:', error);
    }
  }

  /**
   * Obtém estatísticas do serviço de backup
   */
  public getBackupStats(): {
    isRunning: boolean;
    totalBackups: number;
    lastBackup: BackupInfo | null;
    nextBackup: Date | null;
  } {
    const lastBackup = this.backupHistory.length > 0 
      ? this.backupHistory[this.backupHistory.length - 1] 
      : null;

    const nextBackup = this.isRunning && lastBackup
      ? new Date(lastBackup.timestamp.getTime() + this.config.interval)
      : null;

    return {
      isRunning: this.isRunning,
      totalBackups: this.backupHistory.length,
      lastBackup,
      nextBackup
    };
  }
}
