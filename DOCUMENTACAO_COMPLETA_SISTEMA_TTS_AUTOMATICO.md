# 🎵 DOCUMENTAÇÃO COMPLETA: SISTEMA TTS AUTOMÁTICO DA AMANDA

## 📋 VISÃO GERAL

O sistema de **Text-to-Speech (TTS) Automático** da Amanda é um recurso avançado que permite que o bot responda automaticamente em áudio a cada **3 mensagens** nos grupos do WhatsApp. Este sistema utiliza a **API Gemini 2.0 Flash** com capacidades de síntese de voz para gerar áudios naturais e expressivos.

---

## 🔧 ARQUITETURA TÉCNICA

### **1. Componentes Principais**

#### **TTSService (`src/services/TTSService.ts`)**
- **Função:** Serviço principal que gerencia toda a lógica de TTS
- **Responsabilidades:**
  - Contador de mensagens por grupo
  - Geração de áudio via API Gemini
  - Conversão e otimização de áudio
  - Cache e limpeza de arquivos

#### **TTSCommand (`src/commands/admin/tts.ts`)**
- **Função:** Comando de administração para gerenciar o sistema
- **Comandos disponíveis:**
  - `!tts status` - Status do sistema
  - `!tts teste` - Teste completo
  - `!tts teste-simples` - Teste básico
  - `!tts limpar` - Limpeza de arquivos
  - `!tts stats` - Estatísticas

---

## ⚙️ COMO FUNCIONA O SISTEMA AUTOMÁTICO

### **1. Contador de Mensagens**

```typescript
// Configuração do intervalo
private readonly AUDIO_INTERVAL = 3; // A cada 3 mensagens
private messageCounters: Map<string, number> = new Map();

// Lógica de verificação
public shouldRespondWithAudio(groupJid: string): boolean {
  const currentCount = this.messageCounters.get(groupJid) || 0;
  const shouldRespond = (currentCount + 1) % this.AUDIO_INTERVAL === 0;
  return shouldRespond;
}

// Incremento do contador
public incrementMessageCount(groupJid: string): void {
  const currentCount = this.messageCounters.get(groupJid) || 0;
  this.messageCounters.set(groupJid, currentCount + 1);
}
```

### **2. Fluxo de Funcionamento**

1. **Mensagem chega no grupo**
2. **Sistema incrementa contador** (`incrementMessageCount`)
3. **Verifica se deve responder** (`shouldRespondWithAudio`)
4. **Se for a 3ª mensagem:** Gera áudio automaticamente
5. **Envia áudio** para o grupo
6. **Reseta contador** para próxima sequência

---

## 🎤 CONFIGURAÇÃO DA API GEMINI

### **1. Modelo Utilizado**
- **API:** `gemini-2.0-flash:generateContent`
- **Endpoint:** `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent`
- **Modality:** `responseModalities: ['AUDIO']`

### **2. Configuração da Voz**
```typescript
// Vozes disponíveis
private readonly FEMALE_VOICES = [
  'leda' // Youthful - Voz jovem e vibrante
];

// Configuração da API
const payload = {
  contents: [
    {
      role: 'user',
      parts: [{ text: prompt }]
    }
  ],
  generationConfig: {
    responseModalities: ['AUDIO'],
    speechConfig: {
      voiceConfig: {
        prebuiltVoiceConfig: {
          voiceName: 'leda'
        }
      }
    }
  }
};
```

### **3. Chaves de API**
```bash
# Configuração no .env
GEMINI_API_KEY_1=AIzaSyCv35I7z-uz5NGeu-SIiRBfB9npeL8OB40
GEMINI_API_KEY_2=AIzaSyD6UgS8UHGzwfcHUra31lQbNQYcphpgaZY
GEMINI_API_KEY_3=AIzaSyDBjnhHJzr4SDTmpacAdp4RfVrskdUJUOQ
# ... até 29 chaves de backup
```

---

## 🎭 SISTEMA DE PERSONALIDADES

### **1. Prompt Inteligente**
O sistema cria prompts personalizados baseados na personalidade ativa:

```typescript
private createTTSPrompt(text: string, personality: string): string {
  const personalityContent = this.personalityService.getPersonalityContent(personality);
  
  return `Você é Amanda, uma assistente de WhatsApp com personalidade ${personality}.

${personalityContent}

Agora, leia o seguinte texto com a personalidade definida, usando a voz Leda (jovem e vibrante), e adicione naturalmente:

DETALHES SONOROS E EXPRESSÕES:
- SUSPIROS: *suspiro*, *suspiro leve*, *suspiro de alívio* quando apropriado
- RISO: *riso*, *risadinha*, *riso gostoso*, *riso de nervoso* quando engraçado
- EMOÇÕES: *sorriso*, *carinho*, *empolgação*, *surpresa*, *curiosidade*
- PAUSAS: Use pausas naturais para dar ritmo e dramaticidade
- TOM: Mantenha o tom jovem e vibrante da Leda
- NATURALIDADE: Fale como uma pessoa real, não robótica
- EXPRESSÕES: *hmm*, *ah*, *oh*, *nossa*, *caramba* quando natural
- ENTRETONOS: Use variações de tom para expressar emoções
- RITMO: Fale com ritmo natural, acelerando ou desacelerando conforme a emoção

Texto para ler com esses detalhes:
"${text}"

IMPORTANTE: 
- Leia de forma natural e jovem como a voz Leda
- Adicione suspiros, risos e emoções quando fizer sentido
- Mantenha o tom da personalidade ${personality}
- Use pausas para dar ritmo e naturalidade
- Fale como uma pessoa real, não um robô
- Varie o ritmo e entonação conforme a emoção do texto
- Seja expressiva e carismática`;
}
```

### **2. Personalidades Disponíveis**
- `padrao` - A Padrão (Carioca Sexy)
- `amante` - A Amante
- `casada` - A Casada Safada
- `desviada` - A Desviada
- `macumbeira` - A Macumbeira
- `cartomante` - A Cartomante 1.99
- E mais 20+ personalidades...

---

## 🔄 PROCESSAMENTO DE ÁUDIO

### **1. Geração de Áudio**
```typescript
public async generateAudioFromText(
  text: string,
  groupJid: string,
  personality: string = 'padrao'
): Promise<AudioResponse | null> {
  // 1. Escolher voz aleatória
  const voiceName = this.FEMALE_VOICES[Math.floor(Math.random() * this.FEMALE_VOICES.length)];
  
  // 2. Criar prompt personalizado
  const ttsPrompt = this.createTTSPrompt(text, personality);
  
  // 3. Configurar API Gemini
  const ttsConfig: TTSConfig = {
    voiceName,
    personality,
    responseModalities: ['AUDIO'],
    speechConfig: {
      voiceConfig: {
        prebuiltVoiceConfig: { voiceName }
      }
    }
  };

  // 4. Chamar API Gemini TTS
  const audioBuffer = await this.callGeminiTTS(ttsPrompt, ttsConfig);
  
  // 5. Salvar e converter áudio
  const fileName = `amanda_audio_${Date.now()}.mp3`;
  const filePath = path.join(this.AUDIO_DIR, fileName);
  await this.saveAudioFile(filePath, audioBuffer);
  
  // 6. Converter para formato compatível
  const convertedFileName = `amanda_audio_converted_${Date.now()}.mp3`;
  const convertedFilePath = path.join(this.AUDIO_DIR, convertedFileName);
  await this.convertAudioToCompatibleFormat(filePath, convertedFilePath);
  
  return {
    fileName: convertedFileName,
    filePath: convertedFilePath,
    mimetype: 'audio/mpeg',
    duration: this.estimateAudioDuration(text)
  };
}
```

### **2. Conversão com FFmpeg**
```typescript
private async convertAudioToCompatibleFormat(inputPath: string, outputPath: string): Promise<void> {
  // Comando FFmpeg otimizado para áudio bruto da API Gemini TTS
  const ffmpegCommand = `ffmpeg -y -f s16le -ar 24000 -ac 1 -i "${inputPath}" -acodec libmp3lame -ar 44100 -ac 2 -b:a 128k "${outputPath}"`;
  
  await execAsync(ffmpegCommand);
  
  // Verificações de integridade
  if (!fs.existsSync(outputPath)) {
    throw new Error('Arquivo convertido não encontrado');
  }
  
  const stats = await fs.promises.stat(outputPath);
  if (stats.size < 2048) {
    throw new Error('Arquivo convertido muito pequeno');
  }
}
```

---

## 📁 SISTEMA DE CACHE

### **1. Estrutura de Arquivos**
```
audio_cache/
├── amanda_audio_1758158265136.mp3          # Áudio original
├── amanda_audio_converted_1758158265137.mp3 # Áudio convertido
├── amanda_audio_1758158265138.mp3
└── ...
```

### **2. Limpeza Automática**
```typescript
public async cleanupOldAudioFiles(): Promise<void> {
  const files = await fs.promises.readdir(this.AUDIO_DIR);
  const now = Date.now();
  const oneHour = 60 * 60 * 1000;

  for (const file of files) {
    const filePath = path.join(this.AUDIO_DIR, file);
    const stats = await fs.promises.stat(filePath);
    
    if (now - stats.mtime.getTime() > oneHour) {
      await fs.promises.unlink(filePath);
      console.log('Arquivo antigo removido:', file);
    }
  }
}
```

---

## 🚀 COMO REPRODUZIR EM OUTRO BOT

### **1. Estrutura Básica Necessária**

#### **Dependências**
```json
{
  "dependencies": {
    "axios": "^1.6.0",
    "@whiskeysockets/baileys": "^6.6.0",
    "inversify": "^6.0.0",
    "reflect-metadata": "^0.1.13"
  }
}
```

#### **Estrutura de Arquivos**
```
src/
├── services/
│   ├── TTSService.ts
│   └── PersonalityService.ts
├── commands/
│   └── admin/
│       └── tts.ts
├── config/
│   └── container.ts
└── handlers/
    └── message.handler.ts
```

### **2. Implementação do TTSService**

```typescript
// src/services/TTSService.ts
import { injectable } from 'inversify';
import axios from 'axios';
import * as fs from 'fs';
import * as path from 'path';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

interface TTSConfig {
  voiceName: string;
  personality: string;
  responseModalities: string[];
  speechConfig: {
    voiceConfig: {
      prebuiltVoiceConfig: {
        voiceName: string;
      };
    };
  };
}

interface AudioResponse {
  audioBuffer?: Buffer;
  fileName: string;
  filePath: string;
  mimetype: string;
  duration?: number;
}

@injectable()
export class TTSService {
  private messageCounters: Map<string, number> = new Map();
  private readonly AUDIO_INTERVAL = 3; // A cada 3 mensagens
  private readonly AUDIO_DIR = path.join(process.cwd(), 'audio_cache');
  
  // Voz feminina disponível
  private readonly FEMALE_VOICES = ['leda'];

  constructor() {
    this.ensureAudioDirectory();
  }

  /**
   * Verifica se deve responder em áudio baseado no contador
   */
  public shouldRespondWithAudio(groupJid: string): boolean {
    const currentCount = this.messageCounters.get(groupJid) || 0;
    const shouldRespond = (currentCount + 1) % this.AUDIO_INTERVAL === 0;
    
    console.log(`[TTS] Grupo: ${groupJid}, Contador: ${currentCount}, Deve responder: ${shouldRespond}`);
    
    return shouldRespond;
  }

  /**
   * Incrementa o contador de mensagens do grupo
   */
  public incrementMessageCount(groupJid: string): void {
    const currentCount = this.messageCounters.get(groupJid) || 0;
    this.messageCounters.set(groupJid, currentCount + 1);
  }

  /**
   * Gera áudio a partir de texto usando API Gemini
   */
  public async generateAudioFromText(
    text: string,
    groupJid: string,
    personality: string = 'padrao'
  ): Promise<AudioResponse | null> {
    try {
      console.log(`[TTS] Gerando áudio para: ${text.substring(0, 100)}...`);
      
      // Escolher voz
      const voiceName = this.FEMALE_VOICES[Math.floor(Math.random() * this.FEMALE_VOICES.length)];
      
      // Criar prompt personalizado
      const ttsPrompt = this.createTTSPrompt(text, personality);
      
      // Configuração da API
      const ttsConfig: TTSConfig = {
        voiceName,
        personality,
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName }
          }
        }
      };

      // Chamar API Gemini TTS
      const audioBuffer = await this.callGeminiTTS(ttsPrompt, ttsConfig);
      
      if (!audioBuffer) {
        console.warn('[TTS] Falha ao gerar áudio');
        return null;
      }

      // Salvar arquivo
      const fileName = `bot_audio_${Date.now()}.mp3`;
      const filePath = path.join(this.AUDIO_DIR, fileName);
      await this.saveAudioFile(filePath, audioBuffer);
      
      // Converter para formato compatível
      const convertedFileName = `bot_audio_converted_${Date.now()}.mp3`;
      const convertedFilePath = path.join(this.AUDIO_DIR, convertedFileName);
      await this.convertAudioToCompatibleFormat(filePath, convertedFilePath);
      
      console.log(`[TTS] Áudio gerado: ${convertedFileName}`);
      
      return {
        fileName: convertedFileName,
        filePath: convertedFilePath,
        mimetype: 'audio/mpeg',
        duration: this.estimateAudioDuration(text)
      };

    } catch (error) {
      console.error('[TTS] Erro ao gerar áudio:', error);
      return null;
    }
  }

  /**
   * Cria prompt otimizado para TTS
   */
  private createTTSPrompt(text: string, personality: string): string {
    return `Você é um assistente de WhatsApp com personalidade ${personality}.

Leia o seguinte texto com naturalidade, usando a voz Leda (jovem e vibrante), e adicione:
- Suspiros quando apropriado
- Riso quando engraçado
- Emoções naturais
- Pausas para ritmo
- Tom jovem e vibrante
- Expressões como "hmm", "ah", "oh", "nossa"

Texto: "${text}"

IMPORTANTE: Fale como uma pessoa real, não robótica. Seja expressiva e carismática.`;
  }

  /**
   * Chama a API Gemini TTS
   */
  private async callGeminiTTS(prompt: string, ttsConfig: TTSConfig): Promise<Buffer | null> {
    try {
      // Usar sua API key Gemini
      const apiKey = process.env.GEMINI_API_KEY_1;
      if (!apiKey) {
        throw new Error('API key Gemini não encontrada');
      }

      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;
      
      const payload = {
        contents: [
          {
            role: 'user',
            parts: [{ text: prompt }]
          }
        ],
        generationConfig: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: ttsConfig.voiceName
              }
            }
          }
        }
      };

      console.log('[TTS] Chamando API Gemini TTS...');
      
      const response = await axios.post(url, payload, {
        headers: { 'Content-Type': 'application/json' },
        timeout: 30000,
        responseType: 'arraybuffer'
      });

      // Extrair dados de áudio
      const responseData = JSON.parse(response.data.toString());
      const audioData = responseData.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      
      if (!audioData) {
        console.error('[TTS] Resposta vazia da API');
        throw new Error('Resposta de áudio vazia');
      }

      // Converter base64 para Buffer
      const audioBuffer = Buffer.from(audioData, 'base64');
      
      console.log(`[TTS] Áudio recebido: ${audioBuffer.length} bytes`);
      
      return audioBuffer;

    } catch (error: any) {
      console.error('[TTS] Erro na API:', error.message);
      return null;
    }
  }

  /**
   * Converte áudio para formato compatível
   */
  private async convertAudioToCompatibleFormat(inputPath: string, outputPath: string): Promise<void> {
    try {
      const ffmpegCommand = `ffmpeg -y -f s16le -ar 24000 -ac 1 -i "${inputPath}" -acodec libmp3lame -ar 44100 -ac 2 -b:a 128k "${outputPath}"`;
      
      console.log('[TTS] Convertendo áudio com FFmpeg...');
      
      await execAsync(ffmpegCommand);
      
      // Verificar se arquivo foi criado
      if (!fs.existsSync(outputPath)) {
        throw new Error('Arquivo convertido não encontrado');
      }

      const stats = await fs.promises.stat(outputPath);
      console.log(`[TTS] Arquivo convertido: ${stats.size} bytes`);
      
      if (stats.size < 2048) {
        throw new Error('Arquivo muito pequeno');
      }
      
    } catch (error) {
      console.error('[TTS] Erro na conversão:', error);
      throw error;
    }
  }

  /**
   * Salva arquivo de áudio
   */
  private async saveAudioFile(filePath: string, audioBuffer: Buffer): Promise<void> {
    try {
      await fs.promises.writeFile(filePath, audioBuffer);
      console.log(`[TTS] Áudio salvo: ${filePath}`);
    } catch (error) {
      console.error('[TTS] Erro ao salvar áudio:', error);
      throw error;
    }
  }

  /**
   * Estima duração do áudio
   */
  private estimateAudioDuration(text: string): number {
    const words = text.split(' ').length;
    const durationInSeconds = (words / 150) * 60;
    return Math.max(durationInSeconds, 1);
  }

  /**
   * Cria diretório de cache
   */
  private ensureAudioDirectory(): void {
    if (!fs.existsSync(this.AUDIO_DIR)) {
      fs.mkdirSync(this.AUDIO_DIR, { recursive: true });
      console.log(`[TTS] Diretório criado: ${this.AUDIO_DIR}`);
    }
  }

  /**
   * Limpa arquivos antigos
   */
  public async cleanupOldAudioFiles(): Promise<void> {
    try {
      const files = await fs.promises.readdir(this.AUDIO_DIR);
      const now = Date.now();
      const oneHour = 60 * 60 * 1000;

      for (const file of files) {
        const filePath = path.join(this.AUDIO_DIR, file);
        const stats = await fs.promises.stat(filePath);
        
        if (now - stats.mtime.getTime() > oneHour) {
          await fs.promises.unlink(filePath);
          console.log(`[TTS] Arquivo removido: ${file}`);
        }
      }
    } catch (error) {
      console.error('[TTS] Erro ao limpar arquivos:', error);
    }
  }

  /**
   * Obtém estatísticas
   */
  public getStats(): { totalGroups: number; messageCounts: Map<string, number> } {
    return {
      totalGroups: this.messageCounters.size,
      messageCounts: new Map(this.messageCounters)
    };
  }
}
```

### **3. Integração no Handler de Mensagens**

```typescript
// src/handlers/message.handler.ts
import { TTSService } from '@/services/TTSService';
import { WASocket, proto } from '@whiskeysockets/baileys';

export class MessageHandler {
  private ttsService: TTSService;

  constructor() {
    this.ttsService = new TTSService();
  }

  async handleMessage(sock: WASocket, messageInfo: proto.IWebMessageInfo): Promise<void> {
    try {
      const { remoteJid, participant } = messageInfo.key;
      
      // Verificar se é grupo
      if (!remoteJid?.includes('@g.us')) {
        return;
      }

      // Incrementar contador de mensagens
      this.ttsService.incrementMessageCount(remoteJid);

      // Verificar se deve responder em áudio
      if (this.ttsService.shouldRespondWithAudio(remoteJid)) {
        console.log(`[HANDLER] Gerando áudio automático para grupo: ${remoteJid}`);
        
        // Texto para o áudio (pode ser personalizado)
        const audioText = "Oi pessoal! Como vocês estão? Espero que estejam bem! 😊";
        
        // Gerar áudio
        const audioResponse = await this.ttsService.generateAudioFromText(
          audioText,
          remoteJid,
          'padrao' // Personalidade padrão
        );

        if (audioResponse) {
          // Enviar áudio para o grupo
          await sock.sendMessage(remoteJid, {
            audio: { url: audioResponse.filePath },
            mimetype: audioResponse.mimetype,
            fileName: audioResponse.fileName,
            ptt: false // Não como nota de voz
          });

          console.log(`[HANDLER] Áudio enviado com sucesso!`);
        }
      }

    } catch (error) {
      console.error('[HANDLER] Erro ao processar mensagem:', error);
    }
  }
}
```

### **4. Comando de Administração**

```typescript
// src/commands/admin/tts.ts
import { WASocket } from '@whiskeysockets/baileys';
import { TTSService } from '@/services/TTSService';

export class TTSCommand {
  private ttsService: TTSService;

  constructor() {
    this.ttsService = new TTSService();
  }

  async handle(sock: WASocket, groupJid: string, args: string[]): Promise<void> {
    const action = args[0]?.toLowerCase() || 'status';

    switch (action) {
      case 'status':
        await this.showStatus(sock, groupJid);
        break;
        
      case 'teste':
        await this.testTTS(sock, groupJid);
        break;
        
      case 'limpar':
        await this.cleanup(sock, groupJid);
        break;
        
      case 'stats':
        await this.showStats(sock, groupJid);
        break;
        
      default:
        await sock.sendMessage(groupJid, {
          text: '❌ Ação inválida! Use: !tts [status|teste|limpar|stats]'
        });
    }
  }

  private async showStatus(sock: WASocket, groupJid: string): Promise<void> {
    const stats = this.ttsService.getStats();
    const groupCount = stats.messageCounts.get(groupJid) || 0;
    const nextAudioMessage = 3 - (groupCount % 3);
    
    const message = `🎵 *STATUS DO SISTEMA TTS*\n\n` +
      `📊 *Estatísticas do Grupo:*\n` +
      `• Mensagens processadas: ${groupCount}\n` +
      `• Próxima resposta em áudio: ${nextAudioMessage} mensagens\n` +
      `• Intervalo de áudio: A cada 3 mensagens\n\n` +
      `🎤 *Voz Disponível:*\n` +
      `• Leda (Jovem e Vibrante)\n\n` +
      `💡 *Comandos:*\n` +
      `• \`!tts status\` - Mostra este status\n` +
      `• \`!tts teste\` - Testa o sistema\n` +
      `• \`!tts limpar\` - Limpa arquivos antigos\n` +
      `• \`!tts stats\` - Estatísticas gerais`;

    await sock.sendMessage(groupJid, { text: message });
  }

  private async testTTS(sock: WASocket, groupJid: string): Promise<void> {
    await sock.sendMessage(groupJid, {
      text: '🎵 Gerando áudio de teste... ⏳'
    });

    const testText = "Oi, pessoal! Este é um teste do sistema de voz. Como vocês estão? Espero que estejam bem! 💕";
    
    const audioResponse = await this.ttsService.generateAudioFromText(
      testText,
      groupJid,
      'padrao'
    );

    if (audioResponse) {
      await sock.sendMessage(groupJid, {
        audio: { url: audioResponse.filePath },
        mimetype: audioResponse.mimetype,
        fileName: audioResponse.fileName,
        ptt: false
      });
      
      await sock.sendMessage(groupJid, {
        text: '✅ *Teste de áudio concluído com sucesso!*'
      });
    } else {
      await sock.sendMessage(groupJid, {
        text: '❌ *Falha no teste de áudio*'
      });
    }
  }

  private async cleanup(sock: WASocket, groupJid: string): Promise<void> {
    await sock.sendMessage(groupJid, {
      text: '🗑️ Limpando arquivos antigos... ⏳'
    });

    await this.ttsService.cleanupOldAudioFiles();
    
    await sock.sendMessage(groupJid, {
      text: '✅ *Limpeza concluída!*'
    });
  }

  private async showStats(sock: WASocket, groupJid: string): Promise<void> {
    const stats = this.ttsService.getStats();
    
    const message = `📊 *ESTATÍSTICAS DO TTS*\n\n` +
      `🌍 *Cobertura:*\n` +
      `• Grupos ativos: ${stats.totalGroups}\n\n` +
      `📈 *Atividade por Grupo:*\n` +
      `${Array.from(stats.messageCounts.entries())
        .map(([jid, count]) => `• ${jid.split('@')[0]}: ${count} msgs`)
        .join('\n')}\n\n` +
      `🎵 *Sistema:*\n` +
      `• Intervalo de áudio: 3 mensagens\n` +
      `• Voz disponível: Leda\n` +
      `• Formato: MP3\n` +
      `• Cache: Automático`;

    await sock.sendMessage(groupJid, { text: message });
  }
}
```

### **5. Configuração do Container (Inversify)**

```typescript
// src/config/container.ts
import { Container } from 'inversify';
import { TTSService } from '@/services/TTSService';

const container = new Container();

// Bindings
container.bind<TTSService>('TTSService').to(TTSService).inSingletonScope();

export { container };
```

### **6. Variáveis de Ambiente**

```bash
# .env
GEMINI_API_KEY_1=sua_api_key_aqui
GEMINI_API_KEY_2=sua_api_key_backup_aqui
GEMINI_API_KEY_3=sua_api_key_backup_aqui

# Configurações opcionais
TTS_ENABLED=true
AUDIO_CACHE_DIR=./audio_cache
AUDIO_INTERVAL=3
```

---

## 🔧 CONFIGURAÇÃO E INSTALAÇÃO

### **1. Dependências Necessárias**

```bash
npm install axios @whiskeysockets/baileys inversify reflect-metadata
```

### **2. FFmpeg (Obrigatório)**
```bash
# Windows (via Chocolatey)
choco install ffmpeg

# Ubuntu/Debian
sudo apt update
sudo apt install ffmpeg

# macOS (via Homebrew)
brew install ffmpeg
```

### **3. Estrutura de Diretórios**
```
seu-bot/
├── src/
│   ├── services/
│   │   └── TTSService.ts
│   ├── commands/
│   │   └── admin/
│   │       └── tts.ts
│   ├── handlers/
│   │   └── message.handler.ts
│   └── config/
│       └── container.ts
├── audio_cache/          # Criado automaticamente
├── .env
└── package.json
```

---

## 🎯 FUNCIONALIDADES AVANÇADAS

### **1. Triggers Manuais**
```typescript
// Detectar solicitações de áudio
public shouldRespondWithAudioOnRequest(text: string): boolean {
  const audioKeywords = [
    'responda em áudio',
    'fale em áudio',
    'quero ouvir',
    'quero ouvir sua voz',
    'fale com voz',
    'responda com voz',
    'quero áudio',
    'manda áudio',
    'fala aí',
    'fala pra mim',
    'quero escutar',
    'fale por áudio',
    'responda por áudio',
    'quero ouvir você',
    'fale comigo',
    'manda voz',
    'fala voz',
    'quero voz',
    'responda voz',
    'fale voz'
  ];

  const normalizedText = text.toLowerCase().trim();
  return audioKeywords.some(keyword => 
    normalizedText.includes(keyword.toLowerCase())
  );
}
```

### **2. Personalização do Intervalo**
```typescript
// Permitir diferentes intervalos por grupo
private groupIntervals: Map<string, number> = new Map();

public setGroupInterval(groupJid: string, interval: number): void {
  this.groupIntervals.set(groupJid, interval);
}

public shouldRespondWithAudio(groupJid: string): boolean {
  const interval = this.groupIntervals.get(groupJid) || this.AUDIO_INTERVAL;
  const currentCount = this.messageCounters.get(groupJid) || 0;
  return (currentCount + 1) % interval === 0;
}
```

### **3. Sistema de Cache Inteligente**
```typescript
// Cache de respostas similares
private responseCache: Map<string, AudioResponse> = new Map();

public async generateAudioFromText(
  text: string,
  groupJid: string,
  personality: string = 'padrao'
): Promise<AudioResponse | null> {
  // Verificar cache primeiro
  const cacheKey = `${text}_${personality}`;
  const cachedResponse = this.responseCache.get(cacheKey);
  
  if (cachedResponse && fs.existsSync(cachedResponse.filePath)) {
    console.log('[TTS] Usando áudio do cache');
    return cachedResponse;
  }

  // Gerar novo áudio...
  const audioResponse = await this.generateNewAudio(text, groupJid, personality);
  
  if (audioResponse) {
    this.responseCache.set(cacheKey, audioResponse);
  }
  
  return audioResponse;
}
```

---

## 🚨 TROUBLESHOOTING

### **1. Problemas Comuns**

#### **Erro: "API key Gemini não encontrada"**
```bash
# Verificar variáveis de ambiente
echo $GEMINI_API_KEY_1

# Adicionar ao .env
GEMINI_API_KEY_1=sua_chave_aqui
```

#### **Erro: "FFmpeg não encontrado"**
```bash
# Verificar instalação
ffmpeg -version

# Reinstalar se necessário
# Windows
choco install ffmpeg

# Ubuntu
sudo apt install ffmpeg
```

#### **Erro: "Arquivo convertido muito pequeno"**
- Verificar se a API Gemini está retornando dados válidos
- Verificar logs da API para erros
- Testar com texto mais longo

### **2. Logs de Debug**
```typescript
// Adicionar logs detalhados
console.log('[TTS] Debug Info:', {
  groupJid,
  currentCount: this.messageCounters.get(groupJid),
  shouldRespond: this.shouldRespondWithAudio(groupJid),
  audioInterval: this.AUDIO_INTERVAL
});
```

### **3. Teste Manual**
```typescript
// Função de teste
async testTTSManually(): Promise<void> {
  const ttsService = new TTSService();
  
  const testText = "Este é um teste do sistema TTS";
  const audioResponse = await ttsService.generateAudioFromText(
    testText,
    'test-group@g.us',
    'padrao'
  );
  
  if (audioResponse) {
    console.log('✅ Teste bem-sucedido:', audioResponse.filePath);
  } else {
    console.log('❌ Teste falhou');
  }
}
```

---

## 📊 MONITORAMENTO E ESTATÍSTICAS

### **1. Métricas Importantes**
- **Taxa de sucesso:** % de áudios gerados com sucesso
- **Tempo de resposta:** Latência da API Gemini
- **Uso de cache:** % de áudios servidos do cache
- **Limpeza automática:** Arquivos removidos por hora

### **2. Dashboard de Monitoramento**
```typescript
public getDetailedStats(): {
  totalGroups: number;
  totalMessages: number;
  totalAudiosGenerated: number;
  averageResponseTime: number;
  cacheHitRate: number;
  lastCleanup: Date;
} {
  return {
    totalGroups: this.messageCounters.size,
    totalMessages: Array.from(this.messageCounters.values()).reduce((a, b) => a + b, 0),
    totalAudiosGenerated: this.audioGenerationCount,
    averageResponseTime: this.averageResponseTime,
    cacheHitRate: this.cacheHitRate,
    lastCleanup: this.lastCleanup
  };
}
```

---

## 🎉 CONCLUSÃO

O sistema de TTS automático da Amanda é uma funcionalidade avançada que combina:

- **API Gemini 2.0 Flash** para síntese de voz natural
- **Sistema de contadores** para resposta automática a cada 3 mensagens
- **Personalidades dinâmicas** para respostas contextuais
- **Cache inteligente** para otimização de performance
- **Conversão FFmpeg** para compatibilidade com WhatsApp
- **Limpeza automática** para gerenciamento de espaço

Este sistema pode ser facilmente adaptado para qualquer bot WhatsApp, proporcionando uma experiência de usuário mais rica e interativa através de respostas em áudio naturais e expressivas.

---

## 📝 NOTAS IMPORTANTES

1. **API Keys:** Sempre use múltiplas chaves para evitar rate limiting
2. **FFmpeg:** É obrigatório para conversão de áudio
3. **Cache:** Configure limpeza automática para evitar acúmulo de arquivos
4. **Personalidades:** Adapte os prompts conforme sua necessidade
5. **Monitoramento:** Implemente logs detalhados para debugging
6. **Testes:** Sempre teste o sistema antes de colocar em produção
