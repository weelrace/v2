import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { ValidationPipeline } from '@/validators/ValidationPipeline';
import { JournalTrackingService } from '@/services/JournalTrackingService';
import { TYPES } from '@/config/container-v2';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
import { AIServiceV2 } from '@/services/v2/AIServiceV2';
import { injectable, inject } from 'inversify';

/**
 * 📰 COMANDO JORNAL AMANDA - VERSÃO INTELIGENTE
 * 
 * Sistema de resumo jornalístico inteligente que:
 * - Analisa conversas do grupo
 * - Gera resumos com Gemini
 * - Funciona como jornalista virtual
 * - Sistema inteligente de períodos
 */
@injectable()
export class ResumoCommandV2 extends BaseCommandV2 {
  // Propriedades obrigatórias da BaseCommandV2
  protected readonly name = 'resumo';
  protected readonly description = '📰 Gera resumo jornalístico inteligente das conversas do grupo';
  protected readonly usage = '!resumo';
  protected readonly category = 'admin';
  protected readonly permissions = { 
    level: 'admin' as const, 
    requiresGroup: true, 
    requiresUserAdmin: true, 
    requiresBotAdmin: false, 
    cooldown: 0 
  };
  protected readonly aliases = ['summary', 'atividades', 'relatorio', 'jornal', 'news'];

  // Serviços adicionais
  private journalTracking: JournalTrackingService;
  private aiService: AIServiceV2;
  private validationPipeline!: ValidationPipeline;

  constructor(
    @inject(TYPES.GroupServiceV2) groupService: GroupServiceV2,
    @inject(TYPES.MemberServiceV2) memberService: MemberServiceV2,
    @inject(TYPES.MessageServiceV2) messageService: MessageServiceV2,
    @inject(TYPES.CommandLogServiceV2) commandLogService: CommandLogServiceV2,
    @inject(TYPES.StatsServiceV2) statsService: StatsServiceV2,
    @inject(TYPES.PerformanceMonitor) performanceMonitor: PerformanceMonitor,
    @inject(TYPES.JournalTrackingService) journalTracking: JournalTrackingService,
    @inject(TYPES.AIServiceV2) aiService: AIServiceV2,
    @inject(TYPES.ValidationPipeline) validationPipeline: ValidationPipeline
  ) {
    super(groupService, memberService, messageService, commandLogService, statsService, performanceMonitor);
    this.journalTracking = journalTracking;
    this.aiService = aiService;
    this.validationPipeline = validationPipeline;
  }

  async execute(context: CommandContextV2): Promise<void> {
    try {
      // 🔧 VALIDAÇÃO CENTRALIZADA COM PIPELINE
      const validation = await this.validationPipeline.validate(context, {
        group: true,
        member: true,
        admin: true,
        blacklist: true,
        command: 'resumo'
      });

      if (!validation.ok) {
        console.log(`❌ [ResumoCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [ResumoCommandV2] Validação centralizada aprovada');
      
      
      const { isGroup, groupJid } = context;

      if (!isGroup) {
        await this.sendMessage(context, 
          '❌ *Este comando só funciona em grupos!*'
        );
        return;
      }

      // Enviar reação de processamento
      await this.reactMessage(context, '📰');

      await this.generateJournalSummary(context, groupJid!);

    } catch (error) {
      await this.handleError(context, error, 'Erro ao gerar resumo jornalístico');
    }
  }

  /**
   * 📰 Gera resumo jornalístico inteligente
   */
  private async generateJournalSummary(context: CommandContextV2, groupJid: string): Promise<void> {
    try {
      await this.sendMessage(context, 
        "📰 *JORNAL AMANDA - PREPARANDO EDIÇÃO...*\n\n" +
        "⏳ Analisando conversas do grupo..."
      );

      // Sistema inteligente: sempre desde o último resumo
      const messages = await this.journalTracking.getMessagesSinceLastResumo(groupJid);

      if (messages.length === 0) {
        await this.sendMessage(context, 
          "📰 *JORNAL AMANDA*\n\n" +
          "😴 *Nenhuma atividade nova para reportar!*\n\n" +
          "O grupo está quietinho... talvez todos estejam dormindo? 😴\n\n" +
          "*Amanda aguarda mais movimentação para criar uma edição especial!* 📰"
        );
        return;
      }

      // Mostrar progresso
      await this.sendMessage(context, 
        `📰 *ANALISANDO ${messages.length} MENSAGENS...*\n\n` +
        "🤖 Enviando para nossa jornalista virtual..."
      );

      // Preparar dados da conversa
      const conversationData = this.prepareConversationData(messages, context.groupName || 'Grupo');
      
      // Criar prompt jornalístico
      const journalPrompt = this.createJournalPrompt(conversationData);

      // Gerar resumo jornalístico com AIServiceV2
      const aiContext = {
        userId: context.userId,
        groupId: context.groupId,
        messageId: context.messageId,
        conversationHistory: [],
        userProfile: {
          name: context.userName || 'Usuário',
          personality: 'padrao',
          preferences: {
            responseStyle: 'casual' as const,
            humorLevel: 'medium' as const,
            technicalLevel: 'intermediate' as const,
            topics: [],
            avoidTopics: [],
            maxResponseLength: 800,
            useEmojis: true,
            useSlang: true
          },
          history: {
            entries: [],
            totalMessages: 0,
            lastActivity: new Date(),
            averageLength: 0,
            topics: [],
            sentiment: {
              overall: 'neutral' as const,
              confidence: 0.5,
              emotions: {
                joy: 0.3,
                sadness: 0.2,
                anger: 0.1,
                fear: 0.1,
                surprise: 0.2,
                disgust: 0.1
              },
              positive: 0.3,
              negative: 0.2,
              neutral: 0.5
            },
            favoriteTopics: []
          },
          level: 'member',
          language: 'pt-BR'
        },
        timestamp: new Date(),
        metadata: {
          command: 'resumo',
          groupName: context.groupName
        }
      };

      const aiResponse = await this.aiService.processMessage(aiContext, journalPrompt);

      // Enviar resumo
      await this.sendMessage(context, aiResponse.content);

      // Atualizar timestamp do último resumo
      await this.journalTracking.updateLastResumoTime(groupJid);

      // Reação de sucesso
      await this.reactMessage(context, '📰');

    } catch (error) {
      console.error('❌ [ResumoCommandV2] Erro ao gerar resumo jornalístico:', error);
      
      // Fallback em caso de erro
      await this.sendMessage(context, 
        "📰 *JORNAL AMANDA - EDIÇÃO DE EMERGÊNCIA*\n\n" +
        "😅 *Ops! Nossa jornalista virtual teve um probleminha...*\n\n" +
        "Mas não se preocupem! A Amanda está aqui para garantir que vocês sempre tenham notícias fresquinhas! 📰\n\n" +
        "*Tentem novamente em alguns segundos!* ⏰"
      );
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
  }>, groupName: string): {
    groupName: string;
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
    const participants = new Set<string>();
    const conversation: Array<{
      user: string;
      message: string;
      time: string;
      isCommand: boolean;
    }> = [];
    
    let commandCount = 0;
    let timeStart: Date | null = null;
    let timeEnd: Date | null = null;

    for (const msg of messages) {
      participants.add(msg.senderName || msg.sender);
      conversation.push({
        user: msg.senderName || msg.sender,
        message: msg.content,
        time: msg.timestamp.toLocaleTimeString('pt-BR', { 
          hour: '2-digit', 
          minute: '2-digit' 
        }),
        isCommand: msg.isCommand
      });

      if (msg.isCommand) commandCount++;
      
      if (!timeStart || msg.timestamp < timeStart) timeStart = msg.timestamp;
      if (!timeEnd || msg.timestamp > timeEnd) timeEnd = msg.timestamp;
    }

    return {
      groupName,
      participants: Array.from(participants),
      timeRange: { 
        start: timeStart || new Date(), 
        end: timeEnd || new Date() 
      },
      messageCount: messages.length,
      commandCount,
      conversation: conversation.slice(-50) // Últimas 50 mensagens
    };
  }

  /**
   * 📰 Cria prompt jornalístico para a IA
   */
  private createJournalPrompt(data: {
    groupName: string;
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
  }): string {
    const timeStart = data.timeRange.start.toLocaleDateString('pt-BR');
    const timeEnd = data.timeRange.end.toLocaleDateString('pt-BR');
    
    return `Você é Amanda, a jornalista virtual mais divertida e perspicaz do WhatsApp! 

📰 MISSÃO: Criar um resumo jornalístico divertido e informativo das conversas do grupo "${data.groupName}".

📊 DADOS DA EDIÇÃO:
• Período: ${timeStart} a ${timeEnd}
• Participantes: ${data.participants.join(', ')}
• Total de mensagens: ${data.messageCount}
• Comandos executados: ${data.commandCount}

💬 CONVERSAS ANALISADAS:
${data.conversation.map(msg => 
  `[${msg.time}] ${msg.user}: ${msg.message}${msg.isCommand ? ' (COMANDO)' : ''}`
).join('\n')}

📝 INSTRUÇÕES PARA O RESUMO:
1. Crie um título criativo e divertido
2. Destaque os principais tópicos discutidos
3. Mencione os participantes mais ativos
4. Inclua uma seção de "curiosidades" ou "momento engraçado"
5. Termine com uma observação perspicaz da Amanda
6. Use emojis e formatação WhatsApp
7. Mantenha um tom descontraído mas informativo
8. Máximo 800 caracteres

Lembre-se: Você é a Amanda, então seja charmosa, divertida e perspicaz como sempre! 😊`;
  }

}
