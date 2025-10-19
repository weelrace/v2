# 🎵 Guia Completo do Sistema de Música e Download - Bot WhatsApp

## 📋 Índice
1. [Visão Geral](#visão-geral)
2. [Comandos de Música](#comandos-de-música)
3. [Comandos de Download de Plataformas](#comandos-de-download-de-plataformas)
4. [Comandos de Áudio e Reconhecimento](#comandos-de-áudio-e-reconhecimento)
5. [Arquitetura Técnica](#arquitetura-técnica)
6. [APIs e Dependências](#apis-e-dependências)
7. [Configuração e Instalação](#configuração-e-instalação)
8. [Exemplos Práticos](#exemplos-práticos)
9. [Troubleshooting](#troubleshooting)

---

## 🔍 Visão Geral

O sistema de música e download do bot WhatsApp oferece **funcionalidades avançadas** para reprodução, download e processamento de mídia de múltiplas plataformas. O sistema é **inteligente, automatizado e otimizado** para o WhatsApp.

### **Características Principais:**
- ✅ **Download automático** de música do YouTube com conversão MP3
- ✅ **Download de vídeos** de múltiplas plataformas (YouTube, Facebook, Instagram, TikTok, X/Twitter)
- ✅ **Reconhecimento de música** por IA (ACRCloud)
- ✅ **Transcrição de áudio** para texto (Deepgram)
- ✅ **Conversão de mídia** com FFmpeg otimizado
- ✅ **Sistema de fallback** para APIs
- ✅ **Limites de segurança** (6 minutos máximo)
- ✅ **Qualidade alta** em todos os formatos

---

## 🎵 Comandos de Música

### **1. Comando .play - Download e Conversão de Música**

**Funcionalidade:** Faz download de uma música do YouTube e converte automaticamente para áudio MP3.

**Uso:**
```
.play [nome da música ou URL do YouTube]
```

**Características:**
- ✅ **Busca inteligente** - Aceita nome da música ou URL do YouTube
- ✅ **Conversão automática** - Vídeo → Áudio MP3 de alta qualidade
- ✅ **Codec otimizado** - libmp3lame com qualidade 3
- ✅ **Limite de tempo** - Máximo 6 minutos (360 segundos)
- ✅ **Validação de lives** - Não aceita transmissões ao vivo
- ✅ **Processamento rápido** - FFmpeg otimizado

**Fluxo Técnico:**
1. **Busca no YouTube** - Usa `ytdl-core` com cookies para bypass
2. **Validação** - Verifica duração, se é live, se existe
3. **Download** - Baixa vídeo em melhor qualidade disponível
4. **Conversão** - FFmpeg converte MP4 → MP3
5. **Envio** - Envia áudio MP3 para o WhatsApp

**Exemplo:**
```
Usuário: .play Imagine Dragons Believer

Bot: [AGUARDE] 🎧 Sua música está sendo baixada e processada.
*Título*: Imagine Dragons - Believer
*Duração*: 3:24

[Bot envia arquivo de áudio MP3]
```

### **2. Comando .yt - Download de Vídeos do YouTube**

**Funcionalidade:** Faz download direto de vídeos do YouTube.

**Uso:**
```
.yt [nome do vídeo ou URL do YouTube]
```

**Características:**
- ✅ **Download direto** - Vídeo completo sem conversão
- ✅ **Qualidade alta** - Melhor qualidade disponível
- ✅ **Formato otimizado** - Compatível com WhatsApp
- ✅ **Limite de tempo** - Máximo 6 minutos
- ✅ **Validação de lives** - Não aceita transmissões ao vivo

**Exemplo:**
```
Usuário: .yt tutorial de programação

Bot: [AGUARDE] 🎥 Seu video está sendo baixado e processado.
*Título*: JavaScript Tutorial - Aprenda do Zero
*Duração*: 5:45

[Bot envia arquivo de vídeo MP4]
```

---

## 📱 Comandos de Download de Plataformas

### **1. Comando .fb - Download do Facebook**

**Funcionalidade:** Download de vídeos do Facebook com múltiplas qualidades.

**Uso:**
```
.fb [link do Facebook]
```

**Características:**
- ✅ **Qualidade SD e HD** - Múltiplas opções de qualidade
- ✅ **Informações completas** - Título, duração, thumbnail
- ✅ **API robusta** - fb-downloader-scrapper
- ✅ **Limite de tempo** - Máximo 6 minutos

**Biblioteca:** `fb-downloader-scrapper`

### **2. Comando .ig - Download do Instagram**

**Funcionalidade:** Download de posts, stories e carrosséis do Instagram.

**Uso:**
```
.ig [link do Instagram]
```

**Características:**
- ✅ **Posts e Stories** - Suporte completo
- ✅ **Carrosséis múltiplos** - Múltiplas imagens/vídeos
- ✅ **Informações do autor** - Username, nome completo
- ✅ **Engajamento** - Likes, caption
- ✅ **Detecção automática** - Imagem ou vídeo

**Biblioteca:** `instagram-url-direct`

### **3. Comando .tk - Download do TikTok**

**Funcionalidade:** Download de vídeos e imagens do TikTok.

**Uso:**
```
.tk [link do TikTok]
```

**Características:**
- ✅ **Vídeos e imagens** - Suporte completo
- ✅ **Informações do autor** - Profile, nickname
- ✅ **Descrição** - Texto do post
- ✅ **Duração** - Para vídeos
- ✅ **API v1** - Versão estável

**Biblioteca:** `@tobyg74/tiktok-api-dl`

### **4. Comando .x - Download do X/Twitter**

**Funcionalidade:** Download de mídia do X/Twitter (antigo Twitter).

**Uso:**
```
.x [link do X/Twitter]
```

**Características:**
- ✅ **Mídia estendida** - Vídeos e imagens
- ✅ **Texto do tweet** - Conteúdo completo
- ✅ **API VXTwitter** - Bypass de limitações
- ✅ **Múltiplas mídias** - Suporte a carrosséis

**Implementação:** Usa `api.vxtwitter.com` para bypass

### **5. Comando .img - Busca de Imagens**

**Funcionalidade:** Busca e envia imagens do Google.

**Uso:**
```
.img [termo de busca]
```

**Características:**
- ✅ **Busca inteligente** - Google Images
- ✅ **Múltiplas imagens** - Até 5 imagens por busca
- ✅ **Aleatoriedade** - Seleção randômica
- ✅ **Limite de resultados** - Máximo 50 resultados
- ✅ **Tolerância a falhas** - Continua se alguma falhar

---

## 🎤 Comandos de Áudio e Reconhecimento

### **1. Comando .qualmusica - Reconhecimento de Música**

**Funcionalidade:** Identifica música usando IA avançada (ACRCloud).

**Uso:**
```
.qualmusica [responda a um áudio ou vídeo]
```

**Características:**
- ✅ **IA ACRCloud** - Reconhecimento por áudio
- ✅ **Múltiplas chaves** - Sistema de fallback
- ✅ **Suporte a vídeo** - Extrai áudio automaticamente
- ✅ **Informações completas** - Título, artista, álbum, duração, data
- ✅ **Base de dados extensa** - Milhões de músicas

**Fluxo Técnico:**
1. **Validação** - Verifica se é áudio ou vídeo
2. **Extração** - Se vídeo, converte para áudio
3. **Reconhecimento** - Envia para ACRCloud API
4. **Processamento** - Formata informações
5. **Resposta** - Retorna dados estruturados

**Exemplo:**
```
Usuário: [Envia áudio de uma música]

Usuário: .qualmusica

Bot: ⏳ Em andamento, estou procurando sua música.

Bot: 💿 *Reconhecimento de música*
*Título*: Believer
*Produtora*: Interscope Records
*Duração*: 3:24
*Lançamento*: 01/02/2017
*Album*: Evolve
*Artistas*: Imagine Dragons
```

### **2. Comando .ouvir - Transcrição de Áudio**

**Funcionalidade:** Converte áudio em texto usando IA (Deepgram).

**Uso:**
```
.ouvir [responda a um áudio]
```

**Características:**
- ✅ **IA Deepgram** - Modelo Nova-2 mais avançado
- ✅ **Português brasileiro** - Suporte nativo
- ✅ **Formatação inteligente** - Pontuação automática
- ✅ **Múltiplas chaves** - Sistema de fallback
- ✅ **Limite de tempo** - Máximo 1m30s

**Exemplo:**
```
Usuário: [Envia áudio falando]

Usuário: .ouvir

Bot: 🔤 *Transcrição de áudio*
*Texto*: Olá pessoal, hoje vou falar sobre programação...
```

---

## 🏗️ Arquitetura Técnica

### **1. Sistema de Download do YouTube**

```typescript
// src/utils/download.util.ts
export async function youtubeMedia(text: string): Promise<YTInfo> {
    // 1. Configurar agente com cookies para bypass
    const yt_agent = ytdl.createAgent([{
        name: 'cookie1', 
        value: 'GPS=1; YSC=CkypMSpfgiI; VISITOR_INFO1_LIVE=4nF8vxPW1gU; ...'
    }])

    // 2. Validar se é URL ou termo de busca
    const isURLValid = ytdl.validateURL(text)
    let videoId: string | undefined

    if (isURLValid) {
        videoId = ytdl.getVideoID(text)
    } else {
        const {videos} = await yts(text)
        if (videos.length) {
            videoId = videos[0].videoId
        }
    }

    // 3. Obter informações do vídeo
    const videoInfo = await ytdl.getInfo(videoId, {agent: yt_agent})
    const formats = ytdl.filterFormats(videoInfo.formats, 'videoandaudio')
    const format = ytdl.chooseFormat(formats, {quality: 'highest'})

    // 4. Retornar informações estruturadas
    return {
        id_video: videoInfo.videoDetails.videoId,
        title: videoInfo.videoDetails.title,
        description: videoInfo.videoDetails.description || '',
        duration: Number(videoInfo.videoDetails.lengthSeconds),
        channel: videoInfo.videoDetails.author.name,
        is_live: videoInfo.videoDetails.isLive,
        duration_formatted: formatSeconds(Number(videoInfo.videoDetails.lengthSeconds)),
        url: format.url
    }
}
```

### **2. Sistema de Conversão FFmpeg**

```typescript
// src/utils/convert.util.ts
export async function convertMp4ToMp3(sourceType: 'buffer' | 'url', video: Buffer | string): Promise<Buffer> {
    const inputVideoPath = getTempPath('mp4')
    const outputAudioPath = getTempPath('mp3')

    // 1. Preparar arquivo de entrada
    if (sourceType == 'buffer') {
        fs.writeFileSync(inputVideoPath, video as Buffer)
    } else if (sourceType == 'url') {
        const {data: mediaResponse} = await axios.get(video as string, {responseType: 'arraybuffer'})
        const videoBuffer = Buffer.from(mediaResponse)
        fs.writeFileSync(inputVideoPath, videoBuffer)
    }

    // 2. Converter com FFmpeg otimizado
    await new Promise<void>((resolve, reject) => {
        ffmpeg(inputVideoPath)
        .outputOptions(['-vn', '-codec:a libmp3lame', '-q:a 3'])
        .save(outputAudioPath)
        .on('end', () => resolve())
        .on("error", (err) => reject(err))
    })

    // 3. Ler arquivo convertido e limpar temporários
    const audioBuffer = fs.readFileSync(outputAudioPath)
    fs.unlinkSync(inputVideoPath)
    fs.unlinkSync(outputAudioPath)

    return audioBuffer
}
```

### **3. Sistema de Reconhecimento de Música**

```typescript
// src/utils/audio.util.ts
export async function musicRecognition(mediaBuffer: Buffer): Promise<MusicRecognition | null> {
    // 1. Obter chaves API dinâmicas
    const apiKeysResponse = await axios.get('https://dub.sh/lbot-api-keys', {responseType: 'json'})
    const apiKeys = apiKeysResponse.data as ApiKeys

    // 2. Tentar com cada chave ACRCloud
    for (let key of apiKeys.acrcloud) {
        try {
            const ENDPOINT = '/v1/identify'
            const URL_BASE = 'http://' + key.host + ENDPOINT

            // 3. Verificar tipo de arquivo
            const { mime } = await fileTypeFromBuffer(mediaBuffer) as FileTypeResult
            let audioBuffer: Buffer | undefined

            if (mime.startsWith('video')) {
                audioBuffer = await convertMp4ToMp3('buffer', mediaBuffer)
            } else {
                audioBuffer = mediaBuffer
            }

            // 4. Preparar assinatura HMAC
            const timestamp = (new Date().getTime()/1000).toFixed(0).toString()
            const signatureString = ['POST', ENDPOINT, key.access_key, 'audio', 1, timestamp].join('\n')
            const signature = crypto.createHmac('sha1', key.secret_key)
                .update(Buffer.from(signatureString, 'utf-8')).digest().toString('base64')

            // 5. Fazer requisição para ACRCloud
            const formData = new FormData()
            formData.append('access_key', key.access_key)
            formData.append('data_type', 'audio')
            formData.append('sample', audioBuffer)
            formData.append('sample_bytes', audioBuffer.length)
            formData.append('signature_version', 1)
            formData.append('signature', signature)
            formData.append('timestamp', timestamp)

            const {data: recognitionResponse} = await axios.request({
                url: URL_BASE,
                method: 'POST',
                data: formData
            })

            // 6. Processar resposta
            if (recognitionResponse.status.code == 1001) {
                return null // Música não encontrada
            }

            const musicRecognition: MusicRecognition = {
                producer: recognitionResponse.metadata.humming[0].label || "-----",
                duration: format(recognitionResponse.metadata.humming[0].duration_ms),
                release_date: arrayReleaseDate.length ? 
                    `${arrayReleaseDate[2]}/${arrayReleaseDate[1]}/${arrayReleaseDate[0]}` : '-----',
                album: recognitionResponse.metadata.humming[0].album.name,
                title: recognitionResponse.metadata.humming[0].title,
                artists: artists.toString()
            }

            return musicRecognition
        } catch(err) {
            // Tenta próxima chave
            continue
        }
    }

    throw new Error("Todas as chaves API falharam")
}
```

### **4. Sistema de Transcrição de Áudio**

```typescript
// src/utils/audio.util.ts
export async function audioTranscription(audioBuffer: Buffer): Promise<string> {
    // 1. Obter chaves Deepgram dinâmicas
    const apiKeysResponse = await axios.get('https://dub.sh/lbot-api-keys', {responseType: 'json'})
    const apiKeys = apiKeysResponse.data as ApiKeys

    // 2. Tentar com cada chave
    for (let key of apiKeys.deepgram) {
        try {
            const deepgram = createClient(key.secret_key)
            const deepgramConfig = {
                model: 'nova-2',        // Modelo mais avançado
                language: 'pt-BR',      // Português brasileiro
                smart_format: true,     // Formatação inteligente
            }

            const { result, error } = await deepgram.listen.prerecorded.transcribeFile(audioBuffer, deepgramConfig)
            
            if (error) {
                throw new Error("Erro na transcrição")
            }

            return result.results.channels[0].alternatives[0].transcript
        } catch(err) {
            // Tenta próxima chave
            continue
        }
    }

    throw new Error("Todas as chaves Deepgram falharam")
}
```

---

## 🔧 APIs e Dependências

### **Dependências Principais**

```json
{
  "dependencies": {
    "@distube/ytdl-core": "^4.16.11",           // Download YouTube
    "@deepgram/sdk": "^3.11.3",                 // Transcrição de áudio
    "@tobyg74/tiktok-api-dl": "^1.3.2",        // Download TikTok
    "fb-downloader-scrapper": "^3.0.0",         // Download Facebook
    "instagram-url-direct": "^2.0.6",           // Download Instagram
    "fluent-ffmpeg": "^2.1.3",                 // Conversão de mídia
    "yt-search": "^2.13.1",                    // Busca YouTube
    "axios": "^1.9.0",                         // Requisições HTTP
    "form-data": "^4.0.0",                     // Formulários multipart
    "file-type": "^20.1.0",                    // Detecção de tipo de arquivo
    "format-duration": "^3.0.2",               // Formatação de duração
    "node-gtts": "^2.0.2",                     // Text-to-speech
    "crypto": "node:crypto"                     // Criptografia HMAC
  },
  "optionalDependencies": {
    "@ffmpeg-installer/ffmpeg": "^1.1.0"        // FFmpeg binário
  }
}
```

### **APIs Externas**

#### **1. YouTube**
- **Biblioteca:** `@distube/ytdl-core`
- **Funcionalidade:** Download de vídeos e áudio
- **Bypass:** Cookies personalizados para evitar bloqueios
- **Qualidade:** Melhor qualidade disponível

#### **2. ACRCloud (Reconhecimento de Música)**
- **Endpoint:** `http://{host}/v1/identify`
- **Método:** POST com FormData
- **Autenticação:** HMAC-SHA1 com timestamp
- **Fallback:** Múltiplas chaves API

#### **3. Deepgram (Transcrição)**
- **Modelo:** Nova-2 (mais avançado)
- **Idioma:** Português brasileiro (pt-BR)
- **Formatação:** Smart format ativado
- **Fallback:** Múltiplas chaves API

#### **4. VXTwitter (X/Twitter)**
- **Endpoint:** `api.vxtwitter.com`
- **Funcionalidade:** Bypass de limitações do Twitter
- **Suporte:** Mídia estendida

#### **5. Sistema de Chaves Dinâmicas**
- **URL:** `https://dub.sh/lbot-api-keys`
- **Formato:** JSON com múltiplas chaves
- **Fallback:** Automático entre chaves

---

## ⚙️ Configuração e Instalação

### **1. Instalação de Dependências**

```bash
# Instalar dependências principais
yarn install

# Instalar FFmpeg (opcional, mas recomendado)
yarn add @ffmpeg-installer/ffmpeg
```

### **2. Configuração do FFmpeg**

```typescript
// Configurações otimizadas do FFmpeg
const ffmpegConfig = {
    // Para áudio MP3
    audio: {
        codec: 'libmp3lame',
        quality: 3,
        options: ['-vn', '-codec:a libmp3lame', '-q:a 3']
    },
    
    // Para vídeo WhatsApp
    video: {
        codec: 'libx264',
        preset: 'fast',
        crf: 23,
        options: [
            '-c:v libx264',
            '-profile:v baseline',
            '-level 3.0',
            '-pix_fmt yuv420p',
            '-movflags faststart',
            '-crf 23',
            '-preset fast',
            '-c:a aac',
            '-b:a 128k',
            '-ar 44100',
            '-f mp4'
        ]
    },
    
    // Para thumbnail
    thumbnail: {
        scale: '32:-1',
        frames: 1,
        options: ['-vf scale=32:-1', '-vframes 1', '-f image2']
    }
}
```

### **3. Configuração de Cookies YouTube**

```typescript
// Cookies para bypass do YouTube
const youtubeCookies = [
    'GPS=1',
    'YSC=CkypMSpfgiI',
    'VISITOR_INFO1_LIVE=4nF8vxPW1gU',
    'VISITOR_PRIVACY_METADATA=CgJCUhIEGgAgZA%3D%3D',
    'PREF=f6=40000000&tz=America.Sao_Paulo',
    // ... outros cookies de sessão
]
```

### **4. Variáveis de Ambiente**

```bash
# Não são necessárias variáveis específicas
# As chaves API são obtidas dinamicamente de:
# https://dub.sh/lbot-api-keys
```

---

## 📝 Exemplos Práticos

### **Exemplo 1: Download de Música Completo**

```
Usuário: .play The Weeknd Blinding Lights

Fluxo:
1. Bot busca "The Weeknd Blinding Lights" no YouTube
2. Encontra vídeo: "The Weeknd - Blinding Lights (Official Video)"
3. Valida: duração 3:20 (< 6min), não é live ✅
4. Envia: "🎧 Sua música está sendo baixada e processada..."
5. Baixa vídeo em melhor qualidade
6. Converte MP4 → MP3 com FFmpeg
7. Envia áudio MP3 para usuário

Resultado:
[AGUARDE] 🎧 Sua música está sendo baixada e processada.
*Título*: The Weeknd - Blinding Lights (Official Video)
*Duração*: 3:20
[Arquivo de áudio MP3 enviado]
```

### **Exemplo 2: Download de Vídeo YouTube**

```
Usuário: .yt https://youtube.com/watch?v=abc123

Fluxo:
1. Bot extrai ID do vídeo: "abc123"
2. Obtém informações via ytdl-core
3. Valida duração e se não é live
4. Envia mensagem de aguarde
5. Envia vídeo diretamente (sem conversão)

Resultado:
[AGUARDE] 🎥 Seu video está sendo baixado e processado.
*Título*: Tutorial de JavaScript - Aprenda do Zero
*Duração*: 5:45
[Arquivo de vídeo MP4 enviado]
```

### **Exemplo 3: Reconhecimento de Música**

```
Usuário: [Envia áudio de uma música desconhecida]
Usuário: .qualmusica

Fluxo:
1. Bot detecta que é áudio
2. Envia: "⏳ Em andamento, estou procurando sua música."
3. Obtém chaves ACRCloud dinâmicas
4. Gera assinatura HMAC-SHA1
5. Envia áudio para API ACRCloud
6. Processa resposta e formata dados
7. Envia informações da música

Resultado:
⏳ Em andamento, estou procurando sua música.

💿 *Reconhecimento de música*
*Título*: Shape of You
*Produtora*: Asylum Records
*Duração*: 3:53
*Lançamento*: 06/01/2017
*Album*: ÷ (Divide)
*Artistas*: Ed Sheeran
```

### **Exemplo 4: Download do Instagram**

```
Usuário: .ig https://instagram.com/p/abc123

Fluxo:
1. Bot usa instagram-url-direct
2. Obtém informações do post
3. Detecta tipo de mídia (imagem/vídeo)
4. Baixa cada mídia do carrossel
5. Envia com informações do autor

Resultado:
[AGUARDE] 📸 Sua mídia está sendo baixada e processada.
*Autor*: João Silva (@joaosilva)
*Legenda*: Foto incrível da praia! 🌊
*Curtidas*: 1,234

[Múltiplas imagens/vídeos enviados]
```

### **Exemplo 5: Transcrição de Áudio**

```
Usuário: [Envia áudio falando sobre programação]
Usuário: .ouvir

Fluxo:
1. Bot baixa áudio da mensagem
2. Obtém chaves Deepgram dinâmicas
3. Configura modelo Nova-2 para português
4. Envia áudio para Deepgram
5. Recebe transcrição formatada
6. Envia texto para usuário

Resultado:
🔤 *Transcrição de áudio*

*Texto*: Olá pessoal, hoje vou falar sobre as principais linguagens de programação. Python é excelente para iniciantes, JavaScript é essencial para web development, e Java é muito usado em aplicações empresariais. Espero que tenham gostado do conteúdo!
```

---

## 🔧 Troubleshooting

### **Problemas Comuns e Soluções**

#### **1. Erro "Música não encontrada"**
```
Causa: YouTube não encontrou o vídeo ou bloqueou a busca
Solução: 
- Tentar com nome mais específico da música
- Usar URL direta do YouTube
- Verificar se o vídeo não é privado
```

#### **2. Erro "Vídeo muito longo"**
```
Causa: Vídeo tem mais de 6 minutos
Solução:
- Usar vídeos com duração ≤ 6 minutos
- Sistema tem limite de segurança
```

#### **3. Erro "É uma transmissão ao vivo"**
```
Causa: Tentativa de baixar live do YouTube
Solução:
- Aguardar o vídeo ser processado
- Usar vídeo já finalizado
```

#### **4. Erro de conversão FFmpeg**
```
Causa: FFmpeg não instalado ou corrompido
Solução:
- Reinstalar FFmpeg: yarn add @ffmpeg-installer/ffmpeg
- Verificar permissões de arquivo
- Limpar arquivos temporários
```

#### **5. Erro de API (ACRCloud/Deepgram)**
```
Causa: Limite de API excedido ou chave inválida
Solução:
- Sistema usa múltiplas chaves automaticamente
- Aguardar reset de limites
- Verificar conexão com internet
```

#### **6. Erro de download de plataforma**
```
Causa: Link inválido ou plataforma bloqueou
Solução:
- Verificar se o link está correto
- Tentar com link mais recente
- Algumas plataformas podem bloquear bots
```

### **Logs e Debug**

```typescript
// Ativar logs detalhados
const debugMode = true

// Logs de erro são capturados em:
showConsoleLibraryError(err, 'functionName')

// Verificar status das APIs:
console.log('API Keys Status:', apiKeys)
console.log('FFmpeg Available:', ffmpeg.available)
```

### **Monitoramento de Performance**

```typescript
// Métricas importantes:
- Tempo de download YouTube: ~5-15 segundos
- Conversão MP4→MP3: ~3-8 segundos  
- Reconhecimento ACRCloud: ~2-5 segundos
- Transcrição Deepgram: ~1-3 segundos
- Download outras plataformas: ~3-10 segundos
```

---

## 🚀 Conclusão

O sistema de música e download do bot WhatsApp oferece uma **experiência completa e profissional** para download e processamento de mídia:

### **Recursos Avançados:**
- ✅ **Download automático** de 5 plataformas diferentes
- ✅ **Conversão inteligente** com FFmpeg otimizado
- ✅ **Reconhecimento de música** por IA avançada
- ✅ **Transcrição de áudio** com formatação inteligente
- ✅ **Sistema de fallback** para alta disponibilidade
- ✅ **Limites de segurança** para proteção
- ✅ **Qualidade profissional** em todos os formatos

### **Tecnologias Utilizadas:**
- **YouTube:** `@distube/ytdl-core` com bypass de cookies
- **IA Reconhecimento:** ACRCloud com múltiplas chaves
- **IA Transcrição:** Deepgram Nova-2 para português
- **Conversão:** FFmpeg com configurações otimizadas
- **Plataformas:** APIs especializadas para cada rede social

### **Vantagens do Sistema:**
1. **Automático** - Funciona sem intervenção manual
2. **Inteligente** - Detecta tipos de mídia automaticamente
3. **Robusto** - Sistema de fallback para falhas
4. **Otimizado** - Configurações específicas para WhatsApp
5. **Seguro** - Limites de tempo e validações
6. **Profissional** - Qualidade alta em todos os formatos

O sistema garante **funcionamento perfeito** mesmo com falhas de APIs individuais, proporcionando uma experiência **fluida e confiável** para download e reprodução de mídia no WhatsApp.







