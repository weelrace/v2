import fs from 'fs-extra';
import path from 'path';
import { tmpdir } from 'os';
import crypto from 'node:crypto';

export type FileExtensions = 'png' | 'jpg' | 'jpeg' | 'webp' | 'mp4' | 'gif' | 'svg' | 'mp3' | 'wav';

/**
 * 🔧 UTILITÁRIO DE DIRETÓRIOS TEMPORÁRIOS
 * 
 * Gerencia diretórios temporários de forma segura e robusta
 * com fallbacks para diferentes cenários de erro
 */
export class TempUtil {
    private static readonly SYSTEM_TEMP = tmpdir();
    private static readonly PROJECT_TEMP = path.join(process.cwd(), 'temp');
    private static readonly STICKERS_TEMP = path.join(process.cwd(), 'temp', 'stickers');

    /**
     * 📁 Obtém caminho temporário seguro com fallbacks
     */
    static getTempPath(ext: FileExtensions): string {
        try {
            // Estratégia 1: Usar diretório temporário do sistema
            const systemTempDir = path.join(this.SYSTEM_TEMP, 'lbot-whatsapp');
            this.ensureDirectoryExists(systemTempDir);
            
            if (this.checkWritePermissions(systemTempDir)) {
                const filename = this.generateSafeFilename(ext);
                return path.join(systemTempDir, filename);
            }
        } catch (error) {
            console.warn('[TempUtil] ⚠️ Falha ao usar diretório do sistema:', error instanceof Error ? error.message : String(error));
        }

        try {
            // Estratégia 2: Usar diretório do projeto
            this.ensureDirectoryExists(this.PROJECT_TEMP);
            
            if (this.checkWritePermissions(this.PROJECT_TEMP)) {
                const filename = this.generateSafeFilename(ext);
                return path.join(this.PROJECT_TEMP, filename);
            }
        } catch (error) {
            console.warn('[TempUtil] ⚠️ Falha ao usar diretório do projeto:', error instanceof Error ? error.message : String(error));
        }

        try {
            // Estratégia 3: Usar diretório atual (último recurso)
            const currentDir = process.cwd();
            const tempDir = path.join(currentDir, 'temp_fallback');
            this.ensureDirectoryExists(tempDir);
            
            const filename = this.generateSafeFilename(ext);
            return path.join(tempDir, filename);
        } catch (error) {
            console.error('[TempUtil] ❌ Todas as estratégias falharam:', error instanceof Error ? error.message : String(error));
            throw new Error('Não foi possível criar diretório temporário');
        }
    }

    /**
     * 🎨 Obtém caminho específico para stickers
     */
    static getStickerTempPath(ext: FileExtensions): string {
        try {
            // Garantir que o diretório de stickers existe
            this.ensureDirectoryExists(this.STICKERS_TEMP);
            
            if (this.checkWritePermissions(this.STICKERS_TEMP)) {
                const filename = this.generateSafeFilename(ext);
                return path.join(this.STICKERS_TEMP, filename);
            }
        } catch (error) {
            console.warn('[TempUtil] ⚠️ Falha ao usar diretório de stickers, usando fallback:', error instanceof Error ? error.message : String(error));
        }

        // Fallback para getTempPath normal
        return this.getTempPath(ext);
    }

    /**
     * 📁 Garante que o diretório existe
     */
    private static ensureDirectoryExists(dirPath: string): void {
        if (!fs.existsSync(dirPath)) {
            fs.mkdirSync(dirPath, { recursive: true });
            console.log(`[TempUtil] 📁 Diretório criado: ${dirPath}`);
        }
    }

    /**
     * 🔍 Verifica permissões de escrita
     */
    private static checkWritePermissions(dirPath: string): boolean {
        try {
            const testFile = path.join(dirPath, `test_${Date.now()}.tmp`);
            fs.writeFileSync(testFile, 'test');
            fs.unlinkSync(testFile);
            return true;
        } catch {
            return false;
        }
    }

    /**
     * 🎲 Gera nome de arquivo seguro (compatível com Windows)
     */
    private static generateSafeFilename(ext: FileExtensions): string {
        // Usar nome muito simples para evitar problemas no Windows
        const timestamp = Date.now();
        const random = Math.random().toString(36).substring(2, 6);
        return `s${timestamp}${random}.${ext}`;
    }

    /**
     * 🧹 Limpa arquivos temporários antigos
     */
    static async cleanupOldFiles(maxAgeHours: number = 24): Promise<void> {
        const dirs = [this.SYSTEM_TEMP, this.PROJECT_TEMP, this.STICKERS_TEMP];
        const maxAge = maxAgeHours * 60 * 60 * 1000;
        const now = Date.now();

        for (const dir of dirs) {
            try {
                if (fs.existsSync(dir)) {
                    const files = await fs.readdir(dir);
                    
                    for (const file of files) {
                        const filePath = path.join(dir, file);
                        const stats = await fs.stat(filePath);
                        
                        if (now - stats.mtime.getTime() > maxAge) {
                            await fs.remove(filePath);
                            console.log(`[TempUtil] 🧹 Arquivo antigo removido: ${filePath}`);
                        }
                    }
                }
            } catch (error) {
                console.warn(`[TempUtil] ⚠️ Erro ao limpar diretório ${dir}:`, error instanceof Error ? error.message : String(error));
            }
        }
    }

    /**
     * 🔧 Verifica e corrige permissões do diretório
     */
    static async fixDirectoryPermissions(dirPath: string): Promise<boolean> {
        try {
            // Tentar criar diretório se não existir
            this.ensureDirectoryExists(dirPath);
            
            // Testar permissões
            if (this.checkWritePermissions(dirPath)) {
                console.log(`[TempUtil] ✅ Permissões OK: ${dirPath}`);
                return true;
            }

            // Tentar corrigir permissões no Windows
            if (process.platform === 'win32') {
                try {
                    const { exec } = require('child_process');
                    const { promisify } = require('util');
                    const execAsync = promisify(exec);
                    
                    await execAsync(`icacls "${dirPath}" /grant Everyone:F /T`);
                    console.log(`[TempUtil] 🔧 Permissões corrigidas: ${dirPath}`);
                    return this.checkWritePermissions(dirPath);
                } catch (permError) {
                    console.warn(`[TempUtil] ⚠️ Não foi possível corrigir permissões:`, permError instanceof Error ? permError.message : String(permError));
                }
            }

            return false;
        } catch (error) {
            console.error(`[TempUtil] ❌ Erro ao corrigir permissões:`, error instanceof Error ? error.message : String(error));
            return false;
        }
    }

    /**
     * 📊 Obtém informações do diretório
     */
    static async getDirectoryInfo(dirPath: string): Promise<{
        exists: boolean;
        writable: boolean;
        size: number;
        files: number;
    }> {
        try {
            const exists = fs.existsSync(dirPath);
            const writable = exists ? this.checkWritePermissions(dirPath) : false;
            
            let size = 0;
            let files = 0;
            
            if (exists) {
                const stats = await fs.stat(dirPath);
                if (stats.isDirectory()) {
                    const dirFiles = await fs.readdir(dirPath);
                    files = dirFiles.length;
                    
                    for (const file of dirFiles) {
                        const filePath = path.join(dirPath, file);
                        const fileStats = await fs.stat(filePath);
                        size += fileStats.size;
                    }
                }
            }

            return { exists, writable, size, files };
        } catch (error) {
            return { exists: false, writable: false, size: 0, files: 0 };
        }
    }
}
