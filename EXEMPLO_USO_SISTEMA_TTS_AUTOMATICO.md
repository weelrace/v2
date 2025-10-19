# 🎵 EXEMPLO DE USO - SISTEMA TTS AUTOMÁTICO

## 📋 RESUMO DAS IMPLEMENTAÇÕES

### ✅ **COMPONENTES CRIADOS:**

1. **`src/services/TTSService.ts`** - ✅ **IMPLEMENTADO**
   - Serviço principal de TTS com API Gemini 2.0 Flash
   - Contador automático a cada 3 mensagens
   - Cache inteligente e limpeza automática
   - Suporte a personalidades dinâmicas

2. **`src/commands/admin/TTSCommandV2.ts`** - ✅ **IMPLEMENTADO**
   - Comando de administração completo
   - Testes, estatísticas e limpeza
   - Interface amigável para administradores

3. **`src/core/v2/MessageHandlerV2.ts`** - ✅ **INTEGRADO**
   - Lógica de TTS automático integrada
   - Detecção de solicitações manuais
   - Suporte a personalidades por grupo

4. **`src/config/container-v2.ts`** - ✅ **CONFIGURADO**
   - Bindings do TTSService e TTSCommandV2
   - Injeção de dependência configurada

---

## 🎯 **FUNCIONALIDADES IMPLEMENTADAS:**

### **1. TTS Automático**
- **Intervalo**: A cada 3 mensagens nos grupos
- **Personalidade**: Usa a personalidade ativa do grupo
- **Voz**: Leda (jovem e vibrante)
- **Formato**: MP3 otimizado para WhatsApp

### **2. TTS Manual**
- **Triggers**: "responda em áudio", "fale em áudio", "quero ouvir", etc.
- **Resposta**: Áudio personalizado baseado na solicitação
- **Contexto**: Mantém a personalidade do grupo

### **3. Comandos de Administração**
- **`!tts status`** - Status do sistema
- **`!tts teste`** - Teste completo
- **`!tts teste-simples`** - Teste básico
- **`!tts limpar`** - Limpeza de arquivos
- **`!tts stats`** - Estatísticas detalhadas
- **`!tts reset`** - Reset de contadores

---

## 🔧 **COMO USAR:**

### **1. Configuração Inicial**
```bash
# Instalar dependências
npm install axios @whiskeysockets/baileys inversify reflect-metadata

# Instalar FFmpeg (obrigatório)
# Windows
choco install ffmpeg

# Ubuntu
sudo apt install ffmpeg

# macOS
brew install ffmpeg
```

### **2. Variáveis de Ambiente**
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

### **3. Uso Automático**
```
Grupo: "Oi pessoal!"
Usuário: "Como estão?"
Usuário: "Tudo bem?"
Amanda: [Envia áudio automaticamente] "Oi pessoal! Como vocês estão? Espero que estejam bem! 😊"
```

### **4. Uso Manual**
```
Usuário: "Amanda, responda em áudio"
Amanda: [Envia áudio] "Oi! Você pediu para eu falar em áudio. Como posso ajudar? 😊"
```

### **5. Comandos de Administração**
```
Admin: "!tts status"
Amanda: "🎵 STATUS DO SISTEMA TTS
📊 Estatísticas do Grupo:
• Mensagens processadas: 15
• Próxima resposta em áudio: 1 mensagens
• Intervalo de áudio: A cada 3 mensagens

🎤 Voz Disponível:
• Leda (Jovem e Vibrante)"
```

---

## 🎭 **PERSONALIDADES SUPORTADAS:**

### **Personalidades Disponíveis:**
- `padrao` - A Padrão (Carioca Sexy)
- `amante` - A Amante
- `casada` - A Casada Safada
- `desviada` - A Desviada
- `macumbeira` - A Macumbeira
- `cartomante` - A Cartomante 1.99
- E mais 20+ personalidades...

### **Exemplo de Prompt TTS:**
```
Você é Amanda, uma assistente de WhatsApp com personalidade padrao.

[A personalidade padrão é uma carioca sexy, carismática e divertida...]

Agora, leia o seguinte texto com a personalidade definida, usando a voz Leda (jovem e vibrante), e adicione naturalmente:

DETALHES SONOROS E EXPRESSÕES:
- SUSPIROS: *suspiro*, *suspiro leve*, *suspiro de alívio* quando apropriado
- RISO: *riso*, *risadinha*, *riso gostoso*, *riso de nervoso* quando engraçado
- EMOÇÕES: *sorriso*, *carinho*, *empolgação*, *surpresa*, *curiosidade*
- PAUSAS: Use pausas naturais para dar ritmo e dramaticidade
- TOM: Mantenha o tom jovem e vibrante da Leda
- NATURALIDADE: Fale como uma pessoa real, não robótica

Texto: "Oi pessoal! Como vocês estão? Espero que estejam bem! 😊"
```

---

## 📊 **ESTATÍSTICAS E MONITORAMENTO:**

### **Métricas Disponíveis:**
- **Grupos ativos**: Número de grupos com TTS ativo
- **Total de mensagens**: Mensagens processadas
- **Áudios gerados**: Total de áudios criados
- **Tempo médio de resposta**: Latência da API
- **Taxa de cache**: % de áudios servidos do cache
- **Última limpeza**: Timestamp da limpeza automática

### **Comando de Estatísticas:**
```
Admin: "!tts stats"
Amanda: "📊 ESTATÍSTICAS DETALHADAS DO TTS

🌍 Cobertura:
• Grupos ativos: 15
• Total de mensagens: 1,247
• Áudios gerados: 89

📈 Performance:
• Tempo médio de resposta: 2,340ms
• Taxa de cache: 23%
• Tamanho do cache: 12 respostas

🎵 Configurações:
• Intervalo de áudio: 3 mensagens
• Vozes disponíveis: leda
• Última limpeza: 15/01/2024 14:30:25"
```

---

## 🚀 **BENEFÍCIOS OBTIDOS:**

### **✅ Experiência Mais Rica:**
- Amanda responde em áudio naturalmente
- Voz jovem e vibrante (Leda)
- Personalidades dinâmicas por grupo
- Respostas contextuais e expressivas

### **✅ Sistema Inteligente:**
- Cache automático para performance
- Limpeza automática de arquivos
- Rate limiting integrado
- Fallback para múltiplas API keys

### **✅ Administração Completa:**
- Comandos de teste e diagnóstico
- Estatísticas detalhadas
- Reset de contadores
- Limpeza manual de cache

### **✅ Integração Perfeita:**
- Funciona com sistema de personalidades
- Integrado ao MessageHandlerV2
- Suporte a grupos e privado
- Compatível com Baileys V7

---

## 🎉 **RESULTADO FINAL:**

**🚀 A Amanda Bot V3.2 agora tem sistema TTS automático completo!**

- ✅ **TTS automático** a cada 3 mensagens
- ✅ **TTS manual** por solicitação
- ✅ **Personalidades dinâmicas** por grupo
- ✅ **Cache inteligente** para performance
- ✅ **Comandos de administração** completos
- ✅ **Estatísticas detalhadas** para monitoramento
- ✅ **Integração perfeita** com sistema existente

**🎵 A experiência do usuário está muito mais rica e interativa!** 🎉
