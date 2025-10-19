# 🎬 Guia Completo: Como Funcionam Animes, Mangás, Séries e Filmes

## 📋 Índice
1. [Visão Geral](#visão-geral)
2. [Comandos Disponíveis](#comandos-disponíveis)
3. [Como Funcionam](#como-funcionam)
4. [APIs e Fontes de Dados](#apis-e-fontes-de-dados)
5. [Estrutura de Código](#estrutura-de-código)
6. [Fluxo de Execução](#fluxo-de-execução)
7. [Troubleshooting](#troubleshooting)
8. [Personalização](#personalização)

---

## 🔍 Visão Geral

O bot WhatsApp possui um sistema completo para buscar e exibir informações sobre:
- **Animes**: Últimos lançamentos de episódios
- **Mangás**: Últimos lançamentos de capítulos  
- **Filmes**: Tendências atuais
- **Séries**: Tendências atuais
- **Reconhecimento de Anime**: Identifica anime por imagem

Todos esses comandos estão na categoria **"utility"** e utilizam diferentes APIs e fontes de dados para obter as informações.

---

## 📱 Comandos Disponíveis

### **1. Animes** 
```
.animes
```
- **Função**: Exibe os últimos lançamentos de episódios de anime
- **Fonte**: https://animedays.org/
- **Categoria**: utility

### **2. Mangás**
```
.mangas
```
- **Função**: Exibe os últimos lançamentos de capítulos de mangá
- **Fonte**: https://mangabr.net/
- **Categoria**: utility

### **3. Filmes**
```
.filmes
```
- **Função**: Exibe as tendências atuais de filmes
- **Fonte**: The Movie Database (TMDB) API
- **Categoria**: utility

### **4. Séries**
```
.series
```
- **Função**: Exibe as tendências atuais de séries
- **Fonte**: The Movie Database (TMDB) API
- **Categoria**: utility

### **5. Reconhecimento de Anime**
```
.qualanime
```
- **Função**: Identifica anime pela imagem enviada
- **Fonte**: Trace.moe API
- **Categoria**: utility
- **Requisito**: Deve ser usado com uma imagem

---

## ⚙️ Como Funcionam

### **1. Comando de Animes**

```typescript
// src/commands/utility.functions.commands.ts
export async function animesCommand(client: WASocket, botInfo: Bot, message: Message, group? : Group){
    const animes = await miscUtil.animeReleases()
    let replyText = utilityCommands.animes.msgs.reply_title

    animes.forEach((anime)=>{
        replyText += buildText(utilityCommands.animes.msgs.reply_item, anime.name.trim(), anime.episode, anime.url)
    })

    await waUtil.replyText(client, message.chat_id, replyText, message.wa_message, {expiration: message.expiration})
}
```

**Fluxo:**
1. Chama `miscUtil.animeReleases()` para buscar dados
2. Monta o texto de resposta com título e itens
3. Envia a resposta formatada

### **2. Comando de Mangás**

```typescript
export async function mangasCommand(client: WASocket, botInfo: Bot, message: Message, group? : Group){
    const mangas = await miscUtil.mangaReleases()
    let replyText = utilityCommands.mangas.msgs.reply_title

    mangas.forEach((manga)=>{
        replyText += buildText(utilityCommands.mangas.msgs.reply_item, manga.name.trim(), manga.chapter, manga.url)
    })

    await waUtil.replyText(client, message.chat_id, replyText, message.wa_message, {expiration: message.expiration})
}
```

### **3. Comando de Filmes**

```typescript
export async function filmesCommand(client: WASocket, botInfo: Bot, message: Message, group? : Group){
    let movieTrendings = await miscUtil.moviedbTrendings("movie")
    await waUtil.replyText(client, message.chat_id, buildText(utilityCommands.filmes.msgs.reply, movieTrendings), message.wa_message, {expiration: message.expiration})
}
```

### **4. Comando de Séries**

```typescript
export async function seriesCommand(client: WASocket, botInfo: Bot, message: Message, group? : Group){
    let movieTrendings = await miscUtil.moviedbTrendings("tv")
    await waUtil.replyText(client, message.chat_id, buildText(utilityCommands.series.msgs.reply, movieTrendings), message.wa_message, {expiration: message.expiration})
}
```

### **5. Reconhecimento de Anime**

```typescript
export async function qualanimeCommand(client: WASocket, botInfo: Bot, message: Message, group? : Group){
    const messageData = {
        type: (message.isQuoted)? message.quotedMessage?.type : message.type,
        message: (message.isQuoted)? message.quotedMessage?.wa_message : message.wa_message
    }

    if (messageData.type != "imageMessage") {
        throw new Error(messageErrorCommandUsage(botInfo.prefix, message))
    } else if (!messageData.message) {
        throw new Error(utilityCommands.qualanime.msgs.error_message)
    }
    
    await waUtil.replyText(client, message.chat_id, utilityCommands.qualanime.msgs.wait, message.wa_message, {expiration: message.expiration})
    const imageBuffer = await downloadMediaMessage(messageData.message, "buffer", {})
    const animeInfo = await imageUtil.animeRecognition(imageBuffer)

    if (!animeInfo) {
        throw new Error(utilityCommands.qualanime.msgs.error_not_found)
    } else if (animeInfo.similarity < 87) {
        throw new Error(utilityCommands.qualanime.msgs.error_similarity)
    }

    const videoBuffer = await convertVideoToWhatsApp('url', animeInfo.preview_url)
    const replyText = buildText(utilityCommands.qualanime.msgs.reply, animeInfo.title, animeInfo.episode || "---", animeInfo.initial_time, animeInfo.final_time, animeInfo.similarity, animeInfo.preview_url)
    await waUtil.replyFileFromBuffer(client, message.chat_id, 'videoMessage', videoBuffer, replyText, message.wa_message, {expiration: message.expiration, mimetype: 'video/mp4'})
}
```

---

## 🌐 APIs e Fontes de Dados

### **1. Animes - AnimeDays.org**

```typescript
// src/utils/misc.util.ts
export async function animeReleases(){
    try {
        const URL_BASE = 'https://animedays.org/'
        const {data : animesResponse} = await axios.get(URL_BASE, {headers: {"User-Agent": new UserAgent().toString()}})
        const { window : { document } } = new JSDOM(animesResponse)
        let $animes = document.querySelectorAll('div.postbody > div:nth-child(2) > div.listupd.normal > div.excstf > article > div')
        let animes : AnimeRelease[] = []

        for (let $anime of $animes){
            let name = $anime.querySelector('a > div.tt > h2')?.innerHTML
            let episode = $anime.querySelector('a > div.limit > div.bt > span.epx')?.innerHTML
            let url = $anime.querySelector('a')?.href

            if (!name || !episode || !url){
                continue
            } 

            name = name.split("Episódio")[0]
            animes.push({
                name,
                episode,
                url
            })
        }
        
        return animes
    } catch(err){
        showConsoleLibraryError(err, 'animeReleases')
        throw new Error(botTexts.library_error)
    }
}
```

**Como funciona:**
- Faz scraping do site AnimeDays.org
- Usa JSDOM para parsear HTML
- Extrai nome, episódio e URL de cada anime
- Retorna array com os dados

### **2. Mangás - MangaBR.net**

```typescript
export async function mangaReleases(){
    try {
        const URL_BASE = 'https://mangabr.net/'
        const {data : mangasResponse} = await axios.get(URL_BASE, {headers: {"User-Agent": new UserAgent().toString()}})
        const { window : { document } } = new JSDOM(mangasResponse)
        let $mangas = document.querySelectorAll('div.col-6.col-sm-3.col-md-3.col-lg-2.p-1')
        let mangas : MangaRelease[] = []

        for (let $manga of $mangas){
            let name = $manga.querySelector('h3.chapter-title > span.series-name')?.innerHTML.trim()
            let chapter = $manga.querySelector('h3.chapter-title > span.chapter-name')?.innerHTML.trim()
            let url = `https://mangabr.net${$manga.querySelector('a.link-chapter')?.getAttribute('href')}`
            
            if (!name || !chapter){
                continue
            }

            mangas.push({
                name,
                chapter,
                url
            })
        }

        return mangas
    } catch(err){
        showConsoleLibraryError(err, 'mangaReleases')
        throw new Error(botTexts.library_error)
    }
}
```

### **3. Filmes e Séries - The Movie Database (TMDB)**

```typescript
export async function moviedbTrendings(type : 'movie' | 'tv' = "movie"){
    try {
        let num = 0
        const BASE_URL = `https://api.themoviedb.org/3/trending/${type}/day?api_key=6618ac868ff51ffa77d586ee89223f49&language=pt-BR`
        const {data : movieDbResponse} = await axios.get(BASE_URL)
        const trendings : string = movieDbResponse.results.map((item: { title: string; name: string; overview: string })=>{
            num++
            return `${num}°: *${item.title || item.name}.*\n\`Sinopse:\` ${item.overview} \n`
        }).join('\n')

        return trendings
    } catch(err) {
        showConsoleLibraryError(err, 'moviedbTrendings')
        throw new Error(botTexts.library_error)
    }
}
```

**Como funciona:**
- Usa API oficial do TMDB
- Busca tendências do dia
- Suporta filmes (`movie`) e séries (`tv`)
- Retorna lista formatada com sinopse

### **4. Reconhecimento de Anime - Trace.moe**

```typescript
// src/utils/image.util.ts
export async function animeRecognition(imageBuffer : Buffer){ 
    try {
        const URL_BASE = 'https://api.trace.moe/search?anilistInfo'
        const requestConfig = {
            method: "POST",
            body: imageBuffer,
            headers: { 
                "Content-type": "image/jpeg" 
            },
        }

        const animesResponse = await fetch(URL_BASE, requestConfig).catch((err)=>{
            if (err.status == 429){
                throw new Error('Too many requests at moment.')
            } else if (err.status == 400){
                return null
            } else {
                throw err
            }
        })

        if(!animesResponse) {
            return null
        }

        const {result : animes} = await animesResponse.json()
        const msInitial = Math.round(animes[0].from * 1000) 
        const msFinal = Math.round(animes[0].to * 1000)
        const animeInfo : AnimeRecognition = {
            initial_time : format(msInitial),
            final_time: format(msFinal),
            episode: animes[0].episode,
            title: animes[0].anilist.title.english || animes[0].anilist.title.romaji,
            similarity: parseInt((animes[0].similarity * 100).toFixed(2)),
            preview_url: animes[0].video
        }

        return animeInfo
    } catch(err){
        showConsoleLibraryError(err, 'animeRecognition')
        throw new Error(botTexts.library_error)
    }
}
```

**Como funciona:**
- Envia imagem para API Trace.moe
- Recebe informações do anime identificado
- Retorna título, episódio, tempo da cena, similaridade e preview
- Requer similaridade mínima de 87%

---

## 📁 Estrutura de Código

### **1. Arquivos de Comandos**

```
src/commands/
├── utility.list.commands.ts      # Lista e configurações dos comandos
└── utility.functions.commands.ts # Implementação das funções
```

### **2. Arquivos de Utilitários**

```
src/utils/
├── misc.util.ts                  # Funções para animes, mangás, filmes, séries
└── image.util.ts                 # Função de reconhecimento de anime
```

### **3. Interfaces**

```typescript
// src/interfaces/library.interface.ts
export interface AnimeRelease {
    name: string
    episode: string
    url: string
}

export interface MangaRelease {
    name: string
    chapter: string
    url: string
}

export interface AnimeRecognition {
    initial_time: string
    final_time: string
    episode: string | null
    title: string
    similarity: number
    preview_url: string
}
```

---

## 🔄 Fluxo de Execução

### **1. Recepção do Comando**

```mermaid
graph TD
    A[Usuário envia comando] --> B[messageReceived]
    B --> C[formatWAMessage]
    C --> D[handlePrivateMessage/GroupMessage]
    D --> E[commandInvoker]
    E --> F[Identifica categoria utility]
    F --> G[Executa função do comando]
```

### **2. Processamento de Dados**

```mermaid
graph TD
    A[Função do comando] --> B[Chama miscUtil]
    B --> C[Faz requisição HTTP]
    C --> D[Processa dados]
    D --> E[Formata resposta]
    E --> F[Envia para usuário]
```

### **3. Exemplo Completo - Comando Animes**

```mermaid
sequenceDiagram
    participant U as Usuário
    participant B as Bot
    participant A as AnimeDays.org
    participant W as WhatsApp

    U->>B: .animes
    B->>A: GET https://animedays.org/
    A->>B: HTML Response
    B->>B: Parse HTML com JSDOM
    B->>B: Extrai dados dos animes
    B->>B: Formata mensagem
    B->>W: Envia resposta
    W->>U: Exibe lista de animes
```

---

## 🚨 Troubleshooting

### **1. Comando Não Funciona**

**Problema**: Comando não responde
**Soluções**:
- Verificar se o comando está registrado em `utility.list.commands.ts`
- Verificar se a função está implementada em `utility.functions.commands.ts`
- Verificar logs de erro no console

### **2. Erro de API**

**Problema**: "Erro de biblioteca" ou timeout
**Soluções**:
- Verificar conexão com internet
- Verificar se as APIs estão funcionando
- Verificar rate limits das APIs

### **3. Reconhecimento de Anime Não Funciona**

**Problema**: "Similaridade muito baixa" ou "nenhum anime encontrado"
**Soluções**:
- Usar imagem de cena válida de anime
- Evitar wallpapers ou imagens editadas
- Verificar qualidade da imagem
- Similaridade mínima: 87%

### **4. Dados Não Atualizados**

**Problema**: Animes/mangás desatualizados
**Soluções**:
- Os sites podem ter mudado estrutura
- Verificar seletores CSS no código
- Atualizar User-Agent se necessário

---

## 🛠️ Personalização

### **1. Adicionar Novo Site de Animes**

```typescript
// src/utils/misc.util.ts
export async function animeReleasesCustom(){
    try {
        const URL_BASE = 'https://seu-site-de-animes.com/'
        const {data : response} = await axios.get(URL_BASE, {headers: {"User-Agent": new UserAgent().toString()}})
        const { window : { document } } = new JSDOM(response)
        
        // Ajustar seletores CSS conforme o site
        let $animes = document.querySelectorAll('seu-seletor-aqui')
        let animes : AnimeRelease[] = []

        for (let $anime of $animes){
            let name = $anime.querySelector('seletor-nome')?.innerHTML
            let episode = $anime.querySelector('seletor-episodio')?.innerHTML
            let url = $anime.querySelector('seletor-url')?.href

            if (!name || !episode || !url){
                continue
            } 

            animes.push({
                name: name.trim(),
                episode: episode.trim(),
                url: url
            })
        }
        
        return animes
    } catch(err){
        showConsoleLibraryError(err, 'animeReleasesCustom')
        throw new Error(botTexts.library_error)
    }
}
```

### **2. Modificar Formato de Resposta**

```typescript
// src/commands/utility.list.commands.ts
const utilityCommands = {
    animes: {
        guide: `Ex: *{$p}animes* - Exibe os ultimos lançamentos de episódios de anime.\n`,
        msgs: {
            reply_title: '🇯🇵 *Lançamento de animes*\n\n',
            reply_item: '*{$1}*\n'+
            '- *Episódio*: {$2} \n'+
            '- *Link*: {$3} \n\n'
        },
        function: utilityFunctions.animesCommand
    }
}
```

### **3. Adicionar Filtros**

```typescript
export async function animesCommand(client: WASocket, botInfo: Bot, message: Message, group? : Group){
    const animes = await miscUtil.animeReleases()
    
    // Filtrar apenas os primeiros 5 animes
    const limitedAnimes = animes.slice(0, 5)
    
    let replyText = utilityCommands.animes.msgs.reply_title

    limitedAnimes.forEach((anime)=>{
        replyText += buildText(utilityCommands.animes.msgs.reply_item, anime.name.trim(), anime.episode, anime.url)
    })

    await waUtil.replyText(client, message.chat_id, replyText, message.wa_message, {expiration: message.expiration})
}
```

### **4. Adicionar Cache**

```typescript
import NodeCache from 'node-cache'

const cache = new NodeCache({ stdTTL: 300 }) // 5 minutos

export async function animesCommand(client: WASocket, botInfo: Bot, message: Message, group? : Group){
    let animes = cache.get('animes')
    
    if (!animes) {
        animes = await miscUtil.animeReleases()
        cache.set('animes', animes)
    }
    
    let replyText = utilityCommands.animes.msgs.reply_title

    animes.forEach((anime)=>{
        replyText += buildText(utilityCommands.animes.msgs.reply_item, anime.name.trim(), anime.episode, anime.url)
    })

    await waUtil.replyText(client, message.chat_id, replyText, message.wa_message, {expiration: message.expiration})
}
```

---

## 📊 Monitoramento

### **1. Logs de Comando**

```typescript
// Os comandos já possuem logs automáticos
showCommandConsole(message.isGroupMsg, "UTILIDADE", message.command, "#de9a07", message.t, message.pushname, group?.name)
```

### **2. Métricas de Uso**

```typescript
// Adicionar contadores personalizados
export async function animesCommand(client: WASocket, botInfo: Bot, message: Message, group? : Group){
    // Incrementar contador de uso
    await incrementAnimeCommandUsage()
    
    const animes = await miscUtil.animeReleases()
    // ... resto da função
}
```

---

## 🎯 Conclusão

O sistema de animes, mangás, séries e filmes do bot é robusto e bem estruturado:

- ✅ **4 comandos principais** funcionais
- ✅ **APIs confiáveis** (TMDB, Trace.moe)
- ✅ **Scraping eficiente** (AnimeDays, MangaBR)
- ✅ **Tratamento de erros** completo
- ✅ **Reconhecimento de anime** por imagem
- ✅ **Formatação consistente** das respostas

Para manter o sistema funcionando:
1. **Monitore** as APIs regularmente
2. **Atualize** seletores CSS se sites mudarem
3. **Verifique** rate limits das APIs
4. **Teste** comandos periodicamente

Seguindo este guia, você conseguirá entender, manter e personalizar completamente o sistema de entretenimento do seu bot! 🚀
