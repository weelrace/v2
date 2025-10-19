# 📥 Guia Completo: Como o Bot Baixa Mídias - Bot WhatsApp

## 📋 Índice
1. [Visão Geral](#visão-geral)
2. [Função downloadMediaMessage](#função-downloadmediamessage)
3. [Tipos de Download](#tipos-de-download)
4. [Processo de Download](#processo-de-download)
5. [Exemplos Práticos](#exemplos-práticos)
6. [Download de URLs Externas](#download-de-urls-externas)
7. [Tratamento de Erros](#tratamento-de-erros)
8. [Otimizações](#otimizações)

---

## 🔍 Visão Geral

O bot possui um **sistema robusto de download de mídias** que funciona em duas frentes principais:

1. **📱 Download de Mídias do WhatsApp** - Usando `downloadMediaMessage` do Baileys
2. **🌐 Download de URLs Externas** - YouTube, Instagram, Facebook, TikTok, X/Twitter

### **Características Principais:**
- ✅ **Download nativo** do WhatsApp via Baileys
- ✅ **Suporte a múltiplos formatos** - Imagem, vídeo, áudio, sticker
- ✅ **Download de URLs externas** - YouTube, redes sociais
- ✅ **Conversão automática** - MP4→MP3, WebP→PNG
- ✅ **Buffer em memória** - Processamento rápido
- ✅ **Tratamento de erros** - Fallback e validações

---

## 📥 Função downloadMediaMessage

### **Biblioteca Base**
```typescript
import { downloadMediaMessage } from "baileys"
```

### **Assinatura da Função**
```typescript
downloadMediaMessage(
    message: WAMessage,           // Mensagem do WhatsApp
    type: "buffer" | "stream",    // Tipo de retorno
    options?: {}                  // Opções adicionais
): Promise<Buffer | Readable>
```

### **Parâmetros:**
- **`message`** - Objeto da mensagem do WhatsApp
- **`type: "buffer"`** - Retorna Buffer (mais comum)
- **`type: "stream"`** - Retorna Stream (para arquivos grandes)
- **`options`** - Configurações opcionais

### **Retorno:**
- **Buffer** - Arquivo completo em memória
- **Stream** - Fluxo de dados para processamento

---

## 🎯 Tipos de Download

### **1. 📸 Download de Imagens**
```typescript
// Exemplo: Comando de sticker
const mediaBuffer = await downloadMediaMessage(messageData.message, "buffer", {})

// Processamento
const stickerBuffer = await stickerUtil.createSticker(mediaBuffer, options)
```

### **2. 🎥 Download de Vídeos**
```typescript
// Exemplo: Comando .play (música)
const videoBuffer = await downloadMediaMessage(messageData.message, "buffer", {})

// Conversão para áudio
const audioBuffer = await convertUtil.convertMp4ToMp3('buffer', videoBuffer)
```

### **3. 🎵 Download de Áudios**
```typescript
// Exemplo: Comando .ouvir (transcrição)
const audioBuffer = await downloadMediaMessage(message.quotedMessage.wa_message, "buffer", {})

// Transcrição
const transcript = await audioUtil.audioTranscription(audioBuffer)
```

### **4. 🖼️ Download de Stickers**
```typescript
// Exemplo: Comando .simg (converter sticker)
const stickerBuffer = await downloadMediaMessage(message.quotedMessage.wa_message, "buffer", {})

// Conversão para imagem
const imageBuffer = await stickerUtil.stickerToImage(stickerBuffer)
```

---

## 🔄 Processo de Download

### **Passo 1: Validação da Mensagem**
```typescript
// Verificar se a mensagem tem mídia
if (formattedMessage.isMedia) {
    const mimetype = m.message[type].mimetype
    const url = m.message[type].url
    const file_length = m.message[type].fileLength
    
    if (!mimetype || !url || !file_length) {
        return // Mensagem inválida
    }
}
```

### **Passo 2: Extração de Metadados**
```typescript
// Obter informações da mídia
formattedMessage.media = {
    mimetype,        // Tipo MIME (image/jpeg, video/mp4, etc.)
    url,            // URL da mídia no WhatsApp
    seconds,        // Duração (para vídeos/áudios)
    file_length     // Tamanho do arquivo
}
```

### **Passo 3: Download via Baileys**
```typescript
// Download da mídia
const mediaBuffer = await downloadMediaMessage(
    messageData.message,  // Objeto da mensagem
    "buffer",            // Retornar como Buffer
    {}                   // Sem opções especiais
)

// mediaBuffer agora contém o arquivo completo
```

### **Passo 4: Processamento**
```typescript
// Exemplo: Criar sticker
const stickerBuffer = await stickerUtil.createSticker(mediaBuffer, {
    pack: botInfo.name,
    author: "Solicitado por: João",
    fps: 9,
    type: 'resize'
})

// Enviar resultado
await waUtil.sendSticker(client, chatId, stickerBuffer)
```

---

## 📝 Exemplos Práticos

### **Exemplo 1: Download de Imagem para Sticker**
```typescript
// Comando .s
export async function sCommand(client: WASocket, botInfo: Bot, message: Message, group?: Group){
    // 1. Obter dados da mensagem
    let messageData = {
        type: (message.isQuoted) ? message.quotedMessage?.type : message.type,
        message: (message.isQuoted) ? message.quotedMessage?.wa_message : message.wa_message
    }

    // 2. Validar se é imagem/vídeo
    if (messageData.type != "imageMessage" && messageData.type != "videoMessage") {
        throw new Error("Comando deve ser usado com imagem ou vídeo.")
    }
    
    // 3. BAIXAR MÍDIA
    const mediaBuffer = await downloadMediaMessage(messageData.message, "buffer", {})
    
    // 4. Processar
    const stickerBuffer = await stickerUtil.createSticker(mediaBuffer, options)
    
    // 5. Enviar
    await waUtil.sendSticker(client, message.chat_id, stickerBuffer)
}
```

### **Exemplo 2: Download de Áudio para Transcrição**
```typescript
// Comando .ouvir
export async function ouvirCommand(client: WASocket, botInfo: Bot, message: Message, group?: Group){
    // 1. Validar se é áudio
    if (!message.isQuoted || message.quotedMessage?.type != "audioMessage") {
        throw new Error("Comando deve ser usado respondendo um áudio.")
    }

    // 2. BAIXAR ÁUDIO
    const audioBuffer = await downloadMediaMessage(message.quotedMessage.wa_message, "buffer", {})
    
    // 3. Transcrever
    const transcript = await audioUtil.audioTranscription(audioBuffer)
    
    // 4. Enviar resultado
    await waUtil.replyText(client, message.chat_id, transcript, message.wa_message)
}
```

### **Exemplo 3: Download de Vídeo para Conversão**
```typescript
// Comando .audio (extrair áudio de vídeo)
export async function audioCommand(client: WASocket, botInfo: Bot, message: Message, group?: Group){
    // 1. Validar se é vídeo
    if (messageData.type != "videoMessage") {
        throw new Error("Comando deve ser usado com vídeo.")
    }

    // 2. BAIXAR VÍDEO
    const videoBuffer = await downloadMediaMessage(messageData.wa_message, "buffer", {})
    
    // 3. Converter para áudio
    const audioBuffer = await extractAudioFromVideo('buffer', videoBuffer)
    
    // 4. Enviar áudio
    await waUtil.replyFileFromBuffer(client, message.chat_id, 'audioMessage', audioBuffer, '', 
        message.wa_message, {mimetype: 'audio/mpeg'})
}
```

### **Exemplo 4: Download de Sticker para Imagem**
```typescript
// Comando .simg
export async function simgCommand(client: WASocket, botInfo: Bot, message: Message, group?: Group){
    // 1. Validar se é sticker
    if (!message.isQuoted || message.quotedMessage?.type != "stickerMessage") {
        throw new Error("Comando deve ser usado respondendo stickers.")
    }

    // 2. Corrigir URL se necessário
    if (messageQuotedData.message?.stickerMessage?.url == "https://web.whatsapp.net") {
        messageQuotedData.message.stickerMessage.url = 
            `https://mmg.whatsapp.net${messageQuotedData.message.stickerMessage.directPath}`
    }

    // 3. BAIXAR STICKER
    const stickerBuffer = await downloadMediaMessage(message.quotedMessage.wa_message, "buffer", {})
    
    // 4. Converter para imagem
    const imageBuffer = await stickerUtil.stickerToImage(stickerBuffer)
    
    // 5. Enviar imagem
    await waUtil.replyFileFromBuffer(client, message.chat_id, 'imageMessage', imageBuffer, '', 
        message.wa_message, {mimetype: 'image/png'})
}
```

---

## 🌐 Download de URLs Externas

### **1. YouTube - Download de Vídeo/Áudio**
```typescript
// src/utils/download.util.ts
export async function youtubeMedia(text: string): Promise<YTInfo> {
    // 1. Configurar agente com cookies
    const yt_agent = ytdl.createAgent([{
        name: 'cookie1', 
        value: 'GPS=1; YSC=CkypMSpfgiI; VISITOR_INFO1_LIVE=4nF8vxPW1gU; ...'
    }])

    // 2. Buscar vídeo
    const {videos} = await yts(text)
    const videoId = videos[0].videoId

    // 3. Obter informações
    const videoInfo = await ytdl.getInfo(videoId, {agent: yt_agent})
    const formats = ytdl.filterFormats(videoInfo.formats, 'videoandaudio')
    const format = ytdl.chooseFormat(formats, {quality: 'highest'})

    // 4. Retornar URL para download
    return {
        title: videoInfo.videoDetails.title,
        url: format.url,  // URL para download
        duration: Number(videoInfo.videoDetails.lengthSeconds)
    }
}
```

### **2. Instagram - Download de Posts**
```typescript
export async function instagramMedia(url: string): Promise<InstagramMedia> {
    // 1. Obter dados do post
    const instagramResponse = await instagramGetUrl(url)
    
    // 2. Processar cada mídia
    for (const url of instagramResponse.url_list) {
        const {headers} = await axios.head(url)
        const type = headers['content-type'] === 'video/mp4' ? 'video' : 'image'
        
        // URL já está pronta para download
        instagramMedia.media.push({type, url})
    }
    
    return instagramMedia
}
```

### **3. TikTok - Download de Vídeos**
```typescript
export async function tiktokMedia(url: string): Promise<TiktokMedia> {
    // 1. Fazer download via API
    const tiktokResponse = await Tiktok.Downloader(url, { version: "v1" })
    
    // 2. Obter URL do vídeo
    if (tiktokResponse.result?.type == 'video') {
        mediaUrl = tiktokResponse.result?.video?.playAddr[0]  // URL para download
    }
    
    return {
        type: tiktokResponse.result?.type,
        url: mediaUrl,  // URL direta para download
        description: tiktokResponse.result?.desc
    }
}
```

### **4. X/Twitter - Download de Mídia**
```typescript
export async function xMedia(url: string): Promise<XMedia> {
    // 1. Converter URL para API
    const newURL = url.replace(/twitter\.com|x\.com/g, 'api.vxtwitter.com')
    
    // 2. Obter dados
    const {data: xResponse} = await axios.get(newURL)
    
    // 3. Processar mídias
    const xMedia = {
        text: xResponse.text,
        media: xResponse.media_extended.map((media: {type: string, url: string}) => {
            return {
                type: (media.type === 'video') ? 'video' : 'image',
                url: media.url  // URL direta para download
            }
        })
    }
    
    return xMedia
}
```

---

## 🔧 Download com Conversão

### **1. URL → Buffer**
```typescript
// src/utils/convert.util.ts
export async function convertMp4ToMp3(sourceType: 'buffer' | 'url', video: Buffer | string) {
    if (sourceType == 'url') {
        // 1. BAIXAR DA URL
        const {data: mediaResponse} = await axios.get(video as string, {
            responseType: 'arraybuffer'
        })
        
        // 2. CONVERTER PARA BUFFER
        const videoBuffer = Buffer.from(mediaResponse)
        
        // 3. Salvar temporariamente
        fs.writeFileSync(inputVideoPath, videoBuffer)
    }
    
    // 4. Processar com FFmpeg
    // ... conversão MP4 → MP3
}
```

### **2. Stream → Buffer**
```typescript
// Para arquivos grandes
export async function downloadLargeFile(url: string): Promise<Buffer> {
    const response = await axios.get(url, {
        responseType: 'stream'
    })
    
    const chunks: Buffer[] = []
    
    return new Promise((resolve, reject) => {
        response.data.on('data', (chunk: Buffer) => {
            chunks.push(chunk)
        })
        
        response.data.on('end', () => {
            resolve(Buffer.concat(chunks))
        })
        
        response.data.on('error', reject)
    })
}
```

---

## ⚠️ Tratamento de Erros

### **1. Validações de Download**
```typescript
// Verificar se mensagem tem mídia válida
if (!mimetype || !url || !file_length) {
    throw new Error("Mídia inválida ou corrompida")
}

// Verificar tamanho do arquivo
if (file_length > MAX_FILE_SIZE) {
    throw new Error("Arquivo muito grande")
}

// Verificar tipo MIME
const allowedMimes = ['image/jpeg', 'image/png', 'video/mp4', 'audio/mpeg']
if (!allowedMimes.includes(mimetype)) {
    throw new Error("Tipo de arquivo não suportado")
}
```

### **2. Tratamento de Falhas**
```typescript
try {
    // Tentar download
    const mediaBuffer = await downloadMediaMessage(message, "buffer", {})
    
    if (!mediaBuffer || mediaBuffer.length === 0) {
        throw new Error("Download falhou - arquivo vazio")
    }
    
    // Processar mídia
    await processMedia(mediaBuffer)
    
} catch (error) {
    if (error.message.includes('timeout')) {
        throw new Error("Timeout no download - tente novamente")
    } else if (error.message.includes('network')) {
        throw new Error("Erro de rede - verifique conexão")
    } else {
        throw new Error("Erro no download da mídia")
    }
}
```

### **3. Fallback para URLs**
```typescript
// Tentar múltiplas URLs se uma falhar
const urls = [
    originalUrl,
    backupUrl,
    fallbackUrl
]

for (const url of urls) {
    try {
        const response = await axios.get(url, {responseType: 'arraybuffer'})
        return Buffer.from(response.data)
    } catch (error) {
        console.log(`URL ${url} falhou, tentando próxima...`)
        continue
    }
}

throw new Error("Todas as URLs falharam")
```

---

## 🚀 Otimizações

### **1. Cache de Downloads**
```typescript
// Cache de mídias baixadas
const mediaCache = new Map<string, Buffer>()

export async function downloadWithCache(messageId: string, message: WAMessage): Promise<Buffer> {
    // Verificar cache primeiro
    if (mediaCache.has(messageId)) {
        return mediaCache.get(messageId)!
    }
    
    // Baixar se não estiver em cache
    const buffer = await downloadMediaMessage(message, "buffer", {})
    
    // Salvar em cache
    mediaCache.set(messageId, buffer)
    
    // Limpar cache após 5 minutos
    setTimeout(() => {
        mediaCache.delete(messageId)
    }, 5 * 60 * 1000)
    
    return buffer
}
```

### **2. Download Paralelo**
```typescript
// Baixar múltiplas mídias em paralelo
export async function downloadMultipleMedias(messages: WAMessage[]): Promise<Buffer[]> {
    const downloadPromises = messages.map(msg => 
        downloadMediaMessage(msg, "buffer", {})
    )
    
    return Promise.all(downloadPromises)
}
```

### **3. Stream para Arquivos Grandes**
```typescript
// Para arquivos muito grandes, usar stream
export async function downloadLargeMedia(message: WAMessage): Promise<void> {
    const stream = await downloadMediaMessage(message, "stream", {})
    const writeStream = fs.createWriteStream('temp_file.mp4')
    
    return new Promise((resolve, reject) => {
        stream.pipe(writeStream)
        writeStream.on('finish', resolve)
        writeStream.on('error', reject)
    })
}
```

---

## 📊 Resumo dos Métodos

### **Download do WhatsApp:**
```typescript
// Método principal
const buffer = await downloadMediaMessage(message, "buffer", {})

// Para streams
const stream = await downloadMediaMessage(message, "stream", {})
```

### **Download de URLs:**
```typescript
// Axios para URLs externas
const response = await axios.get(url, {responseType: 'arraybuffer'})
const buffer = Buffer.from(response.data)

// Para streams
const response = await axios.get(url, {responseType: 'stream'})
```

### **Conversão de Formatos:**
```typescript
// URL → Buffer
const {data} = await axios.get(url, {responseType: 'arraybuffer'})
const buffer = Buffer.from(data)

// Buffer → Stream
const stream = Readable.from(buffer)
```

---

## 🎯 Conclusão

O sistema de download de mídias do bot é **robusto e versátil**:

### **Funcionalidades Principais:**
- ✅ **Download nativo** via Baileys
- ✅ **Suporte a múltiplos formatos** - Imagem, vídeo, áudio, sticker
- ✅ **Download de URLs externas** - YouTube, redes sociais
- ✅ **Conversão automática** - MP4→MP3, WebP→PNG
- ✅ **Tratamento de erros** - Fallback e validações
- ✅ **Otimizações** - Cache e download paralelo

### **Casos de Uso:**
- ✅ **Stickers** - Baixa imagem/vídeo para criar sticker
- ✅ **Música** - Baixa vídeo do YouTube e converte para MP3
- ✅ **Transcrição** - Baixa áudio para transcrever
- ✅ **Conversão** - Baixa sticker para converter em imagem
- ✅ **Upload** - Baixa imagem para fazer upload

O sistema garante **downloads confiáveis** com **processamento inteligente** e **tratamento robusto de erros**!

