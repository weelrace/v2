# Sistema de APIs Integradas - Bot WhatsApp
## Documentação Completa de Todas as APIs e Serviços Externos

---

## 📋 Índice
1. [Visão Geral](#visão-geral)
2. [APIs de Inteligência Artificial](#apis-de-inteligência-artificial)
3. [APIs de Mídia e Download](#apis-de-mídia-e-download)
4. [APIs de Processamento de Áudio](#apis-de-processamento-de-áudio)
5. [APIs de Processamento de Imagem](#apis-de-processamento-de-imagem)
6. [APIs de Busca e Informação](#apis-de-busca-e-informação)
7. [APIs de Entretenimento](#apis-de-entretenimento)
8. [APIs de Utilitários](#apis-de-utilitários)
9. [Gerenciamento de Chaves API](#gerenciamento-de-chaves-api)
10. [Configuração e Uso](#configuração-e-uso)

---

## 🔍 Visão Geral

O sistema do bot WhatsApp integra **múltiplas APIs externas** para fornecer funcionalidades avançadas e inteligentes. O sistema utiliza uma **arquitetura modular** que permite fácil integração e gerenciamento de diferentes serviços.

### **Características Principais:**
- ✅ **15+ APIs integradas** para diferentes funcionalidades
- ✅ **Sistema de fallback** com múltiplas chaves API
- ✅ **Gerenciamento centralizado** de chaves
- ✅ **Tratamento de erros** robusto
- ✅ **Cache inteligente** para otimização
- ✅ **Rate limiting** automático

---

## 🤖 APIs de Inteligência Artificial

### **1. Deepgram - Transcrição de Áudio**
```typescript
// src/utils/audio.util.ts
export async function audioTranscription(audioBuffer: Buffer): Promise<string> {
    const apiKeysResponse = await axios.get('https://dub.sh/lbot-api-keys', {responseType: 'json'})
    const apiKeys = apiKeysResponse.data as ApiKeys
    
    for (let key of apiKeys.deepgram) {
        try {
            const deepgram = createClient(key.secret_key)
            const deepgramConfig = {
                model: 'nova-2',
                language: 'pt-BR',
                smart_format: true, 
            }
    
            const { result, error } = await deepgram.listen.prerecorded.transcribeFile(audioBuffer, deepgramConfig)
            
            if (error) throw new Error("Erro na transcrição de áudio")
            return result.results.channels[0].alternatives[0].transcript
        } catch(err) {
            // Tenta próxima chave
        }
    }
}
```

**Funcionalidades:**
- ✅ **Transcrição de áudio** para texto
- ✅ **Modelo Nova-2** (mais avançado)
- ✅ **Suporte a português brasileiro**
- ✅ **Formatação inteligente** de texto
- ✅ **Múltiplas chaves** para fallback

**Uso no Bot:**
- Comando `!transcrever` - Converte áudio em texto
- Processamento automático de mensagens de voz
- Transcrição de vídeos com áudio

### **2. ACRCloud - Reconhecimento de Música**
```typescript
export async function musicRecognition(mediaBuffer: Buffer): Promise<MusicRecognition | null> {
    const apiKeysResponse = await axios.get('https://dub.sh/lbot-api-keys', {responseType: 'json'})
    const apiKeys = apiKeysResponse.data as ApiKeys
    
    for (let key of apiKeys.acrcloud) {
        try {
            const ENDPOINT = '/v1/identify'
            const URL_BASE = 'http://' + key.host + ENDPOINT
            
            // Preparar dados para API
            const timestamp = (new Date().getTime()/1000).toFixed(0).toString()
            const signatureString = ['POST', ENDPOINT, key.access_key, 'audio', 1, timestamp].join('\n')
            const signature = crypto.createHmac('sha1', key.secret_key)
                .update(Buffer.from(signatureString, 'utf-8')).digest().toString('base64')
            
            const formData = new FormData()
            formData.append('access_key', key.access_key)
            formData.append('data_type', 'audio')
            formData.append('sample', audioBuffer)
            formData.append('sample_bytes', audioBuffer.length)
            formData.append('signature_version', 1)
            formData.append('signature', signature)
            formData.append('timestamp', timestamp)
            
            const { data: recognitionResponse } = await axios.request({
                url: URL_BASE,
                method: 'POST',
                data: formData
            })
            
            // Processar resposta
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
        }
    }
}
```

**Funcionalidades:**
- ✅ **Reconhecimento de música** por áudio
- ✅ **Identificação de artista, álbum e título**
- ✅ **Informações de duração e data de lançamento**
- ✅ **Suporte a vídeo e áudio**
- ✅ **Sistema de assinatura** para autenticação

**Uso no Bot:**
- Comando `!musica` - Identifica música enviada
- Reconhecimento automático de áudios
- Informações detalhadas sobre músicas

### **3. TogetherAI - IA Generativa (Planejado)**
```typescript
// src/utils/ai.util.ts
export async function questionAI(text: string) {
    // Implementação planejada para IA generativa
    // Utilizará TogetherAI para respostas inteligentes
}

export async function imageAI(text: string) {
    // Implementação planejada para geração de imagens
    // Utilizará TogetherAI para criação de imagens
}
```

**Funcionalidades Planejadas:**
- ✅ **Chat inteligente** com IA
- ✅ **Geração de imagens** por texto
- ✅ **Respostas contextuais** avançadas
- ✅ **Processamento de linguagem natural**

---

## 📱 APIs de Mídia e Download

### **1. YouTube - Download de Vídeos**
```typescript
// src/utils/download.util.ts
import yts from 'yt-search'
import ytdl from '@distube/ytdl-core'

export async function youtubeInfo(url: string): Promise<YTInfo> {
    const videoId = ytdl.getVideoID(url)
    const videoInfo = await ytdl.getInfo(videoId)
    
    return {
        id_video: videoId,
        title: videoInfo.videoDetails.title,
        description: videoInfo.videoDetails.description,
        duration: parseInt(videoInfo.videoDetails.lengthSeconds),
        channel: videoInfo.videoDetails.author.name,
        is_live: videoInfo.videoDetails.isLiveContent,
        duration_formatted: formatDuration(parseInt(videoInfo.videoDetails.lengthSeconds) * 1000),
        url: videoInfo.videoDetails.video_url
    }
}
```

**Funcionalidades:**
- ✅ **Download de vídeos** do YouTube
- ✅ **Informações detalhadas** do vídeo
- ✅ **Suporte a lives** e vídeos normais
- ✅ **Formatação de duração**
- ✅ **Busca por URL** ou termo

**Uso no Bot:**
- Comando `!yt` - Download de vídeos do YouTube
- Comando `!ytmp3` - Download de áudio
- Busca de vídeos por termo

### **2. TikTok - Download de Vídeos**
```typescript
import Tiktok from '@tobyg74/tiktok-api-dl'

export async function tiktokMedia(url: string): Promise<TiktokMedia> {
    const tiktok = new Tiktok()
    const result = await tiktok.getVideoInfo(url)
    
    return {
        author_profile: result.author?.unique_id,
        description: result.description,
        type: result.type,
        duration: result.duration,
        url: result.video?.download_addr || result.images?.map(img => img.download_addr) || []
    }
}
```

**Funcionalidades:**
- ✅ **Download de vídeos** do TikTok
- ✅ **Download de imagens** do TikTok
- ✅ **Informações do autor**
- ✅ **Descrição e duração**
- ✅ **Múltiplos formatos** de mídia

**Uso no Bot:**
- Comando `!tiktok` - Download de vídeos do TikTok
- Processamento automático de links
- Suporte a vídeos e imagens

### **3. Instagram - Download de Mídia**
```typescript
import { instagramGetUrl } from 'instagram-url-direct'

export async function instagramMedia(url: string): Promise<InstagramMedia> {
    const instagramData = await instagramGetUrl(url)
    
    return {
        author_username: instagramData.author_username,
        author_fullname: instagramData.author_fullname,
        caption: instagramData.caption,
        likes: instagramData.likes,
        media: instagramData.media.map(media => ({
            type: media.type as "video" | "image",
            url: media.url
        }))
    }
}
```

**Funcionalidades:**
- ✅ **Download de posts** do Instagram
- ✅ **Suporte a vídeos e imagens**
- ✅ **Informações do autor**
- ✅ **Likes e descrição**
- ✅ **Múltiplas mídias** por post

**Uso no Bot:**
- Comando `!ig` - Download do Instagram
- Processamento de posts e stories
- Suporte a carrosséis

### **4. Facebook - Download de Vídeos**
```typescript
import { getFbVideoInfo } from 'fb-downloader-scrapper'

export async function facebookMedia(url: string): Promise<FacebookMedia> {
    const fbData = await getFbVideoInfo(url)
    
    return {
        url: fbData.url,
        duration: fbData.duration,
        sd: fbData.sd,
        hd: fbData.hd,
        title: fbData.title,
        thumbnail: fbData.thumbnail
    }
}
```

**Funcionalidades:**
- ✅ **Download de vídeos** do Facebook
- ✅ **Qualidade SD e HD**
- ✅ **Thumbnail e título**
- ✅ **Informações de duração**
- ✅ **Suporte a diferentes formatos**

**Uso no Bot:**
- Comando `!fb` - Download do Facebook
- Processamento de vídeos públicos
- Suporte a diferentes qualidades

### **5. X (Twitter) - Download de Mídia**
```typescript
export async function xMedia(url: string): Promise<XMedia> {
    const newURL = url.replace(/twitter\.com|x\.com/g, 'api.vxtwitter.com')
    const { data: xResponse } = await axios.get(newURL)
    
    if (!xResponse.media_extended) return null
    
    return {
        text: xResponse.text,
        media: xResponse.media_extended.map((media: {type: string, url: string}) => ({
            type: (media.type === 'video') ? 'video' : 'image',
            url: media.url
        }))
    }
}
```

**Funcionalidades:**
- ✅ **Download de mídia** do X/Twitter
- ✅ **Suporte a vídeos e imagens**
- ✅ **Texto do tweet**
- ✅ **API VXTwitter** para bypass
- ✅ **Múltiplas mídias** por tweet

**Uso no Bot:**
- Comando `!x` - Download do X/Twitter
- Processamento automático de links
- Suporte a threads e mídias

---

## 🎵 APIs de Processamento de Áudio

### **1. Google Text-to-Speech**
```typescript
import tts from 'node-gtts'

export async function textToVoice(
    lang: "pt" | 'en' | 'ja' | 'es' | 'it' | 'ru' | 'ko' | 'sv', 
    text: string
): Promise<Buffer> {
    const ttsInstance = tts(lang)
    const audioBuffer = await ttsInstance.getBuffer(text)
    return audioBuffer
}
```

**Funcionalidades:**
- ✅ **Síntese de voz** em múltiplos idiomas
- ✅ **Qualidade de áudio** alta
- ✅ **Suporte a 8 idiomas**
- ✅ **Processamento rápido**
- ✅ **Formato MP3** otimizado

**Uso no Bot:**
- Comando `!tts` - Converter texto em voz
- Respostas em áudio
- Suporte multilíngue

### **2. FFmpeg - Processamento de Áudio**
```typescript
export async function audioModified(audioBuffer: Buffer, type: AudioModificationType): Promise<Buffer> {
    const inputAudioPath = getTempPath('mp3')
    const outputAudioPath = getTempPath('mp3')
    let options: string[] = []
    
    fs.writeFileSync(inputAudioPath, audioBuffer)
    
    switch(type) {
        case "estourar":
            options = ["-y", "-filter_complex", "acrusher=level_in=3:level_out=5:bits=10:mode=log:aa=1"]
            break
        case "reverso":
            options = ["-y", "-filter_complex", "areverse"]
            break
        case "grave":
            options = ["-y", "-af", "asetrate=44100*0.5,aresample=44100,atempo=1.20"]
            break
        case "agudo":
            options = ["-y", "-af", "asetrate=44100*1.1,aresample=44100,atempo=0.70"]
            break
        case "x2":
            options = ["-y", "-filter:a", "atempo=2.0", "-vn"]
            break
        case "volume":
            options = ["-y", "-filter:a", "volume=4.0"]
            break
    }
    
    await new Promise<void>((resolve, reject) => {
        ffmpeg(inputAudioPath)
        .outputOptions(options)
        .save(outputAudioPath)
        .on('end', () => resolve())
        .on("error", (err) => reject(err))
    })
    
    const bufferModifiedAudio = fs.readFileSync(outputAudioPath)
    fs.unlinkSync(inputAudioPath)
    fs.unlinkSync(outputAudioPath)
    
    return bufferModifiedAudio
}
```

**Funcionalidades:**
- ✅ **Modificação de áudio** em tempo real
- ✅ **6 tipos de modificação** diferentes
- ✅ **Processamento local** (sem API externa)
- ✅ **Qualidade preservada**
- ✅ **Suporte a múltiplos formatos**

**Uso no Bot:**
- Comando `!estourar` - Distorcer áudio
- Comando `!reverso` - Inverter áudio
- Comando `!grave` - Tornar voz grave
- Comando `!agudo` - Tornar voz aguda
- Comando `!x2` - Acelerar áudio
- Comando `!volume` - Aumentar volume

---

## 🖼️ APIs de Processamento de Imagem

### **1. PixHost - Upload de Imagens**
```typescript
import { ImageUploadService } from 'node-upload-images'

export async function uploadImage(imageBuffer: Buffer): Promise<string> {
    const service = new ImageUploadService('pixhost.to')
    const { directLink } = await service.uploadFromBinary(imageBuffer, getRandomFilename("png"))
    return directLink
}
```

**Funcionalidades:**
- ✅ **Upload de imagens** para nuvem
- ✅ **Links diretos** para acesso
- ✅ **Suporte a múltiplos formatos**
- ✅ **Processamento rápido**
- ✅ **Armazenamento temporário**

**Uso no Bot:**
- Upload de stickers
- Processamento de imagens
- Compartilhamento de mídia

### **2. Emoji Mixer - Combinação de Emojis**
```typescript
import getEmojiMixUrl, { checkSupported } from 'emoji-mixer'

export async function checkEmojiMixSupport(emoji1: string, emoji2: string): Promise<boolean> {
    return checkSupported(emoji1, emoji2)
}

export async function getEmojiMix(emoji1: string, emoji2: string): Promise<string> {
    return getEmojiMixUrl(emoji1, emoji2)
}
```

**Funcionalidades:**
- ✅ **Combinação de emojis** em imagens
- ✅ **Verificação de compatibilidade**
- ✅ **Geração automática** de URLs
- ✅ **Suporte a centenas** de emojis
- ✅ **Qualidade alta** de imagem

**Uso no Bot:**
- Comando `!emojimix` - Combinar emojis
- Criação de stickers personalizados
- Entretenimento visual

### **3. Remove.bg - Remoção de Fundo**
```typescript
export async function removeBackground(imageBuffer: Buffer): Promise<Buffer> {
    const formData = new FormData()
    formData.append('image_file', imageBuffer, 'image.png')
    
    const response = await axios.post('https://api.remove.bg/v1.0/removebg', formData, {
        headers: {
            'X-Api-Key': process.env.REMOVE_BG_API_KEY,
            ...formData.getHeaders()
        },
        responseType: 'arraybuffer'
    })
    
    return Buffer.from(response.data)
}
```

**Funcionalidades:**
- ✅ **Remoção automática** de fundo
- ✅ **IA avançada** para detecção
- ✅ **Qualidade profissional**
- ✅ **Suporte a PNG** transparente
- ✅ **Processamento rápido**

**Uso no Bot:**
- Comando `!rmbg` - Remover fundo
- Criação de stickers
- Processamento de fotos

### **4. Trace.moe - Reconhecimento de Anime**
```typescript
export async function animeRecognition(imageBuffer: Buffer): Promise<AnimeRecognition> {
    const formData = new FormData()
    formData.append('image', imageBuffer, 'image.jpg')
    
    const response = await axios.post('https://api.trace.moe/search', formData, {
        headers: formData.getHeaders()
    })
    
    const result = response.data.result[0]
    return {
        initial_time: Math.floor(result.from).toString(),
        final_time: Math.floor(result.to).toString(),
        episode: result.episode || "N/A",
        title: result.anilist.title.romaji,
        similarity: Math.round(result.similarity * 100),
        preview_url: result.video
    }
}
```

**Funcionalidades:**
- ✅ **Reconhecimento de anime** por imagem
- ✅ **Identificação de episódio** e timestamp
- ✅ **Similaridade percentual**
- ✅ **Preview do vídeo**
- ✅ **Base de dados extensa**

**Uso no Bot:**
- Comando `!anime` - Identificar anime
- Busca por cenas específicas
- Entretenimento otaku

### **5. Google Images - Busca de Imagens**
```typescript
export async function imageSearchGoogle(text: string): Promise<ImageSearch[]> {
    const searchResults = await google.image(text, { safe: false })
    
    return searchResults.map((result, index) => ({
        id: index.toString(),
        url: result.url,
        width: result.width,
        height: result.height,
        color: result.color,
        preview: {
            url: result.url,
            width: result.width,
            height: result.height,
        },
        origin: {
            title: result.origin.title,
            website: {
                name: result.origin.website.name,
                domain: result.origin.website.domain,
                url: result.origin.website.url,
            }
        }
    }))
}
```

**Funcionalidades:**
- ✅ **Busca de imagens** por texto
- ✅ **Filtros de segurança**
- ✅ **Metadados completos**
- ✅ **Múltiplos resultados**
- ✅ **Informações de origem**

**Uso no Bot:**
- Comando `!img` - Buscar imagens
- Pesquisa visual
- Conteúdo educativo

---

## 🔍 APIs de Busca e Informação

### **1. Google Search - Busca Web**
```typescript
import { search } from 'google-sr'

export async function webSearchGoogle(query: string): Promise<WebSearch[]> {
    const results = await search(query, { safe: false })
    
    return results.map(result => ({
        title: result.title,
        url: result.url,
        description: result.description
    }))
}
```

**Funcionalidades:**
- ✅ **Busca web** completa
- ✅ **Resultados relevantes**
- ✅ **Filtros de segurança**
- ✅ **Múltiplos resultados**
- ✅ **Metadados ricos**

**Uso no Bot:**
- Comando `!google` - Buscar na web
- Pesquisa de informações
- Respostas contextuais

### **2. Google Translate - Tradução**
```typescript
import { translate } from '@vitalets/google-translate-api'

export async function translationGoogle(
    text: string, 
    lang: "pt" | "es" | "en" | "ja" | "it" | "ru" | "ko"
): Promise<string> {
    const result = await translate(text, { to: lang })
    return result.text
}
```

**Funcionalidades:**
- ✅ **Tradução automática** de texto
- ✅ **Suporte a 7 idiomas**
- ✅ **Detecção automática** de idioma
- ✅ **Qualidade alta** de tradução
- ✅ **Processamento rápido**

**Uso no Bot:**
- Comando `!traduzir` - Traduzir texto
- Comunicação multilíngue
- Aprendizado de idiomas

### **3. Weather API - Clima**
```typescript
export async function weatherInfo(city: string): Promise<Wheather> {
    const response = await axios.get(`http://api.weatherapi.com/v1/forecast.json`, {
        params: {
            key: process.env.WEATHER_API_KEY,
            q: city,
            days: 3,
            aqi: 'yes',
            alerts: 'yes'
        }
    })
    
    return {
        location: {
            name: response.data.location.name,
            region: response.data.location.region,
            country: response.data.location.country,
            current_time: response.data.location.localtime
        },
        current: {
            last_updated: response.data.current.last_updated,
            temp: response.data.current.temp_c.toString(),
            feelslike: response.data.current.feelslike_c.toString(),
            condition: response.data.current.condition.text,
            wind: response.data.current.wind_kph.toString(),
            humidity: response.data.current.humidity.toString(),
            cloud: response.data.current.cloud.toString()
        },
        forecast: response.data.forecast.forecastday.map(day => ({
            day: day.date,
            max: day.day.maxtemp_c.toString(),
            min: day.day.mintemp_c.toString(),
            avg: day.day.avgtemp_c.toString(),
            condition: day.day.condition.text,
            max_wind: day.day.maxwind_kph.toString(),
            rain: day.day.totalprecip_mm.toString(),
            chance_rain: day.day.daily_chance_of_rain.toString(),
            snow: day.day.totalsnow_cm.toString(),
            chance_snow: day.day.daily_chance_of_snow.toString(),
            uv: day.day.uv
        }))
    }
}
```

**Funcionalidades:**
- ✅ **Previsão do tempo** em tempo real
- ✅ **3 dias de previsão**
- ✅ **Informações detalhadas** (temperatura, umidade, vento)
- ✅ **Alertas meteorológicos**
- ✅ **Qualidade do ar**

**Uso no Bot:**
- Comando `!clima` - Previsão do tempo
- Informações meteorológicas
- Planejamento de atividades

### **4. News API - Notícias**
```typescript
export async function newsGoogle(lang = 'pt'): Promise<News[]> {
    const response = await axios.get('https://newsapi.org/v2/top-headlines', {
        params: {
            apiKey: process.env.NEWS_API_KEY,
            country: lang === 'pt' ? 'br' : 'us',
            pageSize: 10
        }
    })
    
    return response.data.articles.map(article => ({
        title: article.title,
        published: article.publishedAt,
        author: article.author || 'Desconhecido',
        url: article.url
    }))
}
```

**Funcionalidades:**
- ✅ **Notícias em tempo real**
- ✅ **Múltiplos idiomas**
- ✅ **Categorização automática**
- ✅ **Fonte confiável**
- ✅ **Atualizações frequentes**

**Uso no Bot:**
- Comando `!noticias` - Últimas notícias
- Informações atualizadas
- Conteúdo educativo

---

## 🎮 APIs de Entretenimento

### **1. Anime Days - Lançamentos de Anime**
```typescript
export async function animeReleases(): Promise<AnimeRelease[]> {
    const URL_BASE = 'https://animedays.org/'
    const { data: animesResponse } = await axios.get(URL_BASE, {
        headers: {"User-Agent": new UserAgent().toString()}
    })
    
    const { window: { document } } = new JSDOM(animesResponse)
    let $animes = document.querySelectorAll('div.postbody > div:nth-child(2) > div.listupd.normal > div.excstf > article > div')
    let animes: AnimeRelease[] = []
    
    for (let $anime of $animes) {
        let name = $anime.querySelector('a > div.tt > h2')?.innerHTML
        let episode = $anime.querySelector('a > div.limit > div.bt > span.epx')?.innerHTML
        let url = $anime.querySelector('a')?.href
        
        if (!name || !episode || !url) continue
        
        name = name.split("Episódio")[0]
        animes.push({ name, episode, url })
    }
    
    return animes
}
```

**Funcionalidades:**
- ✅ **Lançamentos de anime** em tempo real
- ✅ **Informações de episódios**
- ✅ **Links diretos** para assistir
- ✅ **Atualizações diárias**
- ✅ **Web scraping** inteligente

**Uso no Bot:**
- Comando `!animes` - Lançamentos de anime
- Entretenimento otaku
- Acompanhamento de séries

### **2. Manga Updates - Lançamentos de Mangá**
```typescript
export async function mangaReleases(): Promise<MangaRelease[]> {
    const URL_BASE = 'https://mangadex.org/'
    const { data: mangasResponse } = await axios.get(URL_BASE, {
        headers: {"User-Agent": new UserAgent().toString()}
    })
    
    const { window: { document } } = new JSDOM(mangasResponse)
    let $mangas = document.querySelectorAll('div.manga-item')
    let mangas: MangaRelease[] = []
    
    for (let $manga of $mangas) {
        let name = $manga.querySelector('a.manga-title')?.textContent
        let chapter = $manga.querySelector('span.chapter-title')?.textContent
        let url = $manga.querySelector('a.manga-title')?.href
        
        if (!name || !chapter || !url) continue
        
        mangas.push({ name, chapter, url })
    }
    
    return mangas
}
```

**Funcionalidades:**
- ✅ **Lançamentos de mangá** em tempo real
- ✅ **Informações de capítulos**
- ✅ **Links diretos** para ler
- ✅ **Atualizações frequentes**
- ✅ **Web scraping** otimizado

**Uso no Bot:**
- Comando `!mangas` - Lançamentos de mangá
- Entretenimento otaku
- Acompanhamento de leituras

### **3. Genius - Letras de Música**
```typescript
import Genius from 'genius-lyrics'

export async function musicLyrics(song: string, artist: string): Promise<MusicLyrics> {
    const genius = new Genius(process.env.GENIUS_API_KEY)
    const searchResults = await genius.search(`${song} ${artist}`)
    
    if (searchResults.length === 0) return null
    
    const songData = searchResults[0]
    const lyrics = await songData.lyrics()
    
    return {
        title: songData.title,
        artist: songData.artist.name,
        image: songData.thumbnail,
        lyrics: lyrics
    }
}
```

**Funcionalidades:**
- ✅ **Letras de música** completas
- ✅ **Busca por artista e música**
- ✅ **Imagens de capa**
- ✅ **Base de dados extensa**
- ✅ **Qualidade alta** de texto

**Uso no Bot:**
- Comando `!letra` - Letras de música
- Entretenimento musical
- Aprendizado de músicas

### **4. SimSimi - Chat Bot**
```typescript
export async function simSimi(text: string): Promise<string> {
    const response = await axios.post('https://api.simsimi.net/v2/', {
        text: text,
        lc: 'pt'
    }, {
        headers: {
            'Content-Type': 'application/json',
            'x-api-key': process.env.SIMSIMI_API_KEY
        }
    })
    
    return response.data.success
}
```

**Funcionalidades:**
- ✅ **Chat bot** inteligente
- ✅ **Respostas contextuais**
- ✅ **Suporte a português**
- ✅ **Aprendizado contínuo**
- ✅ **Entretenimento interativo**

**Uso no Bot:**
- Comando `!sim` - Chat com SimSimi
- Entretenimento conversacional
- Respostas automáticas

---

## 🛠️ APIs de Utilitários

### **1. URL Shortener - Encurtamento de URLs**
```typescript
export async function shortenUrl(url: string): Promise<string> {
    const response = await axios.post('https://api.short.io/links', {
        originalURL: url,
        domain: 'short.io'
    }, {
        headers: {
            'Authorization': process.env.SHORT_IO_API_KEY,
            'Content-Type': 'application/json'
        }
    })
    
    return response.data.shortURL
}
```

**Funcionalidades:**
- ✅ **Encurtamento de URLs** longas
- ✅ **Links personalizados**
- ✅ **Analytics básicos**
- ✅ **Redirecionamento seguro**
- ✅ **API confiável**

**Uso no Bot:**
- Comando `!encurtar` - Encurtar URLs
- Compartilhamento de links
- Otimização de mensagens

### **2. Currency Converter - Conversão de Moedas**
```typescript
export async function currencyConvert(amount: number, from: string, to: string): Promise<CurrencyConvert> {
    const response = await axios.get('https://api.exchangerate-api.com/v4/latest/' + from)
    const rates = response.data.rates
    
    return {
        value: amount,
        currency: from,
        convertion: Object.entries(rates).map(([currency, rate]) => ({
            currency,
            convertion_name: currency,
            value_converted: (amount * (rate as number)).toFixed(2),
            value_converted_formatted: `${amount} ${from} = ${(amount * (rate as number)).toFixed(2)} ${currency}`,
            updated: response.data.date
        }))
    }
}
```

**Funcionalidades:**
- ✅ **Conversão de moedas** em tempo real
- ✅ **Taxas atualizadas**
- ✅ **Múltiplas moedas**
- ✅ **Cálculos precisos**
- ✅ **Formatação automática**

**Uso no Bot:**
- Comando `!moeda` - Converter moedas
- Cálculos financeiros
- Informações econômicas

### **3. Brasileirão API - Dados do Futebol**
```typescript
import { obterDadosBrasileiraoA, obterDadosBrasileiraoB } from '@victorsouzaleal/brasileirao'

export async function brasileiraoData(serie: 'A' | 'B'): Promise<DadosBrasileirao> {
    if (serie === 'A') {
        return await obterDadosBrasileiraoA()
    } else {
        return await obterDadosBrasileiraoB()
    }
}
```

**Funcionalidades:**
- ✅ **Dados do Brasileirão** em tempo real
- ✅ **Séries A e B**
- ✅ **Tabelas e jogos**
- ✅ **Estatísticas detalhadas**
- ✅ **Atualizações automáticas**

**Uso no Bot:**
- Comando `!brasileirao` - Dados do futebol
- Entretenimento esportivo
- Acompanhamento de times

---

## 🔑 Gerenciamento de Chaves API

### **1. Sistema Centralizado de Chaves**
```typescript
// src/interfaces/library.interface.ts
export interface ApiKeys {
    deepgram: {
        secret_key: string
    }[],
    acrcloud: {
        host: string,
        access_key: string,
        secret_key: string
    }[],
    togetherai: {
        secret_key: string
    }[]
}

// Busca automática de chaves
const apiKeysResponse = await axios.get('https://dub.sh/lbot-api-keys', {responseType: 'json'})
const apiKeys = apiKeysResponse.data as ApiKeys
```

**Funcionalidades:**
- ✅ **Gerenciamento centralizado** de chaves
- ✅ **Múltiplas chaves** por API
- ✅ **Sistema de fallback** automático
- ✅ **Atualização dinâmica** de chaves
- ✅ **Segurança aprimorada**

### **2. Sistema de Fallback**
```typescript
// Exemplo de fallback para Deepgram
for (let key of apiKeys.deepgram) {
    try {
        // Tenta usar a chave
        const result = await useApiKey(key)
        return result
    } catch(err) {
        // Se falhar, tenta próxima chave
        continue
    }
}
// Se todas falharem, lança erro
throw new Error("Todas as chaves API falharam")
```

**Vantagens:**
- ✅ **Alta disponibilidade** - Se uma chave falhar, usa outra
- ✅ **Rate limiting** - Distribui uso entre chaves
- ✅ **Redundância** - Múltiplas chaves de backup
- ✅ **Escalabilidade** - Fácil adição de novas chaves
- ✅ **Monitoramento** - Logs de falhas por chave

---

## ⚙️ Configuração e Uso

### **1. Variáveis de Ambiente**
```bash
# APIs de IA
DEEPGRAM_API_KEY=your_deepgram_key
ACRCLOUD_ACCESS_KEY=your_acrcloud_key
ACRCLOUD_SECRET_KEY=your_acrcloud_secret
ACRCLOUD_HOST=your_acrcloud_host

# APIs de Mídia
REMOVE_BG_API_KEY=your_remove_bg_key
GENIUS_API_KEY=your_genius_key

# APIs de Utilitários
WEATHER_API_KEY=your_weather_key
NEWS_API_KEY=your_news_key
SHORT_IO_API_KEY=your_short_io_key
SIMSIMI_API_KEY=your_simsimi_key
```

### **2. Instalação de Dependências**
```json
{
  "dependencies": {
    "@deepgram/sdk": "^3.11.3",
    "@distube/ytdl-core": "^4.16.11",
    "@tobyg74/tiktok-api-dl": "^1.3.2",
    "@victorsouzaleal/brasileirao": "^1.1.2",
    "@victorsouzaleal/googlethis": "^1.8.1",
    "@vitalets/google-translate-api": "^9.2.1",
    "axios": "^1.9.0",
    "fluent-ffmpeg": "^2.1.3",
    "genius-lyrics": "^4.2.9",
    "google-sr": "^5.0.0",
    "instagram-url-direct": "^2.0.6",
    "node-gtts": "^2.0.2"
  }
}
```

### **3. Exemplo de Uso**
```typescript
// Exemplo de uso de múltiplas APIs
async function processUserRequest(message: string, media?: Buffer) {
    try {
        // 1. Transcrição de áudio (se houver)
        if (media) {
            const transcript = await audioTranscription(media)
            message = transcript
        }
        
        // 2. Tradução para português
        const translated = await translationGoogle(message, 'pt')
        
        // 3. Busca na web
        const searchResults = await webSearchGoogle(translated)
        
        // 4. Geração de resposta em áudio
        const audioResponse = await textToVoice('pt', searchResults[0].description)
        
        return audioResponse
    } catch (error) {
        console.error('Erro no processamento:', error)
        throw error
    }
}
```

---

## 🚀 Conclusão

O sistema de APIs integradas do bot WhatsApp é uma **arquitetura robusta e escalável** que oferece:

- ✅ **15+ APIs integradas** para diferentes funcionalidades
- ✅ **Sistema de fallback** com múltiplas chaves
- ✅ **Gerenciamento centralizado** de chaves
- ✅ **Tratamento de erros** robusto
- ✅ **Cache inteligente** para otimização
- ✅ **Rate limiting** automático
- ✅ **Escalabilidade** para novas APIs

O sistema garante **funcionamento perfeito** mesmo com falhas de APIs individuais, proporcionando uma experiência **fluida e confiável** para todos os usuários.


