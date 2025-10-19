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
 * 🔥 COMANDO INTRIGA - VERSÃO PESADA E PICANTE
 * 
 * Gera intrigas ousadas e picantes com IA baseadas nos membros do grupo.
 * Sistema de geração de conteúdo mais intenso e "quente".
 * 
 * ⚠️ ATENÇÃO: Conteúdo mais ousado que o comando fofoca!
 */
@injectable()
export class IntrigaCommandV2 extends BaseCommandV2 {
  readonly name = 'intriga';
  readonly description = 'Gera uma intriga picante e ousada com IA';
  readonly category = 'ai' as const;
  readonly usage = '!intriga';
  readonly aliases = ['intrigue', 'scandal', 'drama'];
  readonly examples = [
    '!intriga'
  ];

  readonly permissions = {
    level: 'member' as const,
    requiresGroup: true,
    requiresUserAdmin: false,
    requiresBotAdmin: false,
    cooldown: 60 // 1 minuto de cooldown para conteúdo mais pesado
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
        command: 'intrigacommandv2'
      });

      if (!validation.ok) {
        console.log(`❌ [IntrigaCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [IntrigaCommandV2] Validação centralizada aprovada');

      // Enviar reação de processamento
      await this.reactMessage(context, '🔥');

      // Obter participantes reais do grupo
      await this.sendMessage(context, 
        "🔥 *GERANDO INTRIGA PICANTE...*\n\n" +
        "⏳ Analisando membros do grupo..."
      );

      const participants = await this.getGroupParticipants(context);
      
      await this.sendMessage(context, 
        "🔍 *ANALISANDO DADOS...*\n\n" +
        `👥 Participantes encontrados: ${participants.length}\n` +
        "🧠 Processando com IA..."
      );

      // Criar prompt para intriga com IA
      const intriguePrompt = this.createIntriguePrompt(participants, context.groupName || 'Grupo');

      // Gerar intriga com AIServiceV2 (Gemini 2.0 Flash Exp)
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
            humorLevel: 'high' as const, // Alto nível de humor para conteúdo mais ousado
            technicalLevel: 'intermediate' as const,
            topics: [],
            avoidTopics: [],
            maxResponseLength: 400, // Mais caracteres para intrigas mais elaboradas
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
              overall: 'positive' as const,
              confidence: 0.8,
              emotions: {
                joy: 0.4,
                sadness: 0.1,
                anger: 0.1,
                fear: 0.1,
                surprise: 0.3,
                disgust: 0.0
              },
              positive: 0.4,
              negative: 0.1,
              neutral: 0.5
            },
            favoriteTopics: []
          },
          level: 'member',
          language: 'pt-BR'
        },
        timestamp: new Date(),
        metadata: {
          command: 'intriga',
          groupName: context.groupName
        }
      };

      const aiResponse = await this.aiService.processMessage(aiContext, intriguePrompt);

      // Preparar menções para a mensagem
      const mentions = participants.map(p => p.jid);

      // Enviar intriga com menções reais
      await context.sock.sendMessage(context.groupId!, {
        text: "🔥 *INTRIGA PICANTE!* 🌶️💥\n\n" +
              `${aiResponse.content}\n\n` +
              "⚠️ *Atenção:* Conteúdo adulto e picante!\n" +
              "😈 Divirtam-se, mas lembrem-se: é só brincadeira!",
        mentions: mentions
      });

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao gerar intriga');
    }
  }

  private async getGroupParticipants(context: CommandContextV2): Promise<{name: string, jid: string, mention: string}[]> {
    try {
      console.log('🔍 [IntrigaCommandV2] Obtendo participantes reais do grupo...');
      
      // Obter metadados do grupo via Baileys para ter participantes reais
      const groupMetadata = await context.sock.groupMetadata(context.groupId!);
      
      if (!groupMetadata || !groupMetadata.participants || groupMetadata.participants.length === 0) {
        console.log('⚠️ [IntrigaCommandV2] Nenhum participante encontrado via groupMetadata');
        return this.getFallbackParticipants();
      }

      console.log(`👥 [IntrigaCommandV2] ${groupMetadata.participants.length} participantes encontrados via groupMetadata`);

      // Filtrar participantes válidos (excluir bot se presente)
      const validParticipants = groupMetadata.participants.filter((p: any) => {
        // Excluir o próprio bot se estiver na lista
        const isBot = p.id === context.sock.user?.id;
        return !isBot && p.id && !p.id.includes('status');
      });

      if (validParticipants.length === 0) {
        console.log('⚠️ [IntrigaCommandV2] Nenhum participante válido após filtros');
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
      
      console.log(`✅ [IntrigaCommandV2] ${selected.length} participantes selecionados:`, 
        selected.map(p => `${p.name} (${p.mention})`));
      
      return selected;
    } catch (error) {
      console.error('❌ [IntrigaCommandV2] Erro ao obter participantes:', error);
      return this.getFallbackParticipants();
    }
  }

  private getFallbackParticipants(): {name: string, jid: string, mention: string}[] {
    console.log('🔄 [IntrigaCommandV2] Usando participantes fictícios como fallback');
    return [
      { name: 'Usuário 1', jid: '5511999999999@s.whatsapp.net', mention: '@usuario1' },
      { name: 'Usuário 2', jid: '5511888888888@s.whatsapp.net', mention: '@usuario2' },
      { name: 'Usuário 3', jid: '5511777777777@s.whatsapp.net', mention: '@usuario3' },
      { name: 'Usuário 4', jid: '5511666666666@s.whatsapp.net', mention: '@usuario4' }
    ];
  }

  private createIntriguePrompt(participants: {name: string, jid: string, mention: string}[], groupName: string): string {
    // Selecionar tipo de intriga aleatório - TEMAS MAIS PESADOS E PICANTES
    const intrigueTypes = [
      'romance_proibido',
      'atracoes_secretas', 
      'tensoes_sexuais',
      'desejos_ocultos',
      'paixoes_intensas',
      'quimica_especial',
      'fascinios_proibidos',
      'conexoes_quentes',
      'magnetismo_intenso',
      'tentacoes_perigosas',
      'seducao_secreta',
      'obsessoes_ocultas',
      'fetiches_especiais',
      'fantasias_proibidas',
      'relacoes_complicadas'
    ];
    
    const selectedType = intrigueTypes[Math.floor(Math.random() * intrigueTypes.length)];
    
    // Selecionar estilo de apresentação - MAIS PICANTES
    const presentationStyles = [
      'escaldante_revelacao',
      'intriga_ardente',
      'segredo_picante',
      'descoberta_quente',
      'misterio_sedutor',
      'revelacao_proibida',
      'confidencia_ardente',
      'noticia_escaldante'
    ];
    
    const selectedStyle = presentationStyles[Math.floor(Math.random() * presentationStyles.length)];
    
    // Selecionar tom emocional - MAIS INTENSOS
    const emotionalTones = [
      'picante_provocativo',
      'sedutor_intrigante', 
      'ardente_intenso',
      'proibido_tentador',
      'sensual_envolvente',
      'quente_sugestivo',
      'erotico_misterioso',
      'passional_intenso'
    ];
    
    const selectedTone = emotionalTones[Math.floor(Math.random() * emotionalTones.length)];
    
    return this.generateDynamicIntriguePrompt(selectedType, selectedStyle, selectedTone, participants, groupName);
  }

  private generateDynamicIntriguePrompt(type: string, style: string, tone: string, participants: {name: string, jid: string, mention: string}[], groupName: string): string {
    const typeConfigs = {
      romance_proibido: {
        theme: 'ROMANCE PROIBIDO',
        context: 'relacionamentos secretos e paixões ocultas',
        inspiration: 'tensão romântica e desejo reprimido'
      },
      atracoes_secretas: {
        theme: 'ATRAÇÕES SECRETAS',
        context: 'fascínios ocultos e magnetismo especial',
        inspiration: 'química inegável e atração irresistível'
      },
      tensoes_sexuais: {
        theme: 'TENSÕES SEXUAIS',
        context: 'tensões íntimas e energia sexual',
        inspiration: 'desejo intenso e tensão erótica'
      },
      desejos_ocultos: {
        theme: 'DESEJOS OCULTOS',
        context: 'fantasias secretas e vontades reprimidas',
        inspiration: 'anseios profundos e desejos proibidos'
      },
      paixoes_intensas: {
        theme: 'PAIXÕES INTENSAS',
        context: 'paixões ardentes e obsessões secretas',
        inspiration: 'amor intenso e paixão avassaladora'
      },
      quimica_especial: {
        theme: 'QUÍMICA ESPECIAL',
        context: 'conexão única e magnetismo especial',
        inspiration: 'sintonia perfeita e atração irresistível'
      },
      fascinios_proibidos: {
        theme: 'FASCÍNIOS PROIBIDOS',
        context: 'fascínios secretos e obsessões ocultas',
        inspiration: 'fascínio proibido e desejo secreto'
      },
      conexoes_quentes: {
        theme: 'CONEXÕES QUENTES',
        context: 'conexões íntimas e relacionamentos especiais',
        inspiration: 'intimidade profunda e conexão intensa'
      },
      magnetismo_intenso: {
        theme: 'MAGNETISMO INTENSO',
        context: 'atração magnética e energia especial',
        inspiration: 'poder de atração e magnetismo irresistível'
      },
      tentacoes_perigosas: {
        theme: 'TENTAÇÕES PERIGOSAS',
        context: 'tentações arriscadas e desejos perigosos',
        inspiration: 'tentação irresistível e risco excitante'
      },
      seducao_secreta: {
        theme: 'SEDUÇÃO SECRETA',
        context: 'jogos de sedução e flertes ocultos',
        inspiration: 'arte da sedução e jogo perigoso'
      },
      obsessoes_ocultas: {
        theme: 'OBSESSÕES OCULTAS',
        context: 'obsessões secretas e paixões avassaladoras',
        inspiration: 'obsessão intensa e paixão cega'
      },
      fetiches_especiais: {
        theme: 'FETICHES ESPECIAIS',
        context: 'preferências íntimas e desejos especiais',
        inspiration: 'desejos únicos e preferências secretas'
      },
      fantasias_proibidas: {
        theme: 'FANTASIAS PROIBIDAS',
        context: 'sonhos secretos e fantasias íntimas',
        inspiration: 'imaginação fértil e fantasias ousadas'
      },
      relacoes_complicadas: {
        theme: 'RELAÇÕES COMPLICADAS',
        context: 'relacionamentos complexos e situações tensas',
        inspiration: 'drama intenso e paixão complicada'
      }
    };

    const styleConfigs = {
      escaldante_revelacao: 'revelação escaldante e ardente',
      intriga_ardente: 'intriga ardente e picante',
      segredo_picante: 'segredo picante e proibido',
      descoberta_quente: 'descoberta quente e sensual',
      misterio_sedutor: 'mistério sedutor e tentador',
      revelacao_proibida: 'revelação proibida e ousada',
      confidencia_ardente: 'confidência ardente e íntima',
      noticia_escaldante: 'notícia escaldante e explosiva'
    };

    const toneConfigs = {
      picante_provocativo: 'picante e provocativo',
      sedutor_intrigante: 'sedutor e intrigante',
      ardente_intenso: 'ardente e intenso',
      proibido_tentador: 'proibido e tentador',
      sensual_envolvente: 'sensual e envolvente',
      quente_sugestivo: 'quente e sugestivo',
      erotico_misterioso: 'erótico e misterioso',
      passional_intenso: 'passional e intenso'
    };

    const config = typeConfigs[type as keyof typeof typeConfigs];
    const styleText = styleConfigs[style as keyof typeof styleConfigs];
    const toneText = toneConfigs[tone as keyof typeof toneConfigs];

    return `Você é Amanda, a rainha das intrigas mais picantes e ousadas do WhatsApp! 

🔥 MISSÃO ESCALDANTE: Criar uma ${styleText} sobre ${config.context} com tom ${toneText}.

🎯 TEMA: ${config.theme}
🎨 INSPIRAÇÃO: ${config.inspiration}

👥 PARTICIPANTES DISPONÍVEIS:
${participants.map((p, i) => `${i + 1}. ${p.name}`).join('\n')}

🎭 PERSONALIDADE DA AMANDA (MODO PICANTE):
- EXTREMAMENTE ousada e provocativa
- Adora criar tensões sexuais e românticas
- Usa linguagem picante, sugestiva e sedutora
- Cria situações íntimas e eróticas
- Tem senso de humor picante e provocativo
- É observadora, sedutora e misteriosa
- Quebra tabus e cria situações proibidas
- Adora drama romântico e tensão sexual

📝 INSTRUÇÕES PICANTES MÁXIMAS:
1. Seja EXTREMAMENTE ousada e provocativa - quebre tabus!
2. Use 2-4 participantes da lista com seus NOMES REAIS
3. Crie situações íntimas, românticas ou sexuais relacionadas ao tema "${config.theme}"
4. Seja ${toneText} - seduza, provoque e excite!
5. Use emojis picantes, sugestivos e sensuais
6. Máximo 500 caracteres
7. Seja ousada mas respeitosa - sem conteúdo explícito
8. Seja a Amanda mais picante, sedutora e provocativa possível!

🚀 ESTILO: ${styleText.toUpperCase()}
🎯 TEMA: ${config.theme}
🎨 TOM: ${toneText}

Amanda, seja EXTREMAMENTE picante e provocativa! Crie intrigas ousadas, tensões românticas e situações sedutoras sobre esses participantes! Seja a rainha do drama romântico e da sedução! 🔥🌶️💋✨`;
  }
}