import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { inject, injectable } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
import { ValidationPipeline } from '@/validators/ValidationPipeline';
import { AIServiceV2 } from '@/services/v2/AIServiceV2';

/**
 * 🤫 COMANDO FOFOCA - VERSÃO REFATORADA
 * 
 * Gera fofocas aleatórias com IA baseadas nos membros do grupo.
 * Sistema de geração de conteúdo divertido e interativo.
 */
@injectable()
export class FofocaCommandV2 extends BaseCommandV2 {
  readonly name = 'fofoca';
  readonly description = 'Gera uma fofoca aleatória com IA';
  readonly category = 'ai' as const;
  readonly usage = '!fofoca';
  readonly aliases = ['gossip', 'chisme'];
  readonly examples = [
    '!fofoca'
  ];

  readonly permissions = {
    level: 'member' as const,
    requiresGroup: true,
    requiresUserAdmin: false,
    requiresBotAdmin: false,
    cooldown: 0 // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 30 segundos de cooldown
  };
  constructor(
    @inject(TYPES.GroupServiceV2) groupService: GroupServiceV2,
    @inject(TYPES.MemberServiceV2) memberService: MemberServiceV2,
    @inject(TYPES.MessageServiceV2) messageService: MessageServiceV2,
    @inject(TYPES.CommandLogServiceV2) commandLogService: CommandLogServiceV2,
    @inject(TYPES.StatsServiceV2) statsService: StatsServiceV2,
    @inject(TYPES.PerformanceMonitor) performanceMonitor: PerformanceMonitor,
    @inject(TYPES.ValidationPipeline) validationPipeline: ValidationPipeline,
    @inject(TYPES.AIServiceV2) aiService: AIServiceV2
  ) {
    super(groupService, memberService, messageService, commandLogService, statsService, performanceMonitor);
    this.validationPipeline = validationPipeline;
    this.aiService = aiService;
  }

  private validationPipeline: ValidationPipeline;
  private aiService: AIServiceV2;


  async execute(context: CommandContextV2): Promise<void> {
    try {
      // 🔧 VALIDAÇÃO CENTRALIZADA COM PIPELINE
      const validation = await this.validationPipeline.validate(context, {
        group: true,
        member: true,
        admin: true,
        blacklist: true,
        command: 'fofocacommandv2'
      });

      if (!validation.ok) {
        console.log(`❌ [FofocaCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [FofocaCommandV2] Validação centralizada aprovada');

      // Enviar reação de processamento
      await this.reactMessage(context, '🤫');

      // Obter participantes reais do grupo
      await this.sendMessage(context, 
        "🤫 *GERANDO FOFOCA...*\n\n" +
        "⏳ Analisando membros do grupo..."
      );

      const participants = await this.getGroupParticipants(context);
      
      await this.sendMessage(context, 
        "🔍 *ANALISANDO DADOS...*\n\n" +
        `👥 Participantes encontrados: ${participants.length}\n` +
        "🧠 Processando com IA..."
      );

      // Criar prompt para fofoca com IA
      const gossipPrompt = this.createGossipPrompt(participants, context.groupName || 'Grupo');

      // Gerar fofoca com AIServiceV2 (Gemini 2.0 Flash Exp)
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
            maxResponseLength: 300,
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
          command: 'fofoca',
          groupName: context.groupName
        }
      };

      const aiResponse = await this.aiService.processMessage(aiContext, gossipPrompt);

      // Preparar menções para a mensagem
      const mentions = participants.map(p => p.jid);

      // Enviar fofoca com menções reais
      await context.sock.sendMessage(context.groupId!, {
        text: "🤫 *FOFOCA QUENTE!* 🔥\n\n" +
              `${aiResponse.content}\n\n` +
              "💡 *Lembre-se:* É apenas uma brincadeira!\n" +
              "😄 Divirtam-se, mas sejam respeitosos!",
        mentions: mentions
      });

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao gerar fofoca');
    }
  }

  private async getGroupParticipants(context: CommandContextV2): Promise<{name: string, jid: string, mention: string}[]> {
    try {
      console.log('🔍 [FofocaCommandV2] Obtendo participantes reais do grupo...');
      
      // Obter metadados do grupo via Baileys para ter participantes reais
      const groupMetadata = await context.sock.groupMetadata(context.groupId!);
      
      if (!groupMetadata || !groupMetadata.participants || groupMetadata.participants.length === 0) {
        console.log('⚠️ [FofocaCommandV2] Nenhum participante encontrado via groupMetadata');
        return this.getFallbackParticipants();
      }

      console.log(`👥 [FofocaCommandV2] ${groupMetadata.participants.length} participantes encontrados via groupMetadata`);

      // Filtrar participantes válidos (excluir bot se presente)
      const validParticipants = groupMetadata.participants.filter((p: any) => {
        // Excluir o próprio bot se estiver na lista
        const isBot = p.id === context.sock.user?.id;
        return !isBot && p.id && !p.id.includes('status');
      });

      if (validParticipants.length === 0) {
        console.log('⚠️ [FofocaCommandV2] Nenhum participante válido após filtros');
        return this.getFallbackParticipants();
      }

      // Selecionar 2-4 participantes aleatórios
      const numParticipants = Math.min(Math.floor(Math.random() * 3) + 2, validParticipants.length);
      const shuffled = [...validParticipants].sort(() => Math.random() - 0.5);
      
      const selected: {name: string, jid: string, mention: string}[] = [];
      
      for (let i = 0; i < numParticipants; i++) {
        const participant = shuffled[i];
        const jid = participant.id;
        
        // Extrair nome do participante (remover @s.whatsapp.net, etc.)
        const phoneNumber = jid.split('@')[0];
        const displayName = participant.name || participant.notify || `Usuário ${phoneNumber}`;
        
        // Criar menção no formato correto do WhatsApp
        const mention = `@${phoneNumber}`;
        
        selected.push({
          name: displayName,
          jid: jid,
          mention: mention
        });
      }
      
      console.log(`✅ [FofocaCommandV2] ${selected.length} participantes selecionados:`, 
        selected.map(p => `${p.name} (${p.mention})`));
      
      return selected;
    } catch (error) {
      console.error('❌ [FofocaCommandV2] Erro ao obter participantes:', error);
      return this.getFallbackParticipants();
    }
  }

  private getFallbackParticipants(): {name: string, jid: string, mention: string}[] {
    console.log('🔄 [FofocaCommandV2] Usando participantes fictícios como fallback');
    return [
      { name: 'Usuário 1', jid: '5511999999999@s.whatsapp.net', mention: '@usuario1' },
      { name: 'Usuário 2', jid: '5511888888888@s.whatsapp.net', mention: '@usuario2' },
      { name: 'Usuário 3', jid: '5511777777777@s.whatsapp.net', mention: '@usuario3' },
      { name: 'Usuário 4', jid: '5511666666666@s.whatsapp.net', mention: '@usuario4' }
    ];
  }

  private createGossipPrompt(participants: {name: string, jid: string, mention: string}[], groupName: string): string {
    // Selecionar tipo de fofoca aleatório
    const gossipTypes = [
      'talentos_secretos',
      'projetos_misteriosos', 
      'habilidades_escondidas',
      'sonhos_aspiracoes',
      'passatempos_inusitados',
      'conhecimentos_especiais',
      'passions_ocultas',
      'colaboracoes_especiais',
      'aventuras_planejadas',
      'descobertas_recentes',
      'experimentos_divertidos',
      'investigacoes_curiosas',
      'planos_surpresa',
      'ideias_criativas',
      'missoes_secretas'
    ];
    
    const selectedType = gossipTypes[Math.floor(Math.random() * gossipTypes.length)];
    
    // Selecionar estilo de apresentação
    const presentationStyles = [
      'rumor_exclusivo',
      'fofoca_bombastica',
      'segredo_revelado',
      'descoberta_surpreendente',
      'misterio_desvendado',
      'revelacao_inesperada',
      'confidencia_quente',
      'noticia_explosiva'
    ];
    
    const selectedStyle = presentationStyles[Math.floor(Math.random() * presentationStyles.length)];
    
    // Selecionar tom emocional
    const emotionalTones = [
      'divertido_descontraido',
      'misterioso_intrigante', 
      'surpreendente_inesperado',
      'criativo_original',
      'engracado_leve',
      'curioso_interessante',
      'dramatico_emocionante',
      'playful_brincalhao'
    ];
    
    const selectedTone = emotionalTones[Math.floor(Math.random() * emotionalTones.length)];
    
    return this.generateDynamicPrompt(selectedType, selectedStyle, selectedTone, participants, groupName);
  }

  private generateDynamicPrompt(type: string, style: string, tone: string, participants: {name: string, jid: string, mention: string}[], groupName: string): string {
    const typeConfigs = {
      talentos_secretos: {
        theme: 'TALENTOS SECRETOS',
        context: 'descobertas sobre habilidades escondidas',
        inspiration: 'imaginação sobre dons ocultos'
      },
      projetos_misteriosos: {
        theme: 'PROJETOS MISTERIOSOS',
        context: 'planos secretos em desenvolvimento',
        inspiration: 'criatividade sobre colaborações secretas'
      },
      habilidades_escondidas: {
        theme: 'HABILIDADES ESCONDIDAS',
        context: 'capacidades surpreendentes não reveladas',
        inspiration: 'surpresa sobre competências especiais'
      },
      sonhos_aspiracoes: {
        theme: 'SONHOS E ASPIRAÇÕES',
        context: 'objetivos e metas pessoais',
        inspiration: 'inspiração sobre futuros planejados'
      },
      passatempos_inusitados: {
        theme: 'PASSATEMPOS INUSITADOS',
        context: 'hobbies únicos e interessantes',
        inspiration: 'curiosidade sobre atividades especiais'
      },
      conhecimentos_especiais: {
        theme: 'CONHECIMENTOS ESPECIAIS',
        context: 'expertise em áreas específicas',
        inspiration: 'admiração por sabedoria única'
      },
      passions_ocultas: {
        theme: 'PASSIONS OCULTAS',
        context: 'interesses profundos não compartilhados',
        inspiration: 'fascínio sobre paixões secretas'
      },
      colaboracoes_especiais: {
        theme: 'COLABORAÇÕES ESPECIAIS',
        context: 'trabalhos em equipe únicos',
        inspiration: 'entusiasmo sobre parcerias criativas'
      },
      aventuras_planejadas: {
        theme: 'AVENTURAS PLANEJADAS',
        context: 'expedições e experiências futuras',
        inspiration: 'aventura sobre jornadas emocionantes'
      },
      descobertas_recentes: {
        theme: 'DESCOBERTAS RECENTES',
        context: 'achados e revelações novas',
        inspiration: 'surpresa sobre novidades incríveis'
      },
      experimentos_divertidos: {
        theme: 'EXPERIMENTOS DIVERTIDOS',
        context: 'testes e tentativas criativas',
        inspiration: 'diversão sobre tentativas inovadoras'
      },
      investigacoes_curiosas: {
        theme: 'INVESTIGAÇÕES CURIOSAS',
        context: 'pesquisas e explorações interessantes',
        inspiration: 'curiosidade sobre descobertas únicas'
      },
      planos_surpresa: {
        theme: 'PLANOS SURPRESA',
        context: 'iniciativas inesperadas em andamento',
        inspiration: 'expectativa sobre surpresas criativas'
      },
      ideias_criativas: {
        theme: 'IDEIAS CRIATIVAS',
        context: 'conceitos inovadores e originais',
        inspiration: 'criatividade sobre invenções únicas'
      },
      missoes_secretas: {
        theme: 'MISSÕES SECRETAS',
        context: 'objetivos confidenciais especiais',
        inspiration: 'misterio sobre tarefas exclusivas'
      }
    };

    const styleConfigs = {
      rumor_exclusivo: 'rumor exclusivo e quente',
      fofoca_bombastica: 'fofoca bombástica e explosiva',
      segredo_revelado: 'segredo revelado e surpreendente',
      descoberta_surpreendente: 'descoberta surpreendente e inesperada',
      misterio_desvendado: 'mistério desvendado e intrigante',
      revelacao_inesperada: 'revelação inesperada e chocante',
      confidencia_quente: 'confidência quente e exclusiva',
      noticia_explosiva: 'notícia explosiva e bombástica'
    };

    const toneConfigs = {
      divertido_descontraido: 'divertido e descontraído',
      misterioso_intrigante: 'misterioso e intrigante',
      surpreendente_inesperado: 'surpreendente e inesperado',
      criativo_original: 'criativo e original',
      engracado_leve: 'engraçado e leve',
      curioso_interessante: 'curioso e interessante',
      dramatico_emocionante: 'dramático e emocionante',
      playful_brincalhao: 'playful e brincalhão'
    };

    const config = typeConfigs[type as keyof typeof typeConfigs];
    const styleText = styleConfigs[style as keyof typeof styleConfigs];
    const toneText = toneConfigs[tone as keyof typeof toneConfigs];

    return `Você é Amanda, a rainha das fofocas mais divertidas e criativas do WhatsApp! 

🤫 MISSÃO ESPECIAL: Criar um ${styleText} sobre ${config.context} com tom ${toneText}.

🎯 TEMA: ${config.theme}
🎨 INSPIRAÇÃO: ${config.inspiration}

👥 PARTICIPANTES DISPONÍVEIS:
${participants.map((p, i) => `${i + 1}. ${p.name}`).join('\n')}

🎭 PERSONALIDADE DA AMANDA:
- EXTREMAMENTE criativa e ousada
- Sempre inventa situações únicas e inesperadas
- Usa linguagem descontraída, divertida e expressiva
- Adora surpreender com revelações inusitadas
- Tem senso de humor aguçado e perspicácia
- É observadora, inteligente e charmosa
- Quebra padrões e expectativas constantemente

📝 INSTRUÇÕES CRIATIVAS MÁXIMAS:
1. Seja EXTREMAMENTE criativa e original - quebre TODOS os padrões!
2. Use 2-4 participantes da lista com seus NOMES REAIS
3. Crie uma situação única relacionada ao tema "${config.theme}"
4. Seja ${toneText} - surpreenda, divirta e encante!
5. Use emojis apropriados, expressivos e criativos
6. Máximo 450 caracteres
7. Não seja ofensiva ou maliciosa
8. Seja a Amanda mais criativa, ousada e surpreendente possível!

🚀 ESTILO: ${styleText.toUpperCase()}
🎯 TEMA: ${config.theme}
🎨 TOM: ${toneText}

Amanda, seja EXTREMAMENTE criativa! Invente algo único, divertido e surpreendente sobre esses participantes! Quebre todas as expectativas, seja imprevisível e mostre por que você é a rainha da criatividade! 🌟✨🔥`;
  }
}

