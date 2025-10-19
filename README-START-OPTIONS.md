# 🚀 Amanda Bot V3.2 - Opções de Inicialização

## 📋 Opções Disponíveis

### 1. **🚀 Início Simples (Recomendado)**
```bash
node start-bot-simple.js
```
- Usa o sistema de inicialização padrão
- Conecta usando `auth_info_baileys`
- Mais estável e confiável

### 2. **🔍 Seletor de Conexão**
```bash
node start-bot-selector.js
```
- Mostra todas as conexões disponíveis
- Lista opções da pasta `chaves`
- Inicia com conexão padrão

### 3. **🔗 Conexão Individual**
```bash
node start-individual-bot.js
```
- Usa SimpleConnection diretamente
- Mais controle sobre a conexão
- Ideal para debugging

### 4. **🌐 Múltiplas Conexões**
```bash
node test-multi-bot.js
```
- Conecta todas as pastas `auth_bot*`
- Múltiplos bots simultâneos
- Para uso avançado

## 🎯 **Recomendação**

Para uso **individual** (uma conexão por vez), use:

```bash
node start-bot-simple.js
```

Este é o método mais simples e confiável para rodar o bot com uma única conexão.

## 📱 Processo de Conexão

1. **Execute o script**: `node start-bot-simple.js`
2. **Aguarde o QR code**: Será exibido no terminal
3. **Escaneie com WhatsApp**: Use o app do celular
4. **Bot conectado**: Pronto para receber comandos!

## 🔧 Estrutura de Credenciais

O bot procura credenciais nesta ordem:

1. **`auth_info_baileys/`** (padrão)
2. **`../chaves/auth_bot1/`** (se existir)
3. **`../chaves/auth_bot2/`** (se existir)
4. **E assim por diante...**

## 💡 Dicas

- **Primeira vez**: Use `start-bot-simple.js`
- **Múltiplos bots**: Use `test-multi-bot.js`
- **Debugging**: Use `start-individual-bot.js`
- **Exploração**: Use `start-bot-selector.js`

---

**🎉 Escolha a opção que melhor se adapta ao seu uso!**
