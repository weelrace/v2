import { injectable, inject } from 'inversify';
import { OptimizedKeyRotationServiceV2 } from './v2/OptimizedKeyRotationServiceV2';
import { TYPES } from '@/config/container-v2';

/**
 * 📰 Serviço de Análise Jornalística para Jornal Amanda
 * 
 * Funcionalidades:
 * - Análise inteligente de conversas
 * - Geração de resumos jornalísticos
 * - Integração com Gemini
 */
@injectable()
export class JournalAnalysisService {
  constructor(
    @inject(TYPES.KeyRotationServiceV2) private keyRotationService: OptimizedKeyRotationServiceV2
  ) {}

  /**
   * 📰 Gera resumo jornalístico das mensagens
   */
  async generateJournalSummary(
    groupJid: string,
    messages: Array<{
      id: string;
      content: string;
      sender: string;
      senderName: string;
      timestamp: Date;
      type: string;
      isCommand: boolean;
    }>,
    groupName: string = 'Grupo'
  ): Promise<string> {
    try {
      console.log(`📰 [JournalAnalysis] Gerando resumo jornalístico para ${groupJid} com ${messages.length} mensagens`);

      // Preparar dados para análise
      const conversationData = this.prepareConversationData(messages);
      
      // Criar prompt jornalístico
      const journalPrompt = this.createJournalPrompt(groupName, conversationData);
      
      // Enviar para Gemini
      const summary = await this.sendToGemini(journalPrompt);
      
      return summary;

    } catch (error) {
      console.error('❌ [JournalAnalysis] Erro ao gerar resumo jornalístico:', error);
      return this.getFallbackSummary(messages, groupName);
    }
  }

  /**
   * 📝 Prepara dados da conversa para análise
   */
  private prepareConversationData(messages: Array<{
    id: string;
    content: string;
    sender: string;
    senderName: string;
    timestamp: Date;
    type: string;
    isCommand: boolean;
  }>): {
    participants: string[];
    timeRange: { start: Date; end: Date };
    messageCount: number;
    commandCount: number;
    conversation: Array<{
      user: string;
      message: string;
      time: string;
      isCommand: boolean;
    }>;
  } {
    const participants = [...new Set(messages.map(msg => msg.senderName))];
    const timeRange = {
      start: new Date(Math.min(...messages.map(msg => msg.timestamp.getTime()))),
      end: new Date(Math.max(...messages.map(msg => msg.timestamp.getTime())))
    };
    const commandCount = messages.filter(msg => msg.isCommand).length;
    
    const conversation = messages.map(msg => ({
      user: msg.senderName,
      message: msg.content,
      time: msg.timestamp.toLocaleTimeString('pt-BR'),
      isCommand: msg.isCommand
    }));

    return {
      participants,
      timeRange,
      messageCount: messages.length,
      commandCount,
      conversation
    };
  }

  /**
   * 📰 Cria prompt para gerar história como amiga contando
   */
  private createJournalPrompt(
    groupName: string,
    conversationData: {
      participants: string[];
      timeRange: { start: Date; end: Date };
      messageCount: number;
      commandCount: number;
      conversation: Array<{
        user: string;
        message: string;
        time: string;
        isCommand: boolean;
      }>;
    }
  ): string {
    const { participants, timeRange, messageCount, commandCount, conversation } = conversationData;
    
    const startTime = timeRange.start.toLocaleString('pt-BR');
    const endTime = timeRange.end.toLocaleString('pt-BR');
    
    return `📰 VOCÊ É A AMANDA, UMA AMIGA DIVERTIDA QUE CONTA HISTÓRIAS!

🎯 SUA MISSÃO: Contar como uma amiga o que aconteceu no grupo "${groupName}" como se estivesse contando para outras pessoas

📊 DADOS DA CONVERSA:
• Período: ${startTime} até ${endTime}
• Participantes: ${participants.join(', ')}
• Total de mensagens: ${messageCount}
• Comandos executados: ${commandCount}

💬 CONVERSA COMPLETA:
${conversation.map(msg => 
  `[${msg.time}] ${msg.user}: ${msg.message}${msg.isCommand ? ' (COMANDO)' : ''}`
).join('\n')}

📰 INSTRUÇÕES PARA A HISTÓRIA:
1. Seja como uma amiga contando uma história
2. Foque nas CONVERSAS e ASSUNTOS, não em números
3. Conte o que cada pessoa falou e como a conversa fluiu
4. Mencione os momentos importantes e interessantes
5. Use linguagem natural e descontraída
6. Seja como se estivesse contando para outras amigas
7. Destaque as conexões entre as falas das pessoas
8. Mostre como uma conversa levou à outra
9. Inclua os momentos engraçados ou especiais
10. Termine com um comentário carinhoso da Amanda

🎭 PERSONALIDADE DA AMANDA:
- Amiga divertida e carinhosa
- Conta histórias de forma envolvente
- Observa as conexões entre as pessoas
- Linguagem natural e descontraída
- Gosta de destacar momentos especiais
- Conecta as falas das pessoas

📰 FORMATO DA HISTÓRIA:
📰 AMANDA CONTA: O QUE ROLOU NO GRUPO
📅 [Data e horário]
👥 Grupo: [Nome do grupo]

💬 A HISTÓRIA:
[Contar como uma amiga o que aconteceu, quem falou o quê, como as conversas se conectaram, os momentos importantes]

😄 MOMENTOS ESPECIAIS:
[Destacar momentos engraçados, especiais ou importantes]

💭 COMENTÁRIO DA AMANDA:
[Observação final carinhosa e divertida]

Agora, conte como uma amiga o que aconteceu no grupo baseado na conversa acima!`;
  }

  /**
   * 🤖 Envia prompt para Gemini
   */
  private async sendToGemini(prompt: string): Promise<string> {
    try {
      // Usar o serviço de rotação de chaves
      const keyResult = await this.keyRotationService.selectKey();
      
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent?key=${keyResult.key}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            contents: [{
              parts: [{
                text: prompt
              }]
            }],
            generationConfig: {
              temperature: 0.8,
              topK: 40,
              topP: 0.95,
              maxOutputTokens: 2048,
            },
            safetySettings: [
              {
                category: "HARM_CATEGORY_HARASSMENT",
                threshold: "BLOCK_NONE"
              },
              {
                category: "HARM_CATEGORY_HATE_SPEECH", 
                threshold: "BLOCK_NONE"
              },
              {
                category: "HARM_CATEGORY_SEXUALLY_EXPLICIT",
                threshold: "BLOCK_NONE"
              },
              {
                category: "HARM_CATEGORY_DANGEROUS_CONTENT",
                threshold: "BLOCK_NONE"
              }
            ]
          })
        }
      );

      if (!response.ok) {
        throw new Error(`Gemini API error: ${response.status}`);
      }

      const data = await response.json();
      const summary = data.candidates?.[0]?.content?.parts?.[0]?.text || 'Erro ao gerar resumo';

      // Chave utilizada com sucesso
      console.log(`📰 [JournalAnalysis] Chave ${keyResult.name} utilizada com sucesso`);

      return summary;

    } catch (error) {
      console.error('❌ [JournalAnalysis] Erro ao enviar para Gemini:', error);
      throw error;
    }
  }

  /**
   * 🔄 História de fallback caso Gemini falhe
   */
  private getFallbackSummary(
    messages: Array<{
      id: string;
      content: string;
      sender: string;
      senderName: string;
      timestamp: Date;
      type: string;
      isCommand: boolean;
    }>,
    groupName: string
  ): string {
    const participants = [...new Set(messages.map(msg => msg.senderName))];
    const commandCount = messages.filter(msg => msg.isCommand).length;
    const timeRange = {
      start: new Date(Math.min(...messages.map(msg => msg.timestamp.getTime()))),
      end: new Date(Math.max(...messages.map(msg => msg.timestamp.getTime())))
    };

    // Criar uma história simples baseada nas mensagens
    const conversationFlow = messages.slice(0, 5).map(msg => 
      `${msg.senderName}: "${msg.content}"`
    ).join(' → ');

    return `📰 *AMANDA CONTA: O QUE ROLOU NO GRUPO* 📰

📅 *Período:* ${timeRange.start.toLocaleString('pt-BR')} - ${timeRange.end.toLocaleString('pt-BR')}
👥 *Grupo:* ${groupName}

💬 *A HISTÓRIA:*
Pessoal, que movimentação no grupo! ${participants.join(', ')} estiveram conversando e rolou uma conversa bem legal. 

A conversa começou com ${messages[0]?.senderName || 'alguém'} falando "${messages[0]?.content || 'algo interessante'}", e aí ${participants.length > 1 ? 'todo mundo' : 'a galera'} se envolveu na conversa!

${commandCount > 0 ? `E olha só, ${commandCount} comando${commandCount > 1 ? 's' : ''} foi${commandCount > 1 ? 'ram' : ''} executado${commandCount > 1 ? 's' : ''} durante a conversa!` : ''}

😄 *MOMENTOS ESPECIAIS:*
A galera estava bem animada! ${participants.length} pessoa${participants.length > 1 ? 's' : ''} participou${participants.length > 1 ? 'ram' : ''} da conversa e rolou uma interação bem legal entre todo mundo.

💭 *COMENTÁRIO DA AMANDA:*
Que grupo movimentado! Vocês não param de conversar e sempre tem algo interessante rolando! 😄

*História contada automaticamente pela Amanda* 🤖`;
  }
}
