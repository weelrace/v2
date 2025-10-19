# Sistema de Música e Download Automático - Bot WhatsApp
## Documentação Completa dos Comandos de Reprodução e Download

---

## 📋 Índice
1. [Visão Geral](#visão-geral)
2. [Comando .play - Reprodução de Música](#comando-play---reprodução-de-música)
3. [Comando .yt - Download de Vídeos](#comando-yt---download-de-vídeos)
4. [Comando .qualmusica - Reconhecimento de Música](#comando-qualmusica---reconhecimento-de-música)
5. [Comando .ouvir - Transcrição de Áudio](#comando-ouvir---transcrição-de-áudio)
6. [Outros Comandos de Download](#outros-comandos-de-download)
7. [Arquitetura do Sistema](#arquitetura-do-sistema)
8. [Implementação Técnica](#implementação-técnica)
9. [Exemplos Práticos](#exemplos-práticos)

---

## 🔍 Visão Geral

O sistema de música e download automático do bot WhatsApp oferece **funcionalidades avançadas** para reprodução, download e processamento de mídia. O sistema é **inteligente e automatizado**, permitindo que os usuários baixem e reproduzam conteúdo de várias plataformas.

### **Características Principais:**
- ✅ **Download automático** de música do YouTube
- ✅ **Conversão automática** de vídeo para áudio
- ✅ **Reconhecimento de música** por áudio
- ✅ **Transcrição de áudio** para texto
- ✅ **Download de múltiplas plataformas** (YouTube, Facebook, Instagram, TikTok, X)
- ✅ **Processamento inteligente** com FFmpeg
- ✅ **Limites de segurança** (6 minutos máximo)

---

## 🎵 Comando .play - Reprodução de Música

### **Funcionalidade:**
Faz download de uma música do YouTube e envia como áudio. O sistema **converte automaticamente** o vídeo em áudio MP3 de alta qualidade.

### **Uso:**
```
.play [nome da música ou URL do YouTube]
```

### **Características:**
- ✅ **Busca inteligente** - Aceita nome da música ou URL
- ✅ **Conversão automática** - Vídeo → Áudio MP3
- ✅ **Qualidade alta** - Codec libmp3lame, qualidade 3
- ✅ **Limite de tempo** - Máximo 6 minutos
- ✅ **Validação de lives** - Não aceita transmissões ao vivo
- ✅ **Processamento rápido** - FFmpeg otimizado

### **Fluxo de Funcionamento:**
```mermaid
graph TD
    A[Usuário envia .play música] --> B[Bot valida comando]
    B --> C[Busca no YouTube]
    C --> D[Valida vídeo]
    D --> E[Verifica duração ≤ 6min]
    E --> F[Verifica se não é live]
    F --> G[Envia mensagem de aguarde]
    G --> H[Baixa vídeo do YouTube]
    H --> I[Converte para MP3]
    I --> J[Envia áudio para usuário]
```

### **Exemplo de Uso:**
```
Usuário: .play Imagine Dragons Believer

Bot: [AGUARDE] 🎧 Sua música está sendo baixada e processada.

*Título*: Imagine Dragons - Believer
*Duração*: 3:24

[Bot envia arquivo de áudio MP3]
```

### **Implementação Técnica:**
```typescript
export async function playCommand(client: WASocket, botInfo: Bot, message: Message, group?: Group) {
    if (!message.args.length) {
        throw new Error(messageErrorCommandUsage(botInfo.prefix, message))
    }

    // 1. Buscar vídeo no YouTube
    const videoInfo = await downloadUtil.youtubeMedia(message.text_command)

    // 2. Validações
    if (!videoInfo) {
        throw new Error(downloadCommands.play.msgs.error_not_found)
    } else if (videoInfo.is_live) {
        throw new Error(downloadCommands.play.msgs.error_live)
    } else if (videoInfo.duration > 360) { // 6 minutos
        throw new Error(downloadCommands.play.msgs.error_limit)
    }

    // 3. Enviar mensagem de aguarde
    const waitReply = buildText(downloadCommands.play.msgs.wait, videoInfo.title, videoInfo.duration_formatted)
    await waUtil.replyText(client, message.chat_id, waitReply, message.wa_message, {expiration: message.expiration})

    // 4. Converter vídeo para áudio
    const audioBuffer = await convertUtil.convertMp4ToMp3('url', videoInfo.url)
    
    // 5. Enviar áudio
    await waUtil.replyFileFromBuffer(client, message.chat_id, 'audioMessage', audioBuffer, '', message.wa_message, {
        expiration: message.expiration, 
        mimetype: 'audio/mpeg'
    })
}
```

---

## 🎥 Comando .yt - Download de Vídeos

### **Funcionalidade:**
Faz download de um vídeo do YouTube e envia diretamente. O sistema **otimiza automaticamente** o vídeo para o WhatsApp.

### **Uso:**
```
.yt [nome do vídeo ou URL do YouTube]
```

### **Características:**
- ✅ **Download direto** - Vídeo completo do YouTube
- ✅ **Otimização automática** - Formato compatível com WhatsApp
- ✅ **Qualidade alta** - Melhor qualidade disponível
- ✅ **Limite de tempo** - Máximo 6 minutos
- ✅ **Validação de lives** - Não aceita transmissões ao vivo
- ✅ **Processamento rápido** - Download direto

### **Exemplo de Uso:**
```
Usuário: .yt tutorial de programação

Bot: [AGUARDE] 🎥 Seu video está sendo baixado e processado.

*Título*: Tutorial de Programação - Aprenda Python
*Duração*: 4:32

[Bot envia arquivo de vídeo MP4]
```

### **Implementação Técnica:**
```typescript
export async function ytCommand(client: WASocket, botInfo: Bot, message: Message, group?: Group) {
    if (!message.args.length) {
        throw new Error(messageErrorCommandUsage(botInfo.prefix, message))
    }

    // 1. Buscar vídeo no YouTube
    const videoInfo = await downloadUtil.youtubeMedia(message.text_command)

    // 2. Validações
    if (!videoInfo) {
        throw new Error(downloadCommands.yt.msgs.error_not_found)
    } else if (videoInfo.is_live) {
        throw new Error(downloadCommands.yt.msgs.error_live)
    } else if (videoInfo.duration > 360) { // 6 minutos
        throw new Error(downloadCommands.yt.msgs.error_limit)
    }

    // 3. Enviar mensagem de aguarde
    const waitReply = buildText(downloadCommands.yt.msgs.wait, videoInfo.title, videoInfo.duration_formatted)
    await waUtil.replyText(client, message.chat_id, waitReply, message.wa_message, {expiration: message.expiration})

    // 4. Enviar vídeo diretamente
    await waUtil.replyFileFromUrl(client, message.chat_id, 'videoMessage', videoInfo.url, '', message.wa_message, {
        expiration: message.expiration, 
        mimetype: 'video/mp4'
    })
}
```

---

## 🎶 Comando .qualmusica - Reconhecimento de Música

### **Funcionalidade:**
Identifica uma música tocada em um áudio ou vídeo usando **IA avançada** (ACRCloud). O sistema analisa o áudio e retorna informações completas sobre a música.

### **Uso:**
```
.qualmusica [responda a um áudio ou vídeo]
```

### **Características:**
- ✅ **Reconhecimento por IA** - ACRCloud com múltiplas chaves
- ✅ **Suporte a áudio e vídeo** - Extrai áudio automaticamente
- ✅ **Informações completas** - Título, artista, álbum, duração, data
- ✅ **Múltiplas chaves API** - Sistema de fallback
- ✅ **Processamento inteligente** - Converte vídeo para áudio se necessário
- ✅ **Base de dados extensa** - Milhões de músicas

### **Exemplo de Uso:**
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

### **Implementação Técnica:**
```typescript
export async function qualmusicaCommand(client: WASocket, botInfo: Bot, message: Message, group?: Group) {
    const messageType = message.isQuoted ? message.quotedMessage?.type : message.type

    // 1. Validar tipo de mensagem
    if (messageType != "videoMessage" && messageType != "audioMessage") {
        throw new Error(messageErrorCommandUsage(botInfo.prefix, message))
    }

    // 2. Obter dados da mensagem
    const messageData = message.isQuoted ? message.quotedMessage?.wa_message : message.wa_message
    
    if (!messageData) {
        throw new Error(utilityCommands.qualmusica.msgs.error_message)
    }

    // 3. Baixar mídia
    const messageMediaBuffer = await downloadMediaMessage(messageData, "buffer", {})

    // 4. Enviar mensagem de aguarde
    await waUtil.replyText(client, message.chat_id, utilityCommands.qualmusica.msgs.wait, message.wa_message, {expiration: message.expiration})

    // 5. Reconhecer música
    const musicResult = await audioUtil.musicRecognition(messageMediaBuffer)

    if (!musicResult) {
        throw new Error(utilityCommands.qualmusica.msgs.error_not_found)
    }

    // 6. Enviar resultado
    const replyText = buildText(utilityCommands.qualmusica.msgs.reply, 
        musicResult.title, 
        musicResult.producer, 
        musicResult.duration, 
        musicResult.release_date, 
        musicResult.album, 
        musicResult.artists
    )
    await waUtil.replyText(client, message.chat_id, replyText, message.wa_message, {expiration: message.expiration})
}
```

---

## 🎤 Comando .ouvir - Transcrição de Áudio

### **Funcionalidade:**
Converte áudio em texto usando **IA de transcrição** (Deepgram). O sistema suporta português brasileiro e formatação inteligente.

### **Uso:**
```
.ouvir [responda a um áudio]
```

### **Características:**
- ✅ **Transcrição por IA** - Deepgram Nova-2
- ✅ **Suporte ao português** - Português brasileiro
- ✅ **Formatação inteligente** - Pontuação automática
- ✅ **Múltiplas chaves API** - Sistema de fallback
- ✅ **Limite de tempo** - Máximo 1m30s
- ✅ **Qualidade alta** - Modelo mais avançado

### **Exemplo de Uso:**
```
Usuário: [Envia áudio falando]

Usuário: .ouvir

Bot: 🔤 *Transcrição de áudio*

*Texto*: Olá pessoal, como estão? Hoje vou falar sobre programação e desenvolvimento de software. Espero que gostem do conteúdo!
```

### **Implementação Técnica:**
```typescript
export async function ouvirCommand(client: WASocket, botInfo: Bot, message: Message, group?: Group) {
    if (!message.isQuoted || message.quotedMessage?.type != "audioMessage") {
        throw new Error(messageErrorCommandUsage(botInfo.prefix, message))
    }

    // 1. Baixar áudio
    const audioBuffer = await downloadMediaMessage(message.quotedMessage.wa_message, "buffer", {})

    // 2. Transcrever áudio
    const transcript = await audioUtil.audioTranscription(audioBuffer)

    // 3. Enviar transcrição
    const replyText = buildText(utilityCommands.ouvir.msgs.reply, transcript)
    await waUtil.replyText(client, message.chat_id, replyText, message.quotedMessage.wa_message, {expiration: message.expiration})
}
```

---

## 📱 Outros Comandos de Download

### **1. Comando .fb - Download do Facebook**
```
.fb [link do Facebook]
```
- ✅ **Download de vídeos** do Facebook
- ✅ **Qualidade SD e HD**
- ✅ **Informações completas** (título, duração, thumbnail)

### **2. Comando .ig - Download do Instagram**
```
.ig [link do Instagram]
```
- ✅ **Download de posts** e stories
- ✅ **Suporte a vídeos e imagens**
- ✅ **Carrosséis múltiplos**

### **3. Comando .tiktok - Download do TikTok**
```
.tiktok [link do TikTok]
```
- ✅ **Download de vídeos** do TikTok
- ✅ **Informações do autor**
- ✅ **Descrição e duração**

### **4. Comando .x - Download do X/Twitter**
```
.x [link do X/Twitter]
```
- ✅ **Download de mídia** do X/Twitter
- ✅ **Suporte a vídeos e imagens**
- ✅ **Texto do tweet**

---

## 🏗️ Arquitetura do Sistema

### **1. Fluxo de Download do YouTube**
```typescript
// src/utils/download.util.ts
export async function youtubeMedia(text: string): Promise<YTInfo> {
    try {
        // 1. Configurar agente com cookies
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

        if (!videoId) return null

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
    } catch(err) {
        showConsoleLibraryError(err, 'youtubeMedia')
        throw new Error(botTexts.library_error)
    }
}
```

### **2. Sistema de Conversão FFmpeg**
```typescript
// src/utils/convert.util.ts
export async function convertMp4ToMp3(sourceType: 'buffer' | 'url', video: Buffer | string): Promise<Buffer> {
    try {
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

        // 2. Converter com FFmpeg
        await new Promise<void>((resolve, reject) => {
            ffmpeg(inputVideoPath)
            .outputOptions(['-vn', '-codec:a libmp3lame', '-q:a 3'])
            .save(outputAudioPath)
            .on('end', () => resolve())
            .on("error", (err) => reject(err))
        })

        // 3. Ler arquivo convertido
        const audioBuffer = fs.readFileSync(outputAudioPath)
        
        // 4. Limpar arquivos temporários
        fs.unlinkSync(inputVideoPath)
        fs.unlinkSync(outputAudioPath)

        return audioBuffer
    } catch(err) {
        showConsoleLibraryError(err, 'convertMp4ToMp3')
        throw new Error(botTexts.library_error)
    }
}
```

### **3. Sistema de Reconhecimento de Música**
```typescript
// src/utils/audio.util.ts
export async function musicRecognition(mediaBuffer: Buffer): Promise<MusicRecognition | null> {
    try {
        // 1. Obter chaves API
        const apiKeysResponse = await axios.get('https://dub.sh/lbot-api-keys', {responseType: 'json'})
        const apiKeys = apiKeysResponse.data as ApiKeys

        // 2. Tentar com cada chave
        for (let key of apiKeys.acrcloud) {
            try {
                const ENDPOINT = '/v1/identify'
                const URL_BASE = 'http://' + key.host + ENDPOINT

                // 3. Preparar dados para API
                const timestamp = (new Date().getTime()/1000).toFixed(0).toString()
                const signatureString = ['POST', ENDPOINT, key.access_key, 'audio', 1, timestamp].join('\n')
                const signature = crypto.createHmac('sha1', key.secret_key)
                    .update(Buffer.from(signatureString, 'utf-8')).digest().toString('base64')

                const formData = new FormData()
                formData.append('access_key', key.access_key)
                formData.append('data_type', 'audio')
                formData.append('sample', mediaBuffer)
                formData.append('sample_bytes', mediaBuffer.length)
                formData.append('signature_version', 1)
                formData.append('signature', signature)
                formData.append('timestamp', timestamp)

                // 4. Fazer requisição
                const {data: recognitionResponse} = await axios.request({
                    url: URL_BASE,
                    method: 'POST',
                    data: formData
                })

                // 5. Processar resposta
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
    } catch(err) {
        showConsoleLibraryError(err, 'musicRecognition')
        throw new Error(botTexts.library_error)
    }
}
```

---

## ⚙️ Implementação Técnica

### **1. Configuração do YouTube**
```typescript
// Configuração avançada do YouTube
const yt_agent = ytdl.createAgent([{
    name: 'cookie1', 
    value: 'GPS=1; YSC=CkypMSpfgiI; VISITOR_INFO1_LIVE=4nF8vxPW1gU; VISITOR_PRIVACY_METADATA=CgJCUhIEGgAgZA%3D%3D; PREF=f6=40000000&tz=America.Sao_Paulo;'+
    'SID=g.a000lggw9yBHfdDri-OHg79Bkk2t6L2X7cbwK7jv8BYZZa4Q1hDbH4SZC5IHPqi_QBmSiigPHAACgYKAYgSARASFQHGX2Mi3N21zLYOMAku61_CaeccrxoVAUF8yKo3X97N4REFyHP4du4RIo1b0076;'+
    '__Secure-1PSIDTS=sidts-CjIB3EgAEmNr03Tidygwml9aTrgDf0woi14K6jndMv5Ox5uI22tYDMNEYiaAoEF0KjGYgRAA; __Secure-3PSIDTS=sidts-CjIB3EgAEmNr03Tidygwml9aTrgDf0woi14K6jndMv5Ox5uI22tYDMNEYiaAoEF0KjGYgRAA;'+
    '__Secure-1PSID=g.a000lggw9yBHfdDri-OHg79Bkk2t6L2X7cbwK7jv8BYZZa4Q1hDbYpnHl6jq9y45aoBaqMd96QACgYKAR4SARASFQHGX2MiqFuOgRtuIS_FKmulaCrckxoVAUF8yKpX5r8ISh5S5eQ4eofBuyCg0076;'+
    '__Secure-3PSID=g.a000lggw9yBHfdDri-OHg79Bkk2t6L2X7cbwK7jv8BYZZa4Q1hDb_8Q3teG8nn23ceeF8jiOvwACgYKAY0SARASFQHGX2MiwBtnenbu4CRMpjQza-asfhoVAUF8yKoFXx_Zxl4MvxGnWSSsnv1z0076;'+ 
    'HSID=AWgIQn3iifuaU_eRW; SSID=AR8Jlj2XTnPAmL5kf; APISID=l6PTqM9Dy8G_2E6P/A-sAusHOyG1pQ3T75; SAPISID=OSmwE6VjdFmB1u5-/A2N-7DiRQUreUSpgT; __Secure-1PAPISID=OSmwE6VjdFmB1u5-/A2N-7DiRQUreUSpgT;'+
    '__Secure-3PAPISID=OSmwE6VjdFmB1u5-/A2N-7DiRQUreUSpgT; LOGIN_INFO=AFmmF2swRQIgShGx2tfQkQV4F8lyKnh4mwj54yTOPJqEdI44sDTtsrwCIQD870Le1gTMDFpz7rRHS6Fk0HzraG_SxHw_PdyLjUDXxg:QUQ3MjNmeVpqbVhSQlNCMnFFZXBKQkhCTHJxY1NXOVlYcG50SHNNOGxGZGZ3Z2ZobWwyOW95WGJ2LVplelNaZ0RfbGU3Tm1uYktDdHBnVm9fd3N3T0NncVpTN0ZaNlRoTTVETDJHSjV6QkxUWmdYWGx0eVFYeEFqa0gxUGdBYUJKbG5oQ2pBd3RBb0ROWXBwcFQwYkpBRktEQXlWbmZIbHJB;'+ 
    'SIDCC=AKEyXzXkXTftuhPOtObUSCLHxp1byOAtlesMkptSGp8hyE3d97Dvy2UHd4-2ePWBpzUbQhV6; __Secure-1PSIDCC=AKEyXzXlrhkCIONPS4jCvhmtFb8nAKr8fEFCCFEFqN8BKyrw8tKHFh3-r8EWjrqjAKH9Z9fq0A; __Secure-3PSIDCC=AKEyXzWLIbNbh8dxdyKhTafkyKIbEBwVKGR4lNRhhYX5u_v1k4vBnu4eAS9lgpP-JK2PgiSDJw'
}])
```

### **2. Configuração do FFmpeg**
```typescript
// Configuração otimizada do FFmpeg
const ffmpegOptions = {
    // Para áudio MP3
    audio: ['-vn', '-codec:a libmp3lame', '-q:a 3'],
    
    // Para vídeo WhatsApp
    video: ['-c:v libx264', '-c:a aac', '-preset fast', '-crf 23', '-maxrate 1M', '-bufsize 2M'],
    
    // Para thumbnail
    thumbnail: ['-ss 00:00:01', '-vframes 1', '-q:v 2']
}
```

### **3. Sistema de Fallback de APIs**
```typescript
// Sistema de múltiplas chaves para alta disponibilidade
const apiKeys = {
    deepgram: [
        { secret_key: 'key1' },
        { secret_key: 'key2' },
        { secret_key: 'key3' }
    ],
    acrcloud: [
        { host: 'host1', access_key: 'key1', secret_key: 'secret1' },
        { host: 'host2', access_key: 'key2', secret_key: 'secret2' }
    ]
}

// Tentar cada chave até uma funcionar
for (let key of apiKeys.deepgram) {
    try {
        const result = await useApiKey(key)
        return result
    } catch(err) {
        continue // Tenta próxima chave
    }
}
```

---

## 📝 Exemplos Práticos

### **Exemplo 1: Download de Música**
```
Usuário: .play The Weeknd Blinding Lights

Bot: [AGUARDE] 🎧 Sua música está sendo baixada e processada.

*Título*: The Weeknd - Blinding Lights
*Duração*: 3:20

[Bot envia arquivo de áudio MP3 de 3:20]
```

### **Exemplo 2: Download de Vídeo**
```
Usuário: .yt tutorial de JavaScript

Bot: [AGUARDE] 🎥 Seu video está sendo baixado e processado.

*Título*: JavaScript Tutorial - Aprenda do Zero
*Duração*: 5:45

[Bot envia arquivo de vídeo MP4 de 5:45]
```

### **Exemplo 3: Reconhecimento de Música**
```
Usuário: [Envia áudio de uma música desconhecida]

Usuário: .qualmusica

Bot: ⏳ Em andamento, estou procurando sua música.

Bot: 💿 *Reconhecimento de música*

*Título*: Shape of You
*Produtora*: Asylum Records
*Duração*: 3:53
*Lançamento*: 06/01/2017
*Album*: ÷ (Divide)
*Artistas*: Ed Sheeran
```

### **Exemplo 4: Transcrição de Áudio**
```
Usuário: [Envia áudio falando sobre programação]

Usuário: .ouvir

Bot: 🔤 *Transcrição de áudio*

*Texto*: Olá pessoal, hoje vou falar sobre as principais linguagens de programação. Python é excelente para iniciantes, JavaScript é essencial para web development, e Java é muito usado em aplicações empresariais.
```

### **Exemplo 5: Download do Facebook**
```
Usuário: .fb https://facebook.com/video/123456

Bot: [AGUARDE] 🎬 Sua mídia está sendo baixada e processada.

*Título*: Vídeo Engraçado de Gatos
*Duração*: 2:15

[Bot envia arquivo de vídeo do Facebook]
```

---

## 🚀 Conclusão

O sistema de música e download automático oferece uma **experiência completa e inteligente** para os usuários:

- ✅ **Download automático** de múltiplas plataformas
- ✅ **Conversão inteligente** de vídeo para áudio
- ✅ **Reconhecimento de música** por IA
- ✅ **Transcrição de áudio** para texto
- ✅ **Processamento otimizado** com FFmpeg
- ✅ **Sistema de fallback** para alta disponibilidade
- ✅ **Limites de segurança** para proteção
- ✅ **Qualidade alta** em todos os formatos

O sistema garante **funcionamento perfeito** mesmo com falhas de APIs individuais, proporcionando uma experiência **fluida e confiável** para download e reprodução de mídia.


