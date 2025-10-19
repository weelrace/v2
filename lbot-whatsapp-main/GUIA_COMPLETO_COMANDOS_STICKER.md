# 📸 Guia Completo dos Comandos de Sticker - Bot WhatsApp

## 📋 Índice
1. [Visão Geral](#visão-geral)
2. [Comando .s - Criar Sticker](#comando-s---criar-sticker)
3. [Comando .simg - Converter Sticker em Imagem](#comando-simg---converter-sticker-em-imagem)
4. [Comando .ssf - Sticker Sem Fundo](#comando-ssf---sticker-sem-fundo)
5. [Comando .autosticker - Sticker Automático](#comando-autosticker---sticker-automático)
6. [Comandos Extras de Sticker](#comandos-extras-de-sticker)
7. [Arquitetura Técnica](#arquitetura-técnica)
8. [Processamento de Imagens](#processamento-de-imagens)
9. [Exemplos Práticos](#exemplos-práticos)
10. [Troubleshooting](#troubleshooting)

---

## 🔍 Visão Geral

O sistema de comandos de sticker do bot oferece **funcionalidades avançadas** para criação, conversão e processamento de stickers no WhatsApp. O sistema é **inteligente e automatizado**, suportando múltiplos formatos e tipos de processamento.

### **Características Principais:**
- ✅ **4 tipos de sticker** - Resize, circle, contain, sem fundo
- ✅ **Suporte a imagem e vídeo** - GIFs e vídeos até 9 segundos
- ✅ **Remoção automática de fundo** - IA para remoção de background
- ✅ **Conversão bidirecional** - Sticker ↔ Imagem
- ✅ **Stickers automáticos** - Criação sem comando
- ✅ **Processamento otimizado** - FFmpeg e WebP
- ✅ **Qualidade alta** - Resolução 512x512

---

## 🎯 Comando .s - Criar Sticker

### **Funcionalidade Principal**
Converte imagem ou vídeo em sticker com 3 tipos diferentes de processamento.

### **Sintaxes:**
```
.s                    # Sticker normal (resize)
.s 1                  # Sticker circular
.s 2                  # Sticker sem perder proporção (contain)
```

### **Passo a Passo Detalhado:**

#### **Passo 1: Preparação dos Dados**
```typescript
// 1. Determinar tipo de sticker
let stickerType: "resize" | "contain" | "circle" = 'resize'
if (message.args[0] === '1') {
    stickerType = 'circle'
} else if (message.args[0] === '2') {
    stickerType = 'contain'
}

// 2. Obter dados da mensagem (imagem/vídeo)
let messageData = {
    type: (message.isQuoted) ? message.quotedMessage?.type : message.type,
    message: (message.isQuoted) ? message.quotedMessage?.wa_message : message.wa_message,
    seconds: (message.isQuoted) ? message.quotedMessage?.media?.seconds : message.media?.seconds
}
```

#### **Passo 2: Validações**
```typescript
// 1. Verificar se há dados válidos
if (!messageData.type || !messageData.message) {
    throw new Error("Houve um erro ao obter os dados da mensagem.")
}

// 2. Verificar tipo de mídia
if (messageData.type != "imageMessage" && messageData.type != "videoMessage") {
    throw new Error("Comando deve ser usado com imagem ou vídeo.")
}

// 3. Verificar limite de tempo para vídeos
if (messageData.type == "videoMessage" && messageData.seconds && messageData.seconds > 9) {
    throw new Error("O video/gif deve ter no máximo 8 segundos.")
}
```

#### **Passo 3: Download e Processamento**
```typescript
// 1. Baixar mídia
const mediaBuffer = await downloadMediaMessage(messageData.message, "buffer", {})

// 2. Criar texto do autor
const authorText = buildText("Solicitado por: {$1}", message.pushname)

// 3. Criar sticker
const stickerBuffer = await stickerUtil.createSticker(mediaBuffer, {
    pack: botInfo.name, 
    author: authorText, 
    fps: 9, 
    type: stickerType
})

// 4. Enviar sticker
await waUtil.sendSticker(client, message.chat_id, stickerBuffer, {
    expiration: message.expiration
})
```

### **Tipos de Sticker:**

#### **1. Resize (Padrão)**
- **Comando:** `.s`
- **Processamento:** Redimensiona para 512x512
- **Uso:** Para fotos normais
- **Resultado:** Sticker quadrado

#### **2. Circle**
- **Comando:** `.s 1`
- **Processamento:** Redimensiona + aplica formato circular
- **Uso:** Para fotos de perfil
- **Resultado:** Sticker circular

#### **3. Contain**
- **Comando:** `.s 2`
- **Processamento:** Mantém proporção dentro de 512x512
- **Uso:** Para preservar proporção original
- **Resultado:** Sticker com proporção mantida

### **Exemplos de Uso:**

#### **Exemplo 1: Sticker Normal**
```
Usuário: [Envia foto]
Usuário: .s
Bot: [Envia sticker normal 512x512]
```

#### **Exemplo 2: Sticker Circular**
```
Usuário: [Envia foto de perfil]
Usuário: .s 1
Bot: [Envia sticker circular]
```

#### **Exemplo 3: Sticker com Proporção**
```
Usuário: [Envia foto retangular]
Usuário: .s 2
Bot: [Envia sticker mantendo proporção]
```

#### **Exemplo 4: Sticker de Vídeo**
```
Usuário: [Envia GIF de 5 segundos]
Usuário: .s
Bot: [Envia sticker animado]
```

---

## 🖼️ Comando .simg - Converter Sticker em Imagem

### **Funcionalidade Principal**
Converte sticker de volta para imagem PNG.

### **Sintaxe:**
```
.simg
```

### **Passo a Passo Detalhado:**

#### **Passo 1: Validação**
```typescript
// 1. Verificar se é resposta a sticker
if (!message.isQuoted || !message.quotedMessage) {
    throw new Error("Comando deve ser usado respondendo um sticker.")
}

// 2. Verificar se é sticker
if (message.quotedMessage.type != "stickerMessage") {
    throw new Error("Este comando pode ser usado apenas respondendo stickers.")
}
```

#### **Passo 2: Processamento da URL**
```typescript
// 1. Obter dados do sticker
let messageQuotedData = message.quotedMessage.wa_message

// 2. Corrigir URL se necessário (WhatsApp interno)
if (messageQuotedData.message?.stickerMessage?.url == "https://web.whatsapp.net") {
    messageQuotedData.message.stickerMessage.url = 
        `https://mmg.whatsapp.net${messageQuotedData.message.stickerMessage.directPath}`
}
```

#### **Passo 3: Conversão**
```typescript
// 1. Baixar sticker
const stickerBuffer = await downloadMediaMessage(message.quotedMessage.wa_message, "buffer", {})

// 2. Converter para imagem PNG
const imageBuffer = await stickerUtil.stickerToImage(stickerBuffer)

// 3. Enviar imagem
await waUtil.replyFileFromBuffer(client, message.chat_id, 'imageMessage', imageBuffer, '', 
    message.wa_message, {
        expiration: message.expiration, 
        mimetype: 'image/png'
    })
```

### **Processo Técnico de Conversão:**
```typescript
// src/utils/sticker.util.ts
export async function stickerToImage(stickerBuffer: Buffer){
    // 1. Criar arquivos temporários
    const inputWebpPath = getTempPath('webp')
    const outputPngPath = getTempPath('png')
    
    // 2. Salvar sticker WebP
    fs.writeFileSync(inputWebpPath, stickerBuffer)
    
    // 3. Converter WebP → PNG com FFmpeg
    await new Promise<void>((resolve, reject) => {
        ffmpeg(inputWebpPath)
        .save(outputPngPath)
        .on('end', () => resolve())
        .on('error', (err) => reject(err))
    })
    
    // 4. Ler PNG convertido
    const imageBuffer = fs.readFileSync(outputPngPath)
    
    // 5. Limpar arquivos temporários
    fs.unlinkSync(inputWebpPath)
    fs.unlinkSync(outputPngPath)
    
    return imageBuffer
}
```

### **Exemplos de Uso:**

#### **Exemplo 1: Conversão Simples**
```
Usuário: [Responde a um sticker]
Usuário: .simg
Bot: [Envia imagem PNG do sticker]
```

#### **Exemplo 2: Erro - Não é Sticker**
```
Usuário: [Responde a uma foto]
Usuário: .simg
Bot: Este comando pode ser usado apenas respondendo stickers.
```

---

## 🎨 Comando .ssf - Sticker Sem Fundo

### **Funcionalidade Principal**
Remove o fundo da imagem automaticamente e cria um sticker.

### **Sintaxe:**
```
.ssf
```

### **Passo a Passo Detalhado:**

#### **Passo 1: Validação**
```typescript
// 1. Verificar se há dados válidos
if (!messageData.type || !messageData.message) {
    throw new Error("Houve um erro ao obter os dados da mensagem.")
}

// 2. Verificar se é imagem
if (messageData.type != "imageMessage") {
    throw new Error("Este comando é válido apenas para imagens.")
}
```

#### **Passo 2: Mensagem de Aguarde**
```typescript
// Enviar mensagem de processamento
await waUtil.replyText(client, message.chat_id, 
    "[AGUARDE] 📸 O fundo da imagem está sendo removido e o sticker será enviado em breve.", 
    message.wa_message, {expiration: message.expiration})
```

#### **Passo 3: Processamento**
```typescript
// 1. Baixar imagem
const mediaBuffer = await downloadMediaMessage(messageData.message, "buffer", {})

// 2. Remover fundo com IA
const imageBuffer = await imageUtil.removeBackground(mediaBuffer)

// 3. Criar sticker sem fundo
const authorText = buildText("Solicitado por: {$1}", message.pushname)
const stickerBuffer = await stickerUtil.createSticker(imageBuffer, {
    pack: botInfo.name, 
    author: authorText, 
    fps: 9, 
    type: 'resize'
})

// 4. Enviar sticker
await waUtil.sendSticker(client, message.chat_id, stickerBuffer, {
    expiration: message.expiration
})
```

### **Processo de Remoção de Fundo:**
```typescript
// src/utils/image.util.ts
export async function removeBackground(imageBuffer: Buffer){
    // 1. Upload da imagem
    const URL_BASE_UPLOAD_IMAGE = 'https://download1.imageonline.co/ajax_upload_file.php'
    const formDataUpload = new FormData()
    formDataUpload.append('files', imageBuffer, {filename: getRandomFilename("png")})
    
    // 2. Fazer upload
    const {data: uploadResponse} = await axios.request({
        method: 'post',
        url: URL_BASE_UPLOAD_IMAGE,
        headers: formDataUpload.getHeaders(),
        data: formDataUpload
    })
    
    // 3. Processar remoção de fundo
    const URL_BASE_REMOVE_BG = 'https://download1.imageonline.co/pngmaker.php'
    const formDataRemoveBg = new FormData()
    formDataRemoveBg.append('name', uploadResponse.files[0].name)
    formDataRemoveBg.append('option4', '1') // Configuração de remoção
    
    // 4. Obter resultado
    const {data: removeBgResponse} = await axios.request({
        method: 'post',
        url: URL_BASE_REMOVE_BG,
        data: formDataRemoveBg
    })
    
    // 5. Baixar imagem sem fundo
    const pictureUrl = removeBgResponse.match(/https:\/\/download1\.imageonline\.co\/download\.php\?filename=[A-Za-z0-9]+-imageonline\.co-[0-9]+\.png/m)[0]
    const {data: imageBufferRemovedBg} = await axios.get(pictureUrl, {responseType: 'arraybuffer'})
    
    return imageBufferRemovedBg as Buffer
}
```

### **Exemplos de Uso:**

#### **Exemplo 1: Remoção de Fundo**
```
Usuário: [Envia foto com fundo]
Usuário: .ssf
Bot: [AGUARDE] 📸 O fundo da imagem está sendo removido e o sticker será enviado em breve.
Bot: [Envia sticker sem fundo]
```

#### **Exemplo 2: Erro - Não é Imagem**
```
Usuário: [Envia vídeo]
Usuário: .ssf
Bot: Este comando é válido apenas para imagens.
```

---

## 🤖 Comando .autosticker - Sticker Automático

### **Funcionalidade Principal**
Cria stickers automaticamente quando usuário envia imagem ou vídeo (sem comando).

### **Como Funciona:**
O comando é executado **automaticamente** quando:
- ✅ Usuário envia imagem
- ✅ Usuário envia vídeo (≤ 9 segundos)
- ✅ Sistema de autosticker está ativado

### **Passo a Passo Detalhado:**

#### **Passo 1: Detecção Automática**
```typescript
// Verificar se é imagem ou vídeo
if (message.type != 'imageMessage' && message.type != "videoMessage") {
    return // Não é mídia válida
}

// Verificar limite de tempo para vídeos
if (message.type == "videoMessage" && message.media?.seconds && message.media?.seconds > 9) {
    return // Vídeo muito longo
}
```

#### **Passo 2: Processamento Automático**
```typescript
// 1. Baixar mídia
let mediaBuffer = await downloadMediaMessage(message.wa_message, "buffer", {})

// 2. Criar texto do autor
const authorText = buildText("Solicitado por: {$1}", message.pushname)

// 3. Criar sticker (sempre tipo 'resize')
let stickerBuffer = await stickerUtil.createSticker(mediaBuffer, {
    pack: botInfo.name, 
    author: authorText, 
    fps: 9, 
    type: 'resize'
})

// 4. Enviar sticker automaticamente
await waUtil.sendSticker(client, message.chat_id, stickerBuffer, {
    expiration: message.expiration
})
```

### **Configuração do Autosticker:**
```typescript
// Comando para ativar/desativar autosticker
.autosticker  // Toggle do sistema
```

### **Exemplos de Uso:**

#### **Exemplo 1: Autosticker Ativado**
```
Usuário: [Envia foto]
Bot: [Automaticamente cria e envia sticker]

Usuário: [Envia GIF de 3 segundos]
Bot: [Automaticamente cria e envia sticker animado]
```

#### **Exemplo 2: Autosticker Desativado**
```
Usuário: [Envia foto]
Bot: [Não faz nada - sistema desativado]
```

---

## 🎨 Comandos Extras de Sticker

### **1. Comando .emojimix - Misturar Emojis**

**Funcionalidade:** Mistura dois emojis e cria sticker.

**Sintaxe:**
```
.emojimix 😀+😂
```

**Processo:**
```typescript
// 1. Separar emojis
const [emoji1, emoji2] = message.text_command.split("+")

// 2. Verificar suporte
const supportEmoji = await imageUtil.checkEmojiMixSupport(emoji1.trim(), emoji2.trim())

// 3. Criar imagem misturada
const imageBuffer = await imageUtil.emojiMix(emoji1.trim(), emoji2.trim())

// 4. Converter para sticker
const stickerBuffer = await stickerUtil.createSticker(imageBuffer, {
    pack: botInfo.name, 
    author: authorText, 
    fps: 9, 
    type: 'resize'
})
```

### **2. Comando .snome - Renomear Sticker**

**Funcionalidade:** Renomeia pack e autor de um sticker.

**Sintaxe:**
```
.snome Nome do Pack, Nome do Autor
```

**Processo:**
```typescript
// 1. Separar pack e autor
let [pack, author] = message.text_command.split(',')

// 2. Baixar sticker
const stickerBuffer = await downloadMediaMessage(messageQuotedData, 'buffer', {})

// 3. Renomear metadados
const stickerRenamedBuffer = await stickerUtil.renameSticker(stickerBuffer, pack, author)

// 4. Enviar sticker renomeado
await waUtil.sendSticker(client, message.chat_id, stickerRenamedBuffer)
```

---

## 🏗️ Arquitetura Técnica

### **1. Sistema de Criação de Sticker**

```typescript
// src/utils/sticker.util.ts
export async function createSticker(mediaBuffer: Buffer, options: StickerOptions){
    // 1. Detectar tipo de arquivo
    const bufferData = await fileTypeFromBuffer(mediaBuffer)
    const mime = bufferData.mime
    const isAnimated = mime.startsWith('video') || mime.includes('gif')
    
    // 2. Converter WebP para PNG se necessário
    if (mime == 'image/webp') {
        mediaBuffer = await pngConvertion(mediaBuffer)
    }
    
    // 3. Converter para WebP
    const webpBuffer = await webpConvertion(mediaBuffer, isAnimated, fps, type)
    
    // 4. Adicionar metadados EXIF
    const stickerBuffer = await addExif(webpBuffer, pack, author)
    
    return stickerBuffer
}
```

### **2. Processamento de Imagem**

```typescript
// src/utils/sticker.util.ts
async function editImage(imageBuffer: Buffer, type: StickerType){
    const image = await jimp.read(imageBuffer)
    
    if (type === 'resize'){
        image.resize(512,512)           // Redimensiona para 512x512
    } else if (type === 'contain'){
        image.contain(512,512)          // Mantém proporção
    } else if(type === 'circle'){
        image.resize(512,512)           // Redimensiona primeiro
        image.circle()                  // Depois aplica círculo
    }
    
    return image.getBufferAsync('image/png')
}
```

### **3. Conversão WebP**

```typescript
// src/utils/sticker.util.ts
async function webpConvertion(mediaBuffer: Buffer, isAnimated: boolean, fps: number, type: StickerType){
    if(isAnimated){
        // Para vídeos/GIFs
        options = [
            "-vcodec libwebp",
            "-filter:v", `fps=fps=${fps}`,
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
        // Para imagens
        mediaBuffer = await editImage(mediaBuffer, type)
        options = [
            "-vcodec libwebp",
            "-loop 0",
            "-lossless 1",
            "-q:v 100"
        ]
    }
    
    // Usar FFmpeg para conversão
    await new Promise<void>((resolve, reject) => {
        ffmpeg(inputMediaPath)
        .outputOptions(options)
        .save(outputMediaPath)
        .on('end', () => resolve())
        .on('error', (err) => reject(err))
    })
}
```

### **4. Adição de Metadados EXIF**

```typescript
// src/utils/sticker.util.ts
async function addExif(buffer: Buffer, pack: string, author: string){
    const img = new webp.Image()
    const stickerPackId = crypto.randomBytes(32).toString('hex')
    
    // Criar metadados JSON
    const json = { 
        'sticker-pack-id': stickerPackId, 
        'sticker-pack-name': pack, 
        'sticker-pack-publisher': author
    }
    
    // Criar EXIF buffer
    const exifAttr = Buffer.from([0x49, 0x49, 0x2A, 0x00, 0x08, 0x00, 0x00, 0x00, 0x01, 0x00, 0x41, 0x57, 0x07, 0x00, 0x00, 0x00, 0x00, 0x00, 0x16, 0x00, 0x00, 0x00])
    const jsonBuffer = Buffer.from(JSON.stringify(json), 'utf8')
    const exif = Buffer.concat([exifAttr, jsonBuffer])
    
    // Aplicar EXIF ao WebP
    await img.load(buffer)
    img.exif = exif
    const stickerBuffer = await img.save(null)
    
    return stickerBuffer
}
```

---

## 📝 Exemplos Práticos

### **Exemplo 1: Sticker Normal**
```
Usuário: [Envia foto de gato]
Usuário: .s
Bot: [Envia sticker 512x512 do gato]
```

### **Exemplo 2: Sticker Circular**
```
Usuário: [Envia foto de perfil]
Usuário: .s 1
Bot: [Envia sticker circular da foto]
```

### **Exemplo 3: Sticker Sem Fundo**
```
Usuário: [Envia foto com fundo branco]
Usuário: .ssf
Bot: [AGUARDE] 📸 O fundo da imagem está sendo removido...
Bot: [Envia sticker sem fundo]
```

### **Exemplo 4: Conversão Sticker → Imagem**
```
Usuário: [Responde a um sticker]
Usuário: .simg
Bot: [Envia imagem PNG do sticker]
```

### **Exemplo 5: Sticker Automático**
```
Usuário: [Envia GIF animado]
Bot: [Automaticamente cria e envia sticker animado]
```

### **Exemplo 6: Misturar Emojis**
```
Usuário: .emojimix 😀+😂
Bot: [Envia sticker com emojis misturados]
```

### **Exemplo 7: Renomear Sticker**
```
Usuário: [Responde a sticker]
Usuário: .snome Meus Stickers, João
Bot: [Envia sticker com novo nome]
```

### **Exemplo 8: Vídeo Longo (Erro)**
```
Usuário: [Envia vídeo de 15 segundos]
Usuário: .s
Bot: O video/gif deve ter no máximo 8 segundos.
```

### **Exemplo 9: Comando Inválido**
```
Usuário: [Envia texto]
Usuário: .s
Bot: Comando deve ser usado com imagem ou vídeo.
```

### **Exemplo 10: Sticker Inválido**
```
Usuário: [Responde a uma foto]
Usuário: .simg
Bot: Este comando pode ser usado apenas respondendo stickers.
```

---

## 🔧 Troubleshooting

### **Problemas Comuns e Soluções**

#### **1. Erro "Video muito longo"**
```
Problema: Vídeo tem mais de 9 segundos
Solução: Use vídeos/GIFs de até 9 segundos
```

#### **2. Erro "Comando deve ser usado com imagem ou vídeo"**
```
Problema: Comando usado com texto ou outro tipo de mídia
Solução: Use .s apenas com imagens ou vídeos
```

#### **3. Erro "Este comando é válido apenas para imagens"**
```
Problema: .ssf usado com vídeo
Solução: Use .ssf apenas com imagens
```

#### **4. Erro "Este comando pode ser usado apenas respondendo stickers"**
```
Problema: .simg usado sem responder sticker
Solução: Responda a um sticker antes de usar .simg
```

#### **5. Erro de Processamento**
```
Problema: FFmpeg ou biblioteca falha
Solução: 
- Verificar se FFmpeg está instalado
- Tentar novamente em alguns segundos
- Usar imagem/vídeo menor
```

### **Configurações Recomendadas:**

#### **Para Melhor Qualidade:**
- ✅ **Imagens:** Resolução máxima 2048x2048
- ✅ **Vídeos:** Máximo 9 segundos
- ✅ **Formato:** JPG, PNG, MP4, GIF
- ✅ **Tamanho:** Máximo 16MB

#### **Para Melhor Performance:**
- ✅ **Imagens pequenas** processam mais rápido
- ✅ **Vídeos curtos** (2-5 segundos) são ideais
- ✅ **Evitar múltiplos comandos** simultâneos
- ✅ **Aguardar processamento** antes de novo comando

---

## 🚀 Conclusão

O sistema de comandos de sticker oferece **funcionalidades completas e avançadas** para criação e manipulação de stickers:

### **Comandos Principais:**
- ✅ **`.s`** - Criação de stickers com 3 tipos
- ✅ **`.simg`** - Conversão sticker → imagem
- ✅ **`.ssf`** - Remoção de fundo + sticker
- ✅ **`.autosticker`** - Criação automática

### **Características Técnicas:**
- ✅ **Processamento inteligente** - FFmpeg + WebP
- ✅ **Qualidade alta** - Resolução 512x512
- ✅ **Múltiplos formatos** - Imagem, vídeo, GIF
- ✅ **IA para remoção de fundo** - Automática
- ✅ **Metadados personalizados** - Pack e autor

### **Vantagens:**
- ✅ **Facilidade de uso** - Comandos simples
- ✅ **Qualidade profissional** - Processamento otimizado
- ✅ **Flexibilidade** - Múltiplos tipos de sticker
- ✅ **Automação** - Stickers automáticos
- ✅ **Conversão bidirecional** - Sticker ↔ Imagem

O sistema garante **stickers de alta qualidade** com **processamento inteligente** e **interface amigável** para todos os usuários!

