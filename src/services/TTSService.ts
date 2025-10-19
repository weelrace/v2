import { injectable, inject } from 'inversify';
import axios from 'axios';
import * as fs from 'fs';
import * as path from 'path';
import { exec } from 'child_process';
import { promisify } from 'util';
import { TYPES } from '@/config/container-v2';
import { PersonalityManagerV2 } from '@/services/v2/PersonalityManagerV2';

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
  private geminiResponseCounters: Map<string, number> = new Map(); // Contador de respostas da Gemini por grupo
  private readonly AUDIO_INTERVAL = 3; // A cada 3 respostas da Gemini
  private readonly AUDIO_DIR = path.join(process.cwd(), 'audio_cache');
  
  // Vozes femininas disponíveis
  private readonly FEMALE_VOICES = ['leda'];
  
  // Contadores para estatísticas
  private audioGenerationCount = 0;
  private totalResponseTime = 0;
  private cacheHitCount = 0;
  private lastCleanup = new Date();
  
  // Cache de respostas similares
  private responseCache: Map<string, AudioResponse> = new Map();

  constructor(
    @inject(TYPES.PersonalityManagerV2) private personalityService: PersonalityManagerV2
  ) {
    this.ensureAudioDirectory();
    this.startPeriodicCleanup();
  }

  /**
   * Verifica se deve responder em áudio baseado no contador de respostas da Gemini
   * TEMPORARIAMENTE DESATIVADO
   */
  public shouldRespondWithAudio(groupJid: string): boolean {
    const currentCount = this.geminiResponseCounters.get(groupJid) || 0;
    const shouldRespond = false; // TEMPORARIAMENTE DESATIVADO - sempre retorna false
    
    console.log(`🎵 [TTSService] ===========================================`);
    console.log(`🎵 [TTSService] VERIFICAÇÃO TTS AUTOMÁTICO - DESATIVADO`);
    console.log(`🎵 [TTSService] ===========================================`);
    console.log(`🎵 [TTSService] Grupo: ${groupJid}`);
    console.log(`🎵 [TTSService] Contador atual: ${currentCount}`);
    console.log(`🎵 [TTSService] Próxima resposta será: ${currentCount + 1}`);
    console.log(`🎵 [TTSService] Intervalo de áudio: ${this.AUDIO_INTERVAL}`);
    console.log(`🎵 [TTSService] Deve responder em áudio: ${shouldRespond} (DESATIVADO)`);
    console.log(`🎵 [TTSService] ===========================================`);
    
    return shouldRespond;
  }

  /**
   * Incrementa o contador de respostas da Gemini para o grupo
   */
  public incrementGeminiResponseCount(groupJid: string): void {
    const currentCount = this.geminiResponseCounters.get(groupJid) || 0;
    this.geminiResponseCounters.set(groupJid, currentCount + 1);
    
    console.log(`📊 [TTSService] ===========================================`);
    console.log(`📊 [TTSService] INCREMENTO CONTADOR GEMINI`);
    console.log(`📊 [TTSService] ===========================================`);
    console.log(`📊 [TTSService] Grupo: ${groupJid}`);
    console.log(`📊 [TTSService] Contador anterior: ${currentCount}`);
    console.log(`📊 [TTSService] Contador atual: ${currentCount + 1}`);
    console.log(`📊 [TTSService] Próxima resposta será: ${currentCount + 2}`);
    console.log(`📊 [TTSService] Será áudio? ${(currentCount + 2) % this.AUDIO_INTERVAL === 0 ? 'SIM' : 'NÃO'}`);
    console.log(`📊 [TTSService] ===========================================`);
  }

  /**
   * Verifica se deve responder em áudio por solicitação manual
   */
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
      'fale voz',
      'amanda fala',
      'amanda voz',
      'amanda áudio'
    ];

    const normalizedText = text.toLowerCase().trim();
    const hasAudioRequest = audioKeywords.some(keyword => 
      normalizedText.includes(keyword.toLowerCase())
    );
    
    if (hasAudioRequest) {
      console.log(`🎤 [TTSService] Solicitação de áudio detectada: "${text.substring(0, 50)}..."`);
    }
    
    return hasAudioRequest;
  }

  /**
   * Gera áudio a partir de texto usando API Gemini
   */
  public async generateAudioFromText(
    text: string,
    groupJid: string,
    personality: string = 'padrao'
  ): Promise<AudioResponse | null> {
    const startTime = Date.now();
    
    try {
      console.log(`🎵 [TTSService] Gerando áudio para: ${text.substring(0, 100)}...`);
      
      // Verificar cache primeiro
      const cacheKey = `${text}_${personality}`;
      const cachedResponse = this.responseCache.get(cacheKey);
      
      if (cachedResponse && fs.existsSync(cachedResponse.filePath)) {
        console.log('🎵 [TTSService] Usando áudio do cache');
        this.cacheHitCount++;
        return cachedResponse;
      }
      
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
        console.warn('🎵 [TTSService] Falha ao gerar áudio - retornando null para fallback');
        return null;
      }

      // Salvar arquivo
      const fileName = `amanda_audio_${Date.now()}.mp3`;
      const filePath = path.join(this.AUDIO_DIR, fileName);
      await this.saveAudioFile(filePath, audioBuffer);
      
      // Converter para formato compatível
      const convertedFileName = `amanda_audio_converted_${Date.now()}.mp3`;
      const convertedFilePath = path.join(this.AUDIO_DIR, convertedFileName);
      await this.convertAudioToCompatibleFormat(filePath, convertedFilePath);
      
      const audioResponse: AudioResponse = {
        fileName: convertedFileName,
        filePath: convertedFilePath,
        mimetype: 'audio/mpeg',
        duration: this.estimateAudioDuration(text)
      };
      
      // Adicionar ao cache
      this.responseCache.set(cacheKey, audioResponse);
      this.audioGenerationCount++;
      
      const responseTime = Date.now() - startTime;
      this.totalResponseTime += responseTime;
      
      console.log(`🎵 [TTSService] Áudio gerado: ${convertedFileName} (${responseTime}ms)`);
      
      return audioResponse;

    } catch (error) {
      console.error('🎵 [TTSService] Erro ao gerar áudio:', error);
      console.log('🎵 [TTSService] Retornando null para fallback de texto');
      return null;
    }
  }

  /**
   * Gera resposta em texto como fallback quando áudio falha
   */
  public generateTextFallback(originalText: string, personality: string = 'padrao'): string {
    console.log('📝 [TTSService] Gerando fallback de texto');
    
    // Personalizar resposta baseada na personalidade
    const fallbackResponses = {
      'padrao': `🎵 *Desculpa, não consegui gerar o áudio agora!*\n\n${originalText}\n\n💡 *Mas aqui está minha resposta em texto!* 😊`,
      'amante': `🔥 *Ai, que pena que não deu pra falar em áudio...*\n\n${originalText}\n\n💋 *Mas aqui está minha resposta quente!*`,
      'casada': `💍 *Nossa, o áudio não funcionou hoje...*\n\n${originalText}\n\n😏 *Mas posso responder por texto mesmo assim!*`,
      'desviada': `😈 *Que droga, o áudio travou...*\n\n${originalText}\n\n🔥 *Mas aqui está minha resposta safada!*`,
      'macumbeira': `🔮 *Os espíritos não deixaram o áudio passar...*\n\n${originalText}\n\n✨ *Mas posso responder por texto!*`,
      'cartomante': `🔮 *As cartas disseram que o áudio não ia funcionar...*\n\n${originalText}\n\n💫 *Mas aqui está minha leitura em texto!*`
    };
    
    return fallbackResponses[personality as keyof typeof fallbackResponses] || fallbackResponses.padrao;
  }

  /**
   * Cria prompt otimizado para TTS com personalidade
   */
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

  /**
   * Chama a API Gemini TTS
   */
  private async callGeminiTTS(prompt: string, ttsConfig: TTSConfig): Promise<Buffer | null> {
    try {
      // Usar API key Gemini (com fallback)
      const apiKeys = [
        process.env.GEMINI_API_KEY_1,
        process.env.GEMINI_API_KEY_2,
        process.env.GEMINI_API_KEY_3,
        process.env.GEMINI_API_KEY_4,
        process.env.GEMINI_API_KEY_5
      ].filter(key => key);

      if (apiKeys.length === 0) {
        throw new Error('Nenhuma API key Gemini encontrada');
      }

      // Usar primeira chave disponível
      const apiKey = apiKeys[0];
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${apiKey}`;
      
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

      console.log('🎵 [TTSService] Chamando API Gemini TTS...');
      
      const response = await axios.post(url, payload, {
        headers: { 'Content-Type': 'application/json' },
        timeout: 30000,
        responseType: 'arraybuffer'
      });

      // Extrair dados de áudio
      const responseData = JSON.parse(response.data.toString());
      const audioData = responseData.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      
      if (!audioData) {
        console.error('🎵 [TTSService] Resposta vazia da API');
        throw new Error('Resposta de áudio vazia');
      }

      // Converter base64 para Buffer
      const audioBuffer = Buffer.from(audioData, 'base64');
      
      console.log(`🎵 [TTSService] Áudio recebido: ${audioBuffer.length} bytes`);
      
      return audioBuffer;

    } catch (error: any) {
      console.error('🎵 [TTSService] Erro na API:', error.message);
      return null;
    }
  }

  /**
   * Converte áudio para formato compatível com WhatsApp
   */
  private async convertAudioToCompatibleFormat(inputPath: string, outputPath: string): Promise<void> {
    try {
      // Comando FFmpeg otimizado para áudio bruto da API Gemini TTS
      const ffmpegCommand = `ffmpeg -y -f s16le -ar 24000 -ac 1 -i "${inputPath}" -acodec libmp3lame -ar 44100 -ac 2 -b:a 128k "${outputPath}"`;
      
      console.log('🎵 [TTSService] Convertendo áudio com FFmpeg...');
      
      await execAsync(ffmpegCommand);
      
      // Verificar se arquivo foi criado
      if (!fs.existsSync(outputPath)) {
        throw new Error('Arquivo convertido não encontrado');
      }

      const stats = await fs.promises.stat(outputPath);
      console.log(`🎵 [TTSService] Arquivo convertido: ${stats.size} bytes`);
      
      if (stats.size < 2048) {
        throw new Error('Arquivo muito pequeno');
      }
      
    } catch (error) {
      console.error('🎵 [TTSService] Erro na conversão:', error);
      throw error;
    }
  }

  /**
   * Salva arquivo de áudio
   */
  private async saveAudioFile(filePath: string, audioBuffer: Buffer): Promise<void> {
    try {
      await fs.promises.writeFile(filePath, audioBuffer);
      console.log(`🎵 [TTSService] Áudio salvo: ${filePath}`);
    } catch (error) {
      console.error('🎵 [TTSService] Erro ao salvar áudio:', error);
      throw error;
    }
  }

  /**
   * Estima duração do áudio baseado no texto
   */
  private estimateAudioDuration(text: string): number {
    const words = text.split(' ').length;
    const durationInSeconds = (words / 150) * 60; // 150 palavras por minuto
    return Math.max(durationInSeconds, 1);
  }

  /**
   * Cria diretório de cache se não existir
   */
  private ensureAudioDirectory(): void {
    if (!fs.existsSync(this.AUDIO_DIR)) {
      fs.mkdirSync(this.AUDIO_DIR, { recursive: true });
      console.log(`🎵 [TTSService] Diretório criado: ${this.AUDIO_DIR}`);
    }
  }

  /**
   * Inicia limpeza periódica de arquivos antigos
   */
  private startPeriodicCleanup(): void {
    // Limpar arquivos a cada 30 minutos
    setInterval(async () => {
      await this.cleanupOldAudioFiles();
    }, 30 * 60 * 1000);
    
    console.log('🎵 [TTSService] Limpeza periódica iniciada (a cada 30 minutos)');
  }

  /**
   * Limpa arquivos antigos do cache
   */
  public async cleanupOldAudioFiles(): Promise<void> {
    try {
      const files = await fs.promises.readdir(this.AUDIO_DIR);
      const now = Date.now();
      const oneHour = 60 * 60 * 1000;
      let removedCount = 0;

      for (const file of files) {
        const filePath = path.join(this.AUDIO_DIR, file);
        const stats = await fs.promises.stat(filePath);
        
        if (now - stats.mtime.getTime() > oneHour) {
          await fs.promises.unlink(filePath);
          removedCount++;
          console.log(`🗑️ [TTSService] Arquivo removido: ${file}`);
        }
      }
      
      this.lastCleanup = new Date();
      
      if (removedCount > 0) {
        console.log(`🗑️ [TTSService] Limpeza concluída: ${removedCount} arquivos removidos`);
      }
      
    } catch (error) {
      console.error('🗑️ [TTSService] Erro ao limpar arquivos:', error);
    }
  }

  /**
   * Obtém estatísticas básicas
   */
  public getStats(): { 
    totalGroups: number; 
    geminiResponseCounts: Map<string, number>;
    totalAudiosGenerated: number;
    averageResponseTime: number;
    cacheHitRate: number;
    lastCleanup: Date;
  } {
    const averageResponseTime = this.audioGenerationCount > 0 
      ? this.totalResponseTime / this.audioGenerationCount 
      : 0;
    
    const cacheHitRate = this.audioGenerationCount > 0 
      ? (this.cacheHitCount / (this.audioGenerationCount + this.cacheHitCount)) * 100 
      : 0;

    return {
      totalGroups: this.geminiResponseCounters.size,
      geminiResponseCounts: new Map(this.geminiResponseCounters),
      totalAudiosGenerated: this.audioGenerationCount,
      averageResponseTime: Math.round(averageResponseTime),
      cacheHitRate: Math.round(cacheHitRate),
      lastCleanup: this.lastCleanup
    };
  }

  /**
   * Obtém estatísticas detalhadas
   */
  public getDetailedStats(): {
    totalGroups: number;
    totalGeminiResponses: number;
    totalAudiosGenerated: number;
    averageResponseTime: number;
    cacheHitRate: number;
    lastCleanup: Date;
    audioInterval: number;
    availableVoices: string[];
    cacheSize: number;
    geminiResponseCounts: Map<string, number>;
  } {
    const stats = this.getStats();
    const totalGeminiResponses = Array.from(this.geminiResponseCounters.values()).reduce((a, b) => a + b, 0);

    return {
      ...stats,
      totalGeminiResponses,
      audioInterval: this.AUDIO_INTERVAL,
      availableVoices: [...this.FEMALE_VOICES],
      cacheSize: this.responseCache.size
    };
  }

  /**
   * Reseta contador de um grupo específico
   */
  public resetGroupCounter(groupJid: string): void {
    this.geminiResponseCounters.set(groupJid, 0);
    console.log(`🔄 [TTSService] Contador de respostas Gemini resetado para grupo: ${groupJid}`);
  }

  /**
   * Reseta todos os contadores
   */
  public resetAllCounters(): void {
    this.geminiResponseCounters.clear();
    console.log('🔄 [TTSService] Todos os contadores de respostas Gemini foram resetados');
  }

  /**
   * Limpa cache de respostas
   */
  public clearResponseCache(): void {
    this.responseCache.clear();
    console.log('🗑️ [TTSService] Cache de respostas limpo');
  }
}
