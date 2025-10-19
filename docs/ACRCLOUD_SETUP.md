# 🎵 Configuração da ACRCloud - Identificação de Música

## 📋 Visão Geral

A ACRCloud é um serviço de identificação de música que permite reconhecer músicas a partir de arquivos de áudio. O Amanda Bot V2 utiliza este serviço no comando `!qualmusica` para identificar músicas enviadas pelos usuários.

## 🔑 Credenciais Configuradas

### Host
```
identify-nos-oeste-2.acrcloud.com
```

### Chave de Acesso
```
e593bda7f13958ab8a1c286ccbd1be21
```

### Chave Secreta
```
yvXSrx3D0AnNS7lxb3xBawOzaH6QMv7FzeCTdc0C
```

## 📁 Arquivos de Configuração Atualizados

### 1. Configuração de Produção
- **Arquivo**: `config/production.env`
- **Variáveis adicionadas**:
  - `ACRCLOUD_HOST=identify-nos-oeste-2.acrcloud.com`
  - `ACRCLOUD_ACCESS_KEY=e593bda7f13958ab8a1c286ccbd1be21`
  - `ACRCLOUD_SECRET=yvXSrx3D0AnNS7lxb3xBawOzaH6QMv7FzeCTdc0C`

### 2. Configuração Local
- **Arquivo**: `config/local.env`
- **Variáveis adicionadas**: Mesmas da produção

### 3. Configuração Otimizada
- **Arquivo**: `config/api-keys-optimized.json`
- **Seção adicionada**:
```json
{
  "acrcloud": {
    "host": "identify-nos-oeste-2.acrcloud.com",
    "access_key": "e593bda7f13958ab8a1c286ccbd1be21",
    "secret_key": "yvXSrx3D0AnNS7lxb3xBawOzaH6QMv7FzeCTdc0C",
    "timeout_ms": 30000,
    "retry_attempts": 3
  }
}
```

### 4. Kubernetes Secret
- **Arquivo**: `k8s/secret.yaml`
- **Valores em Base64**:
  - `ACRCLOUD_HOST`: `aWRlbnRpZnktbm9zLW9lc3RlLTIuYWNyY2xvdWQuY29t`
  - `ACRCLOUD_ACCESS_KEY`: `ZTU5M2JkYTdmMTM5NThhYmFhMWMyODZjY2JkMWJlMjE=`
  - `ACRCLOUD_SECRET`: `eXZYU3J4M0QwQW5OUzdseGIzeEJhd096YUg2UU12N0Z6ZUNUZGMwQw==`

### 5. Kubernetes ConfigMap
- **Arquivo**: `k8s/configmap.yaml`
- **Configurações adicionadas**:
  - `ACRCLOUD_HOST`: `"identify-nos-oeste-2.acrcloud.com"`
  - `ACRCLOUD_TIMEOUT_MS`: `"30000"`
  - `ACRCLOUD_RETRY_ATTEMPTS`: `"3"`

## 🔧 Implementação no Código

### Comando QualMusicaCommandV2
O comando `!qualmusica` utiliza a ACRCloud como API alternativa quando a API principal do Shazam falha.

**Localização**: `src/commands/music/QualMusicaCommandV2.ts`

**Método**: `callAlternativeMusicAPI()`

### Como Funciona
1. O usuário envia um áudio com o comando `!qualmusica`
2. O bot tenta identificar a música usando a API do Shazam
3. Se falhar, usa a ACRCloud como fallback
4. Retorna informações da música identificada

## 🚀 Como Usar

### Para Usuários
```
!qualmusica (enviando áudio)
!shazam (enviando áudio)
```

### Para Desenvolvedores
As credenciais são carregadas automaticamente das variáveis de ambiente:
```typescript
const host = process.env.ACRCLOUD_HOST || 'identify-us-west-2.acrcloud.com';
const accessKey = process.env.ACRCLOUD_ACCESS_KEY || 'your-key';
const secret = process.env.ACRCLOUD_SECRET || 'your-secret';
```

## 🔒 Segurança

- As credenciais são armazenadas em variáveis de ambiente
- No Kubernetes, são armazenadas como secrets criptografados
- Nunca commitar credenciais diretamente no código
- Usar diferentes credenciais para desenvolvimento e produção

## 📊 Monitoramento

O sistema inclui:
- Timeout de 30 segundos para requisições
- 3 tentativas de retry em caso de falha
- Logs detalhados para debugging
- Fallback para outras APIs de identificação

## 🛠️ Troubleshooting

### Problemas Comuns
1. **Timeout**: Aumentar `ACRCLOUD_TIMEOUT_MS`
2. **Falha de autenticação**: Verificar credenciais
3. **Rate limit**: Implementar cooldown entre requisições

### Logs
Verificar logs do comando para identificar problemas:
```bash
grep "QualMusicaCommandV2" logs/combined.log
```

## 📈 Próximos Passos

1. Implementar cache de resultados
2. Adicionar métricas de performance
3. Implementar rate limiting
4. Adicionar suporte a mais formatos de áudio
