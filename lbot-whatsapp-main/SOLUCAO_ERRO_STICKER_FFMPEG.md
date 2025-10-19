# 🔧 Solução: Erro FFmpeg no Sistema de Stickers

## ❌ Problema Identificado

```
❌ Erro ao criar sticker!
⚠️ ffmpeg exited with code 4294967274: Error opening output file C:\Users\Well\Desktop\Amandav2\amandafat\temp\stickers\temp_sticker_1758975839503.webp.
Error opening output files: Invalid argument
```

## 🔍 Análise do Erro

### **Código de Erro: 4294967274**
- Este é um **código de erro do Windows** relacionado a problemas de arquivo
- Indica **"Invalid argument"** - argumento inválido
- Geralmente ocorre por **problemas de permissão** ou **caminho inválido**

### **Causas Possíveis:**

1. **📁 Problema de Diretório Temporário**
   - Diretório `temp\stickers` não existe
   - Permissões insuficientes para criar arquivos
   - Caminho muito longo ou com caracteres inválidos

2. **🔒 Problemas de Permissão**
   - Usuário não tem permissão para escrever na pasta temp
   - Antivírus bloqueando criação de arquivos
   - Firewall interferindo

3. **💾 Espaço em Disco**
   - Disco cheio ou sem espaço suficiente
   - Fragmentação do disco

4. **🛠️ Configuração FFmpeg**
   - FFmpeg não instalado corretamente
   - Codec libwebp não disponível
   - Versão incompatível

---

## 🚀 Soluções

### **Solução 1: Verificar e Criar Diretórios**

#### **1.1 Verificar Estrutura de Pastas**
```bash
# Verificar se a pasta temp existe
ls C:\Users\Well\Desktop\Amandav2\amandafat\temp\

# Se não existir, criar
mkdir C:\Users\Well\Desktop\Amandav2\amandafat\temp\stickers
```

#### **1.2 Verificar Permissões**
```bash
# Dar permissão total para a pasta
icacls "C:\Users\Well\Desktop\Amandav2\amandafat\temp" /grant Everyone:F /T
```

### **Solução 2: Modificar Código do Bot**

#### **2.1 Atualizar Função getTempPath**
```typescript
// src/utils/general.util.ts
import fs from 'fs-extra'
import path from 'path'
import { tmpdir } from 'os'
import crypto from 'node:crypto'

export function getTempPath(ext: FileExtensions): string {
    // Usar diretório temporário do sistema
    const tempDir = path.join(tmpdir(), 'lbot-whatsapp')
    
    // Criar diretório se não existir
    if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true })
    }
    
    // Criar subdiretório para stickers se necessário
    const stickerDir = path.join(tempDir, 'stickers')
    if (!fs.existsSync(stickerDir)) {
        fs.mkdirSync(stickerDir, { recursive: true })
    }
    
    // Gerar nome único
    const filename = `${crypto.randomBytes(20).toString('hex')}.${ext}`
    return path.join(stickerDir, filename)
}
```

#### **2.2 Adicionar Validação de Arquivo**
```typescript
// src/utils/sticker.util.ts
async function webpConvertion(mediaBuffer: Buffer, isAnimated: boolean, fps: number, type: StickerType) {
    try {
        let inputMediaPath: string
        let outputMediaPath: string
        let options: string[]

        // Garantir que os diretórios existem
        const tempDir = path.join(tmpdir(), 'lbot-whatsapp', 'stickers')
        if (!fs.existsSync(tempDir)) {
            fs.mkdirSync(tempDir, { recursive: true })
        }

        if (isAnimated) {
            inputMediaPath = getTempPath('mp4')
            outputMediaPath = getTempPath('webp')
            options = [
                "-vcodec libwebp",
                "-filter:v",
                `fps=fps=${fps}`,
                "-lossless 0",
                "-compression_level 4",
                "-q:v 10",
                "-loop 1",
                "-preset picture",
                "-an",
                "-vsync 0",
                "-s 512:512"
            ]
        } else {
            inputMediaPath = getTempPath('png')
            outputMediaPath = getTempPath('webp')
            mediaBuffer = await editImage(mediaBuffer, type)
            options = [
                "-vcodec libwebp",
                "-loop 0",
                "-lossless 1",
                "-q:v 100"
            ]
        }

        // Validar se os caminhos são válidos
        console.log('Input path:', inputMediaPath)
        console.log('Output path:', outputMediaPath)
        
        // Verificar se consegue escrever o arquivo de entrada
        fs.writeFileSync(inputMediaPath, mediaBuffer)
        
        // Verificar se o arquivo foi criado
        if (!fs.existsSync(inputMediaPath)) {
            throw new Error('Failed to create input file')
        }

        await new Promise<void>((resolve, reject) => {
            ffmpeg(inputMediaPath)
            .outputOptions(options)
            .save(outputMediaPath)
            .on('end', () => {
                console.log('FFmpeg conversion completed successfully')
                resolve()
            })
            .on('error', (err) => {
                console.error('FFmpeg error:', err)
                reject(err)
            })
            .on('progress', (progress) => {
                console.log('Processing: ' + progress.percent + '% done')
            })
        }).catch((err) => {
            // Limpar arquivo de entrada em caso de erro
            if (fs.existsSync(inputMediaPath)) {
                fs.unlinkSync(inputMediaPath)
            }
            throw err
        })

        // Verificar se o arquivo de saída foi criado
        if (!fs.existsSync(outputMediaPath)) {
            throw new Error('FFmpeg did not create output file')
        }

        const webpBuffer = fs.readFileSync(outputMediaPath)
        
        // Limpeza
        fs.unlinkSync(outputMediaPath)
        fs.unlinkSync(inputMediaPath)

        return webpBuffer
    } catch (err) {
        console.error('WebP conversion error:', err)
        throw err
    }
}
```

### **Solução 3: Verificar FFmpeg**

#### **3.1 Instalar FFmpeg Corretamente**
```bash
# Windows (usando Chocolatey)
choco install ffmpeg

# Ou baixar manualmente de https://ffmpeg.org/download.html
# Adicionar ao PATH do sistema
```

#### **3.2 Verificar se FFmpeg Funciona**
```bash
# Testar FFmpeg
ffmpeg -version

# Testar codec libwebp
ffmpeg -codecs | grep webp
```

#### **3.3 Configurar FFmpeg no Código**
```typescript
// src/utils/sticker.util.ts
import ffmpeg from 'fluent-ffmpeg'

// Configurar caminho do FFmpeg se necessário
if (process.platform === 'win32') {
    ffmpeg.setFfmpegPath('C:\\ffmpeg\\bin\\ffmpeg.exe') // Ajustar caminho
    ffmpeg.setFfprobePath('C:\\ffmpeg\\bin\\ffprobe.exe')
}
```

### **Solução 4: Usar Diretório Temporário do Sistema**

#### **4.1 Modificar getTempPath para Usar tmpdir()**
```typescript
// src/utils/general.util.ts
import { tmpdir } from 'os'

export function getTempPath(ext: FileExtensions): string {
    // Usar diretório temporário do sistema Windows
    const systemTemp = tmpdir() // C:\Users\[USER]\AppData\Local\Temp
    
    // Criar subdiretório para o bot
    const botTempDir = path.join(systemTemp, 'lbot-whatsapp')
    
    if (!fs.existsSync(botTempDir)) {
        fs.mkdirSync(botTempDir, { recursive: true })
    }
    
    // Gerar nome único
    const filename = `${crypto.randomBytes(20).toString('hex')}.${ext}`
    return path.join(botTempDir, filename)
}
```

### **Solução 5: Adicionar Tratamento de Erro Robusto**

#### **5.1 Função de Fallback**
```typescript
// src/utils/sticker.util.ts
async function webpConvertionWithFallback(mediaBuffer: Buffer, isAnimated: boolean, fps: number, type: StickerType) {
    // Tentar múltiplas estratégias
    const strategies = [
        () => webpConvertion(mediaBuffer, isAnimated, fps, type),
        () => webpConvertionWithSystemTemp(mediaBuffer, isAnimated, fps, type),
        () => webpConvertionWithCurrentDir(mediaBuffer, isAnimated, fps, type)
    ]

    for (let i = 0; i < strategies.length; i++) {
        try {
            console.log(`Tentando estratégia ${i + 1}...`)
            return await strategies[i]()
        } catch (err) {
            console.error(`Estratégia ${i + 1} falhou:`, err.message)
            if (i === strategies.length - 1) {
                throw err // Última tentativa falhou
            }
        }
    }
}

async function webpConvertionWithSystemTemp(mediaBuffer: Buffer, isAnimated: boolean, fps: number, type: StickerType) {
    // Usar diretório temporário do sistema
    const tempDir = tmpdir()
    const inputPath = path.join(tempDir, `input_${Date.now()}.${isAnimated ? 'mp4' : 'png'}`)
    const outputPath = path.join(tempDir, `output_${Date.now()}.webp`)
    
    // ... resto da lógica
}

async function webpConvertionWithCurrentDir(mediaBuffer: Buffer, isAnimated: boolean, fps: number, type: StickerType) {
    // Usar diretório atual do projeto
    const inputPath = path.join(process.cwd(), `temp_input_${Date.now()}.${isAnimated ? 'mp4' : 'png'}`)
    const outputPath = path.join(process.cwd(), `temp_output_${Date.now()}.webp`)
    
    // ... resto da lógica
}
```

---

## 🔧 Implementação Recomendada

### **Passo 1: Atualizar getTempPath**
```typescript
// src/utils/general.util.ts
export function getTempPath(ext: FileExtensions): string {
    const systemTemp = tmpdir()
    const botTempDir = path.join(systemTemp, 'lbot-whatsapp')
    
    // Criar recursivamente
    fs.ensureDirSync(botTempDir)
    
    const filename = `${crypto.randomBytes(20).toString('hex')}.${ext}`
    return path.join(botTempDir, filename)
}
```

### **Passo 2: Adicionar Logs de Debug**
```typescript
// Adicionar no início da função webpConvertion
console.log('=== DEBUG STICKER ===')
console.log('Input buffer size:', mediaBuffer.length)
console.log('Is animated:', isAnimated)
console.log('FPS:', fps)
console.log('Type:', type)
```

### **Passo 3: Verificar Permissões**
```typescript
// Adicionar verificação de permissões
import { access, constants } from 'fs'

export function checkWritePermissions(dir: string): boolean {
    try {
        access(dir, constants.W_OK)
        return true
    } catch {
        return false
    }
}
```

---

## 🎯 Teste de Validação

### **Teste 1: Verificar Diretórios**
```bash
# Verificar se consegue criar arquivo na pasta temp
echo "test" > C:\Users\Well\AppData\Local\Temp\test.txt
```

### **Teste 2: Testar FFmpeg**
```bash
# Criar arquivo de teste
ffmpeg -f lavfi -i testsrc=duration=1:size=320x240:rate=1 -f mp4 test.mp4
```

### **Teste 3: Testar Conversão WebP**
```bash
# Converter para WebP
ffmpeg -i test.mp4 -vcodec libwebp -lossless 1 test.webp
```

---

## 📋 Checklist de Solução

- [ ] ✅ **Verificar instalação do FFmpeg**
- [ ] ✅ **Criar diretórios necessários**
- [ ] ✅ **Verificar permissões de escrita**
- [ ] ✅ **Atualizar função getTempPath**
- [ ] ✅ **Adicionar logs de debug**
- [ ] ✅ **Implementar fallback**
- [ ] ✅ **Testar criação de sticker**

---

## 🚨 Solução Rápida

Se o problema persistir, use esta **solução temporária**:

```typescript
// src/utils/general.util.ts
export function getTempPath(ext: FileExtensions): string {
    // Usar diretório atual como fallback
    const currentDir = process.cwd()
    const tempDir = path.join(currentDir, 'temp')
    
    if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true })
    }
    
    const filename = `${Date.now()}_${Math.random().toString(36).substr(2, 9)}.${ext}`
    return path.join(tempDir, filename)
}
```

Esta solução usa o diretório atual do projeto, que sempre tem permissões de escrita!
