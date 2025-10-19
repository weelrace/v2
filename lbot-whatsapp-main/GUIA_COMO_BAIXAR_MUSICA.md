# 🎵 Guia Completo: Como o Bot Baixa Música - Bot WhatsApp

## 📋 Índice
1. [Visão Geral](#visão-geral)
2. [Comando .play - Download de Música](#comando-play---download-de-música)
3. [Comando .qualmusica - Reconhecimento de Música](#comando-qualmusica---reconhecimento-de-música)
4. [Comando .ouvir - Transcrição de Áudio](#comando-ouvir---transcrição-de-áudio)
5. [Comando .audio - Extrair Áudio de Vídeo](#comando-audio---extrair-áudio-de-vídeo)
6. [Arquitetura Técnica](#arquitetura-técnica)
7. [APIs e Serviços](#apis-e-serviços)
8. [Processo de Conversão](#processo-de-conversão)
9. [Exemplos Práticos](#exemplos-práticos)
10. [Troubleshooting](#troubleshooting)

---

## 🔍 Visão Geral

O bot possui um **sistema completo de download e processamento de música** que funciona em múltiplas frentes:

### **Comandos de Música:**
- ✅ **`.play`** - Download de música do YouTube
- ✅ **`.qualmusica`** - Reconhecimento de música por áudio
- ✅ **`.ouvir`** - Transcrição de áudio para texto
- ✅ **`.audio`** - Extrair áudio de vídeo

### **Características Principais:**
- ✅ **Download automático** do YouTube
- ✅ **Conversão MP4→MP3** com FFmpeg
- ✅ **Reconhecimento musical** com IA
- ✅ **Transcrição de áudio** com Deepgram
- ✅ **Limites de segurança** (6 minutos máximo)
- ✅ **Qualidade alta** - libmp3lame

---

## 🎵 Comando .play - Download de Música

### **Funcionalidade Principal**
Baixa música do YouTube e converte para MP3 automaticamente.

### **Sintaxe:**
```
.play nome da música
.play https://youtube.com/watch?v=...
```

### **Passo a Passo Detalhado:**

#### **Passo 1: Validação**
```typescript
// Verificar se foi fornecido argumento
if (!message.args.length) {
    throw new Error("Uso: .play nome da música")
}
```

#### **Passo 2: Buscar no YouTube**
```typescript
// Buscar informações do vídeo
const videoInfo = await downloadUtil.youtubeMedia(message.text_command)

// Verificações
if (!videoInfo) {
    throw new Error("Nenhum áudio foi encontrado")
} else if (videoInfo.is_live) {
    throw new Error("Esse vídeo não pode ser convertido em áudio, lives não são aceitas.")
} else if (videoInfo.duration > 360) { // 6 minutos
    throw new Error("O vídeo deve ter no máximo 6 minutos")
}
```

#### **Passo 3: Mensagem de Aguarde**
```typescript
// Enviar mensagem informativa
const waitReply = buildText(
    "[AGUARDE] 🎧 Sua música está sendo baixada e processada.\n\n" +
    "*Título*: {$1}\n" +
    "*Duração*: {$2}",
    videoInfo.title,
    videoInfo.duration_formatted
)

await waUtil.replyText(client, message.chat_id, waitReply, message.wa_message)
```

#### **Passo 4: Download e Conversão**
```typescript
// Converter vídeo para MP3
const audioBuffer = await convertUtil.convertMp4ToMp3('url', videoInfo.url)

// Enviar áudio
await waUtil.replyFileFromBuffer(client, message.chat_id, 'audioMessage', 
    audioBuffer, '', message.wa_message, {
        expiration: message.expiration, 
        mimetype: 'audio/mpeg'
    })
```

### **Processo de Busca no YouTube:**
```typescript
// src/utils/download.util.ts
export async function youtubeMedia(text: string): Promise<YTInfo> {
    // 1. Configurar agente com cookies
    const yt_agent = ytdl.createAgent([{
        name: 'cookie1', 
        value: 'GPS=1; YSC=CkypMSpfgiI; VISITOR_INFO1_LIVE=4nF8vxPW1gU; ...'
    }])

    // 2. Verificar se é URL ou busca
    const isURLValid = ytdl.validateURL(text)
    let videoId: string | undefined

    if (isURLValid) {
        // URL direta
        videoId = ytdl.getVideoID(text)
    } else {
        // Busca por texto
        const {videos} = await yts(text)
        if (videos.length) {
            videoId = videos[0].videoId
        }
    }

    // 3. Obter informações do vídeo
    const videoInfo = await ytdl.getInfo(videoId, {agent: yt_agent})
    
    // 4. Escolher melhor formato (vídeo+áudio)
    const formats = ytdl.filterFormats(videoInfo.formats, 'videoandaudio')
    const format = ytdl.chooseFormat(formats, {quality: 'highest'})

    // 5. Retornar informações
    return {
        id_video: videoInfo.videoDetails.videoId,
        title: videoInfo.videoDetails.title,
        duration: Number(videoInfo.videoDetails.lengthSeconds),
        channel: videoInfo.videoDetails.author.name,
        is_live: videoInfo.videoDetails.isLive,
        url: format.url  // URL para download
    }
}
```

---

## 🎯 Comando .qualmusica - Reconhecimento de Música

### **Funcionalidade Principal**
Reconhece música através de áudio/vídeo enviado pelo usuário.

### **Sintaxe:**
```
.qualmusica [enviar áudio/vídeo]
```

### **Passo a Passo Detalhado:**

#### **Passo 1: Validação**
```typescript
// Verificar se há mídia na mensagem
let messageData = {
    type: (message.isQuoted) ? message.quotedMessage?.type : message.type,
    message: (message.isQuoted) ? message.quotedMessage?.wa_message : message.wa_message
}

if (!messageData.type || !messageData.message) {
    throw new Error("Envie um áudio ou vídeo para reconhecer a música.")
}
```

#### **Passo 2: Download da Mídia**
```typescript
// Baixar mídia
const messageMediaBuffer = await downloadMediaMessage(messageData, "buffer", {})

// Mensagem de aguarde
await waUtil.replyText(client, message.chat_id, 
    "[AGUARDE] 🎵 Analisando o áudio para identificar a música...", 
    message.wa_message)
```

#### **Passo 3: Reconhecimento Musical**
```typescript
// Reconhecer música
const musicResult = await audioUtil.musicRecognition(messageMediaBuffer)

if (!musicResult) {
    throw new Error("Não foi possível identificar a música.")
}

// Enviar resultado
const replyText = buildText(
    "🎵 *MÚSICA IDENTIFICADA*\n\n" +
    "*🎤 Artista(s)*: {$1}\n" +
    "*🎶 Título*: {$2}\n" +
    "*💿 Álbum*: {$3}\n" +
    "*⏱️ Duração*: {$4}\n" +
    "*📅 Lançamento*: {$5}\n" +
    "*🏢 Gravadora*: {$6}",
    musicResult.artists,
    musicResult.title,
    musicResult.album,
    musicResult.duration,
    musicResult.release_date,
    musicResult.producer
)

await waUtil.replyText(client, message.chat_id, replyText, message.wa_message)
```

### **Processo de Reconhecimento Musical:**
```typescript
// src/utils/audio.util.ts
export async function musicRecognition(mediaBuffer: Buffer): Promise<MusicRecognition> {
    // 1. Obter chaves de API
    const apiKeysResponse = await axios.get('https://dub.sh/lbot-api-keys')
    const apiKeys = apiKeysResponse.data as ApiKeys

    // 2. Tentar múltiplas chaves (fallback)
    for (let key of apiKeys.acrcloud) {
        try {
            // 3. Detectar tipo de arquivo
            const {mime} = await fileTypeFromBuffer(mediaBuffer)
            let audioBuffer: Buffer

            if (mime.startsWith('video')) {
                // Converter vídeo para áudio
                audioBuffer = await convertMp4ToMp3('buffer', mediaBuffer)
            } else {
                audioBuffer = mediaBuffer
            }

            // 4. Preparar requisição para ACRCloud
            const timestamp = (new Date().getTime()/1000).toFixed(0).toString()
            const signatureString = ['POST', '/v1/identify', key.access_key, 'audio', 1, timestamp].join('\n')
            const signature = crypto.createHmac('sha1', key.secret_key)
                .update(Buffer.from(signatureString, 'utf-8'))
                .digest()
                .toString('base64')

            // 5. Enviar para ACRCloud
            const formData = new FormData()
            formData.append('access_key', key.access_key)
            formData.append('data_type', 'audio')
            formData.append('sample', audioBuffer)
            formData.append('sample_bytes', audioBuffer.length)
            formData.append('signature_version', 1)
            formData.append('signature', signature)
            formData.append('timestamp', timestamp)

            const response = await axios.post(`http://${key.host}/v1/identify`, formData)

            // 6. Processar resultado
            if (response.data.status.code == 1001) {
                return null // Música não identificada
            }

            // 7. Extrair informações da música
            const metadata = response.data.metadata.humming[0]
            return {
                title: metadata.title,
                artists: metadata.artists.map((artist: {name: string}) => artist.name).toString(),
                album: metadata.album.name,
                duration: format(metadata.duration_ms),
                release_date: formatReleaseDate(metadata.release_date),
                producer: metadata.label || "-----"
            }

        } catch (err) {
            // Tentar próxima chave de API
            continue
        }
    }

    throw new Error("Todas as APIs de reconhecimento falharam")
}
```

---

## 🎤 Comando .ouvir - Transcrição de Áudio

### **Funcionalidade Principal**
Transcreve áudio para texto usando IA.

### **Sintaxe:**
```
.ouvir [responder a áudio]
```

### **Passo a Passo Detalhado:**

#### **Passo 1: Validação**
```typescript
// Verificar se é resposta a áudio
if (!message.isQuoted || message.quotedMessage?.type != "audioMessage") {
    throw new Error("Comando deve ser usado respondendo um áudio.")
}

// Verificar duração (máximo 5 minutos)
if (message.quotedMessage?.media?.seconds && message.quotedMessage.media.seconds > 300) {
    throw new Error("O áudio deve ter no máximo 5 minutos.")
}
```

#### **Passo 2: Download e Transcrição**
```typescript
// Baixar áudio
const audioBuffer = await downloadMediaMessage(message.quotedMessage.wa_message, "buffer", {})

// Transcrever com Deepgram
const transcript = await audioUtil.audioTranscription(audioBuffer)

// Enviar resultado
const replyText = buildText("🎤 *TRANSCRIÇÃO*\n\n{$1}", transcript)
await waUtil.replyText(client, message.chat_id, replyText, message.quotedMessage.wa_message)
```

### **Processo de Transcrição:**
```typescript
// src/utils/audio.util.ts
export async function audioTranscription(audioBuffer: Buffer): Promise<string> {
    // 1. Obter chaves de API do Deepgram
    const apiKeysResponse = await axios.get('https://dub.sh/lbot-api-keys')
    const apiKeys = apiKeysResponse.data as ApiKeys

    // 2. Tentar múltiplas chaves (fallback)
    for (let key of apiKeys.deepgram) {
        try {
            // 3. Configurar Deepgram
            const deepgram = createClient(key.secret_key)
            const config = {
                model: 'nova-2',        // Modelo mais recente
                language: 'pt-BR',      // Português brasileiro
                smart_format: true,     // Formatação inteligente
            }

            // 4. Transcrever áudio
            const {result, error} = await deepgram.listen.prerecorded.transcribeFile(audioBuffer, config)

            if (error) {
                throw new Error("Erro na transcrição")
            }

            // 5. Retornar texto transcrito
            return result.results.channels[0].alternatives[0].transcript

        } catch (err) {
            // Tentar próxima chave de API
            continue
        }
    }

    throw new Error("Todas as APIs de transcrição falharam")
}
```

---

## 🎬 Comando .audio - Extrair Áudio de Vídeo

### **Funcionalidade Principal**
Extrai áudio de vídeo enviado pelo usuário.

### **Sintaxe:**
```
.audio [enviar vídeo]
```

### **Passo a Passo Detalhado:**

#### **Passo 1: Validação**
```typescript
// Verificar se há vídeo na mensagem
let messageData = {
    type: (message.isQuoted) ? message.quotedMessage?.type : message.type,
    message: (message.isQuoted) ? message.quotedMessage?.wa_message : message.wa_message
}

if (messageData.type != "videoMessage") {
    throw new Error("Comando deve ser usado com vídeo.")
}
```

#### **Passo 2: Download e Extração**
```typescript
// Baixar vídeo
const videoBuffer = await downloadMediaMessage(messageData.wa_message, "buffer", {})

// Extrair áudio
const audioBuffer = await extractAudioFromVideo('buffer', videoBuffer)

// Enviar áudio
await waUtil.replyFileFromBuffer(client, message.chat_id, 'audioMessage', 
    audioBuffer, '', message.wa_message, {
        expiration: message.expiration, 
        mimetype: 'audio/mpeg'
    })
```

### **Processo de Extração de Áudio:**
```typescript
// src/utils/convert.util.ts
export async function extractAudioFromVideo(sourceType: "file"|"buffer"|"url", video: Buffer | string): Promise<Buffer> {
    const inputVideoPath = getTempPath('mp4')
    const outputAudioPath = getTempPath('mp3')

    // 1. Preparar arquivo de entrada
    if (sourceType == 'buffer') {
        fs.writeFileSync(inputVideoPath, video as Buffer)
    } else if (sourceType == 'url') {
        const {data: response} = await axios.get(video as string, {responseType: 'arraybuffer'})
        fs.writeFileSync(inputVideoPath, Buffer.from(response))
    }

    // 2. Extrair áudio com FFmpeg
    await new Promise<void>((resolve, reject) => {
        ffmpeg(inputVideoPath)
        .noVideo()                           // Remover vídeo
        .audioCodec('libmp3lame')           // Codec MP3
        .audioBitrate('192k')               // Qualidade alta
        .format('mp3')                      // Formato MP3
        .save(outputAudioPath)
        .on('end', () => resolve())
        .on('error', (err) => reject(err))
    })

    // 3. Ler áudio extraído
    const audioBuffer = fs.readFileSync(outputAudioPath)
    
    // 4. Limpar arquivos temporários
    fs.unlinkSync(inputVideoPath)
    fs.unlinkSync(outputAudioPath)

    return audioBuffer
}
```

---

## 🏗️ Arquitetura Técnica

### **1. Sistema de Download YouTube**

```typescript
// Fluxo completo de download
YouTube Search/URL → Video Info → Format Selection → URL Download → MP3 Conversion
```

### **2. Conversão MP4→MP3**

```typescript
// src/utils/convert.util.ts
export async function convertMp4ToMp3(sourceType: 'buffer' | 'url', video: Buffer | string) {
    // 1. Preparar arquivo temporário
    const inputVideoPath = getTempPath('mp4')
    const outputAudioPath = getTempPath('mp3')

    if (sourceType == 'url') {
        // Download da URL
        const {data: response} = await axios.get(video as string, {responseType: 'arraybuffer'})
        fs.writeFileSync(inputVideoPath, Buffer.from(response))
    } else {
        // Usar buffer direto
        fs.writeFileSync(inputVideoPath, video as Buffer)
    }

    // 2. Conversão com FFmpeg
    await new Promise<void>((resolve, reject) => {
        ffmpeg(inputVideoPath)
        .outputOptions([
            '-vn',                    // Sem vídeo
            '-codec:a libmp3lame',    // Codec MP3
            '-q:a 3'                  // Qualidade alta
        ])
        .save(outputAudioPath)
        .on('end', () => resolve())
        .on('error', (err) => reject(err))
    })

    // 3. Retornar áudio
    const audioBuffer = fs.readFileSync(outputAudioPath)
    
    // 4. Limpeza
    fs.unlinkSync(inputVideoPath)
    fs.unlinkSync(outputAudioPath)

    return audioBuffer
}
```

### **3. Sistema de Fallback para APIs**

```typescript
// Tentativa múltipla de APIs
for (let apiKey of apiKeys) {
    try {
        const result = await apiCall(apiKey)
        return result
    } catch (err) {
        // Tentar próxima API
        continue
    }
}
throw new Error("Todas as APIs falharam")
```

---

## 🔌 APIs e Serviços

### **1. YouTube Download**
- **Biblioteca:** `@distube/ytdl-core`
- **Função:** Download de vídeos/áudios
- **Limitações:** 6 minutos máximo
- **Qualidade:** Melhor formato disponível

### **2. Reconhecimento Musical**
- **API:** ACRCloud
- **Função:** Identificar música por áudio
- **Formato:** MP3, WAV, M4A
- **Limite:** Múltiplas chaves para fallback

### **3. Transcrição de Áudio**
- **API:** Deepgram
- **Modelo:** nova-2
- **Idioma:** pt-BR
- **Limite:** 5 minutos máximo

### **4. Processamento de Áudio**
- **Biblioteca:** FFmpeg
- **Codecs:** libmp3lame, libx264
- **Formato:** MP3, MP4
- **Qualidade:** Alta

---

## 🔄 Processo de Conversão

### **1. Download de URL**
```typescript
// Baixar vídeo do YouTube
const {data: videoResponse} = await axios.get(videoUrl, {
    responseType: 'arraybuffer'
})
const videoBuffer = Buffer.from(videoResponse)
```

### **2. Conversão FFmpeg**
```typescript
// Configurações otimizadas
const ffmpegOptions = [
    '-vn',                    // Remover vídeo
    '-codec:a libmp3lame',    // Codec MP3
    '-q:a 3',                 // Qualidade alta
    '-ar 44100',              // Sample rate
    '-ac 2'                   // Estéreo
]

ffmpeg(inputPath)
.outputOptions(ffmpegOptions)
.save(outputPath)
```

### **3. Limpeza de Arquivos**
```typescript
// Remover arquivos temporários
fs.unlinkSync(inputVideoPath)
fs.unlinkSync(outputAudioPath)
```

---

## 📝 Exemplos Práticos

### **Exemplo 1: Download de Música**
```
Usuário: .play Imagine Dragons - Thunder
Bot: [AGUARDE] 🎧 Sua música está sendo baixada e processada.
     *Título*: Thunder
     *Duração*: 3:07
Bot: [Envia áudio MP3]
```

### **Exemplo 2: Reconhecimento de Música**
```
Usuário: [Envia áudio de 30 segundos]
Usuário: .qualmusica
Bot: [AGUARDE] 🎵 Analisando o áudio para identificar a música...
Bot: 🎵 *MÚSICA IDENTIFICADA*
     *🎤 Artista(s)*: Ed Sheeran
     *🎶 Título*: Shape of You
     *💿 Álbum*: ÷ (Divide)
     *⏱️ Duração*: 3:53
     *📅 Lançamento*: 06/01/2017
     *🏢 Gravadora*: Atlantic Records
```

### **Exemplo 3: Transcrição de Áudio**
```
Usuário: [Responde a áudio de 2 minutos]
Usuário: .ouvir
Bot: 🎤 *TRANSCRIÇÃO*
     Olá pessoal, hoje vou falar sobre programação...
```

### **Exemplo 4: Extrair Áudio de Vídeo**
```
Usuário: [Envia vídeo de 4 minutos]
Usuário: .audio
Bot: [Envia áudio extraído do vídeo]
```

### **Exemplo 5: Erro - Vídeo Muito Longo**
```
Usuário: .play vídeo de 10 minutos
Bot: O vídeo deve ter no máximo 6 minutos
```

### **Exemplo 6: Erro - Live**
```
Usuário: .play live stream
Bot: Esse vídeo não pode ser convertido em áudio, lives não são aceitas.
```

---

## 🔧 Troubleshooting

### **Problemas Comuns e Soluções**

#### **1. "Nenhum áudio foi encontrado"**
```
Problema: Busca no YouTube não retornou resultados
Solução: 
- Verificar se o nome da música está correto
- Tentar com artista + música
- Usar URL direta do YouTube
```

#### **2. "O vídeo deve ter no máximo 6 minutos"**
```
Problema: Vídeo muito longo
Solução: 
- Usar vídeos mais curtos
- Usar .yt para baixar vídeo completo
- Extrair trecho com .audio
```

#### **3. "Não foi possível identificar a música"**
```
Problema: ACRCloud não reconheceu o áudio
Solução:
- Usar áudio mais limpo
- Aumentar duração do áudio (10+ segundos)
- Verificar se há música no áudio
```

#### **4. "Erro de transcrição"**
```
Problema: Deepgram falhou na transcrição
Solução:
- Verificar qualidade do áudio
- Usar áudio mais claro
- Verificar se há fala no áudio
```

#### **5. "Timeout no download"**
```
Problema: Download muito lento
Solução:
- Verificar conexão com internet
- Tentar novamente
- Usar vídeos menores
```

### **Configurações Recomendadas:**

#### **Para Melhor Qualidade:**
- ✅ **Vídeos:** Máximo 6 minutos
- ✅ **Áudio:** Qualidade alta (libmp3lame)
- ✅ **Transcrição:** Áudio claro, sem ruído
- ✅ **Reconhecimento:** 10+ segundos de música

#### **Para Melhor Performance:**
- ✅ **Vídeos curtos** (2-4 minutos) processam mais rápido
- ✅ **Áudio limpo** melhora reconhecimento
- ✅ **Conexão estável** para downloads
- ✅ **Evitar múltiplos comandos** simultâneos

---

## 🚀 Conclusão

O sistema de download de música do bot é **completo e avançado**:

### **Funcionalidades Principais:**
- ✅ **Download automático** do YouTube
- ✅ **Conversão MP4→MP3** com FFmpeg
- ✅ **Reconhecimento musical** com IA
- ✅ **Transcrição de áudio** com Deepgram
- ✅ **Extração de áudio** de vídeos
- ✅ **Limites de segurança** (6 minutos)
- ✅ **Qualidade alta** (libmp3lame)

### **APIs Integradas:**
- ✅ **YouTube** - Download de vídeos
- ✅ **ACRCloud** - Reconhecimento musical
- ✅ **Deepgram** - Transcrição de áudio
- ✅ **FFmpeg** - Processamento de mídia

### **Vantagens:**
- ✅ **Facilidade de uso** - Comandos simples
- ✅ **Qualidade profissional** - FFmpeg otimizado
- ✅ **IA avançada** - Reconhecimento e transcrição
- ✅ **Fallback robusto** - Múltiplas APIs
- ✅ **Limites seguros** - Evita abuso

O sistema garante **downloads de música de alta qualidade** com **reconhecimento inteligente** e **processamento otimizado**!
