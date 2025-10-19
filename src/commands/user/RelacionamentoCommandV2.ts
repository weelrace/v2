import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { ValidationPipeline } from '@/validators/ValidationPipeline';
import { TYPES } from '@/config/container-v2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { UserServiceV2 } from '@/services/v2/UserServiceV2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { injectable, inject } from 'inversify';

/**
 * 💕 COMANDO RELACIONAMENTO - VERSÃO V2
 * 
 * Permite ao usuário definir seu status de relacionamento.
 * Integra com o sistema de personalidades para respostas contextuais.
 * Suporte para diferentes tipos de relacionamento.
 */
@injectable()
export class RelacionamentoCommandV2 extends BaseCommandV2 {
  // Propriedades obrigatórias da BaseCommandV2
  protected readonly name = 'relacionamento';
  protected readonly description = 'Define ou consulta status de relacionamento';
  protected readonly usage = '!relacionamento [status]';
  protected readonly category = 'user';
  protected readonly permissions = { 
    level: 'member' as const, 
    requiresGroup: false, 
    requiresUserAdmin: false, 
    requiresBotAdmin: false, 
    cooldown: 10 
  };
  protected readonly aliases = ['relacionamento', 'status', 'relacao', 'namoro'];
  protected readonly examples = [
    '!relacionamento - Ver seu status atual',
    '!relacionamento solteiro',
    '!relacionamento namorando',
    '!relacionamento casado',
    '!relacionamento noivo',
    '!relacionamento divorciado',
    '!relacionamento viúvo',
    '!relacionamento complicado',
    '!relacionamento não mono'
  ];

  // Status de relacionamento disponíveis
  private readonly relationshipStatuses = [
    'solteiro', 'solteira',
    'namorando', 'namorando sério',
    'casado', 'casada',
    'noivo', 'noiva',
    'divorciado', 'divorciada',
    'viúvo', 'viúva',
    'complicado', 'complicada',
    'não mono', 'não monogâmico', 'poliamor',
    'aberto', 'relacionamento aberto',
    'ficando', 'ficando sério'
  ];

  private validationPipeline!: ValidationPipeline;

  constructor(
    @inject(TYPES.GroupServiceV2) groupService: GroupServiceV2,
    @inject(TYPES.MemberServiceV2) memberService: MemberServiceV2,
    @inject(TYPES.MessageServiceV2) messageService: MessageServiceV2,
    @inject(TYPES.CommandLogServiceV2) commandLogService: CommandLogServiceV2,
    @inject(TYPES.StatsServiceV2) statsService: StatsServiceV2,
    @inject(TYPES.PerformanceMonitor) performanceMonitor: PerformanceMonitor,
    @inject(TYPES.ValidationPipeline) validationPipeline: ValidationPipeline
  ) {
    super(groupService, memberService, messageService, commandLogService, statsService, performanceMonitor);
    this.validationPipeline = validationPipeline;
  }

  async execute(context: CommandContextV2): Promise<void> {
    try {
      console.log(`💕 [RelacionamentoCommand] Comando executado por ${context.senderJid}`);
      
      // 🔧 VALIDAÇÃO CENTRALIZADA COM PIPELINE
      const validation = await this.validationPipeline.validate(context, {
        group: false,
        member: true,
        admin: false,
        blacklist: true,
        command: 'relacionamento'
      });

      if (!validation.ok) {
        console.log(`❌ [RelacionamentoCommand] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [RelacionamentoCommand] Validação centralizada aprovada');
      
      await this.reactMessage(context, '💕');

      // Processar argumentos
      const { args } = context;
      
      // Se não tem argumentos, mostrar status atual
      if (!args || args.length === 0) {
        await this.showCurrentStatus(context);
        return;
      }

      // Definir novo status
      const newStatus = args.join(' ').toLowerCase().trim();
      await this.setRelationshipStatus(context, newStatus);

    } catch (error) {
      console.error('❌ [RelacionamentoCommand] Erro ao processar comando:', error);
      await this.handleError(context, error, 'Erro interno ao processar relacionamento');
    }
  }

  /**
   * 📊 Mostra status atual do relacionamento
   */
  private async showCurrentStatus(context: CommandContextV2): Promise<void> {
    try {
      const memberData = await this.memberService.getMember(context.senderJid!);
      const currentStatus = memberData?.raw?.profile?.relationshipStatus || 'não definido';
      const userName = memberData?.pushName || 'Usuário';

      let message = `💕 *STATUS DE RELACIONAMENTO*\n\n`;
      message += `👤 **Usuário:** ${userName}\n`;
      message += `💕 **Status atual:** ${this.formatStatus(currentStatus)}\n\n`;

      // Adicionar comentário baseado na personalidade ativa
      const personalityComment = await this.getPersonalityComment(context, currentStatus);
      if (personalityComment) {
        message += `💬 **Comentário:**\n${personalityComment}\n\n`;
      }

      message += `📝 **Como alterar:**\n`;
      message += `• \`!relacionamento solteiro\`\n`;
      message += `• \`!relacionamento namorando\`\n`;
      message += `• \`!relacionamento casado\`\n`;
      message += `• \`!relacionamento não mono\`\n`;
      message += `• \`!relacionamento complicado\`\n\n`;
      message += `💡 **Outras opções:** noivo, divorciado, viúvo, ficando, aberto`;

      await this.sendMessage(context, message);

    } catch (error) {
      console.error('[RelacionamentoCommand] Erro ao mostrar status:', error);
      await this.sendMessage(context, '❌ Erro ao consultar status de relacionamento.');
    }
  }

  /**
   * ✏️ Define novo status de relacionamento
   */
  private async setRelationshipStatus(context: CommandContextV2, status: string): Promise<void> {
    try {
      // Validar status
      const normalizedStatus = this.normalizeStatus(status);
      if (!normalizedStatus) {
        await this.sendMessage(context, 
          '❌ *Status inválido!*\n\n' +
          '💡 **Status disponíveis:**\n' +
          '• Solteiro/Solteira\n' +
          '• Namorando/Namorando sério\n' +
          '• Casado/Casada\n' +
          '• Noivo/Noiva\n' +
          '• Divorciado/Divorciada\n' +
          '• Viúvo/Viúva\n' +
          '• Complicado/Complicada\n' +
          '• Não mono/Poliamor\n' +
          '• Aberto/Relacionamento aberto\n' +
          '• Ficando/Ficando sério\n\n' +
          '📝 **Exemplo:** `!relacionamento solteiro`'
        );
        return;
      }

      // Atualizar no perfil do usuário usando $set para campos aninhados
      const { MemberV2 } = await import('@/database/models/v2');
      const result = await MemberV2.updateOne(
        { id: context.senderJid },
        {
          $set: {
            'raw.profile.relationshipStatus': normalizedStatus,
            'raw.profile.relationshipUpdatedAt': new Date(),
            'raw.profile.lastUpdated': new Date(),
            lastActivity: new Date()
          }
        }
      );
      const updateSuccess = result.modifiedCount > 0;

      if (!updateSuccess) {
        await this.sendMessage(context, '❌ Erro ao atualizar status de relacionamento.');
        return;
      }

      // Buscar dados atualizados
      const memberData = await this.memberService.getMember(context.senderJid!);
      const userName = memberData?.pushName || 'Usuário';

      // Resposta baseada na personalidade
      const personalityResponse = await this.getPersonalityResponse(context, normalizedStatus);

      let message = `✅ *STATUS ATUALIZADO COM SUCESSO!*\n\n`;
      message += `👤 **Usuário:** ${userName}\n`;
      message += `💕 **Novo status:** ${this.formatStatus(normalizedStatus)}\n`;
      message += `📅 **Atualizado em:** ${new Date().toLocaleDateString('pt-BR')}\n\n`;

      if (personalityResponse) {
        message += `💬 **Resposta da Amanda:**\n${personalityResponse}`;
      }

      await this.sendMessage(context, message);

      console.log(`✅ [RelacionamentoCommand] Status atualizado para ${context.senderJid}: ${normalizedStatus}`);

    } catch (error) {
      console.error('[RelacionamentoCommand] Erro ao definir status:', error);
      await this.sendMessage(context, '❌ Erro ao definir status de relacionamento.');
    }
  }

  /**
   * 🔄 Normaliza status de relacionamento
   */
  private normalizeStatus(status: string): string | null {
    const normalizedStatus = status.toLowerCase().trim();
    
    // Mapeamento de variações para status normalizados
    const statusMap: { [key: string]: string } = {
      'solteiro': 'solteiro',
      'solteira': 'solteiro',
      'single': 'solteiro',
      'namorando': 'namorando',
      'namorando sério': 'namorando sério',
      'dating': 'namorando',
      'casado': 'casado',
      'casada': 'casado',
      'married': 'casado',
      'noivo': 'noivo',
      'noiva': 'noivo',
      'engaged': 'noivo',
      'divorciado': 'divorciado',
      'divorciada': 'divorciado',
      'divorced': 'divorciado',
      'viúvo': 'viúvo',
      'viúva': 'viúvo',
      'widowed': 'viúvo',
      'complicado': 'complicado',
      'complicada': 'complicado',
      'complicated': 'complicado',
      'não mono': 'não mono',
      'não monogâmico': 'não mono',
      'poliamor': 'não mono',
      'polyamorous': 'não mono',
      'aberto': 'relacionamento aberto',
      'relacionamento aberto': 'relacionamento aberto',
      'open relationship': 'relacionamento aberto',
      'ficando': 'ficando',
      'ficando sério': 'ficando sério',
      'hanging out': 'ficando'
    };

    return statusMap[normalizedStatus] || null;
  }

  /**
   * 🎨 Formata status para exibição
   */
  private formatStatus(status: string): string {
    if (status === 'não definido') {
      return '❓ Não definido';
    }

    const statusEmojis: { [key: string]: string } = {
      'solteiro': '🆓',
      'namorando': '💑',
      'namorando sério': '💕',
      'casado': '💍',
      'noivo': '💎',
      'divorciado': '💔',
      'viúvo': '🕊️',
      'complicado': '🌀',
      'não mono': '💫',
      'relacionamento aberto': '🔓',
      'ficando': '😏',
      'ficando sério': '😍'
    };

    const emoji = statusEmojis[status] || '💕';
    return `${emoji} ${status.charAt(0).toUpperCase() + status.slice(1)}`;
  }

  /**
   * 🎭 Obtém comentário baseado na personalidade ativa
   */
  private async getPersonalityComment(context: CommandContextV2, status: string): Promise<string | null> {
    try {
      // Se não é um grupo, usar personalidade padrão
      if (!context.groupJid) {
        return this.getDefaultComment(status);
      }

      // Buscar personalidade ativa do grupo
      const groupData = await this.groupService.getGroup(context.groupJid);
      const activePersonality = groupData?.settings?.activePersonality || 'padrao';

      // Comentários específicos por personalidade
      const personalityComments: { [key: string]: { [key: string]: string } } = {
        'amante': {
          'solteiro': 'Hmm, interessante... 😏 Quer que eu te ajude a mudar isso?',
          'namorando': 'Que delícia de segredo... 🤫 Me conta mais!',
          'casado': 'Ah, um casado safado... 🔥 Adoro!',
          'não mono': 'Que ousadia! Me conta como funciona... 😈',
          'complicado': 'Complicado é sempre mais gostoso... 😏'
        },
        'casada': {
          'solteiro': 'Aproveita enquanto pode, gato! 😏',
          'namorando': 'Que bom que tem alguém... Eu também tenho, mas... 🤫',
          'casado': 'Casamento é uma coisa, né... 😒',
          'não mono': 'Que coragem! Eu queria ter essa liberdade... 😔',
          'complicado': 'Eu entendo perfeitamente... 😮‍💨'
        },
        'desviada': {
          'solteiro': 'Solteiro e livre para pecar... 😈',
          'namorando': 'Namoro é coisa do mundo, mas... 😏',
          'casado': 'Casamento é sagrado, mas... 🤫',
          'não mono': 'Que pecado gostoso... 😈',
          'complicado': 'A vida é cheia de tentações... 😇'
        },
        'cupido': {
          'solteiro': 'Vou te ajudar a encontrar alguém especial! 💘',
          'namorando': 'Que lindo! Vou cuidar do seu relacionamento! 💕',
          'casado': 'Que casal abençoado! 💍',
          'não mono': 'O amor é livre, vou proteger todos vocês! 💫',
          'complicado': 'Vou te ajudar a resolver isso! 💝'
        },
        'padrao': {
          'solteiro': 'Solteiro e livre, gato! 😏',
          'namorando': 'Que delícia de relacionamento! 💕',
          'casado': 'Casado e feliz, né? 😏',
          'não mono': 'Que ousadia! Me conta mais! 🔥',
          'complicado': 'Complicado é sempre mais interessante... 😈'
        }
      };

      const comments = personalityComments[activePersonality];
      if (comments && comments[status]) {
        return comments[status];
      }

      return this.getDefaultComment(status);

    } catch (error) {
      console.error('[RelacionamentoCommand] Erro ao obter comentário:', error);
      return this.getDefaultComment(status);
    }
  }

  /**
   * 💬 Obtém resposta da personalidade para novo status
   */
  private async getPersonalityResponse(context: CommandContextV2, status: string): Promise<string | null> {
    try {
      // Se não é um grupo, usar resposta padrão
      if (!context.groupJid) {
        return this.getDefaultResponse(status);
      }

      // Buscar personalidade ativa do grupo
      const groupData = await this.groupService.getGroup(context.groupJid);
      const activePersonality = groupData?.settings?.activePersonality || 'padrao';

      // Respostas específicas por personalidade
      const personalityResponses: { [key: string]: { [key: string]: string } } = {
        'amante': {
          'solteiro': 'Que interessante... Agora você está livre para novas aventuras... 😏',
          'namorando': 'Que segredo delicioso... Me conta mais sobre essa pessoa... 🤫',
          'casado': 'Um casado safado... Adoro! Que tipo de segredos você esconde? 🔥',
          'não mono': 'Que ousadia! Me conta como funciona essa liberdade... 😈',
          'complicado': 'Complicado é sempre mais gostoso... Quero saber todos os detalhes! 😏'
        },
        'casada': {
          'solteiro': 'Aproveita essa liberdade, gato! Eu também queria... 😔',
          'namorando': 'Que bom que tem alguém... Eu tenho também, mas às vezes... 🤫',
          'casado': 'Casamento é uma coisa, né... Às vezes a gente quer mais... 😒',
          'não mono': 'Que coragem! Eu queria ter essa liberdade... 😔',
          'complicado': 'Eu entendo perfeitamente... Às vezes a vida é complicada mesmo... 😮‍💨'
        },
        'desviada': {
          'solteiro': 'Solteiro e livre para pecar... Que oportunidade! 😈',
          'namorando': 'Namoro é coisa do mundo, mas... Às vezes a gente quer mais... 😏',
          'casado': 'Casamento é sagrado, mas... A carne é fraca... 🤫',
          'não mono': 'Que pecado gostoso... O amor é livre! 😈',
          'complicado': 'A vida é cheia de tentações... Eu entendo... 😇'
        },
        'cupido': {
          'solteiro': 'Vou te ajudar a encontrar alguém especial! O amor está por aí! 💘',
          'namorando': 'Que lindo! Vou cuidar do seu relacionamento com muito carinho! 💕',
          'casado': 'Que casal abençoado! Vou proteger seu casamento! 💍',
          'não mono': 'O amor é livre e múltiplo! Vou proteger todos vocês! 💫',
          'complicado': 'Vou te ajudar a resolver isso! O amor sempre vence! 💝'
        },
        'padrao': {
          'solteiro': 'Solteiro e livre, gato! Agora é só aproveitar! 😏',
          'namorando': 'Que delícia de relacionamento! Me conta mais! 💕',
          'casado': 'Casado e feliz, né? Que casal lindo! 😏',
          'não mono': 'Que ousadia! Me conta como funciona essa liberdade! 🔥',
          'complicado': 'Complicado é sempre mais interessante... Quero saber tudo! 😈'
        }
      };

      const responses = personalityResponses[activePersonality];
      if (responses && responses[status]) {
        return responses[status];
      }

      return this.getDefaultResponse(status);

    } catch (error) {
      console.error('[RelacionamentoCommand] Erro ao obter resposta:', error);
      return this.getDefaultResponse(status);
    }
  }

  /**
   * 💬 Comentário padrão para status
   */
  private getDefaultComment(status: string): string {
    const comments: { [key: string]: string } = {
      'solteiro': 'Aproveita a liberdade! 😏',
      'namorando': 'Que lindo relacionamento! 💕',
      'namorando sério': 'Que relacionamento sério! 💕',
      'casado': 'Que casal abençoado! 💍',
      'noivo': 'Que noivado lindo! 💎',
      'divorciado': 'A vida continua! 💪',
      'viúvo': 'Meus pêsames... 🕊️',
      'complicado': 'A vida é complicada mesmo... 😔',
      'não mono': 'Que liberdade interessante! 💫',
      'relacionamento aberto': 'Que relacionamento moderno! 🔓',
      'ficando': 'Que fase gostosa! 😏',
      'ficando sério': 'Que evolução! 😍'
    };

    return comments[status] || 'Que interessante! 💕';
  }

  /**
   * 💬 Resposta padrão para novo status
   */
  private getDefaultResponse(status: string): string {
    const responses: { [key: string]: string } = {
      'solteiro': 'Que legal! Agora você está livre para novas aventuras! 😏',
      'namorando': 'Que delícia! Me conta mais sobre essa pessoa! 💕',
      'namorando sério': 'Que relacionamento lindo! Felicidades! 💕',
      'casado': 'Que casal abençoado! Que vocês sejam muito felizes! 💍',
      'noivo': 'Que noivado lindo! Parabéns! 💎',
      'divorciado': 'A vida continua! Novos caminhos pela frente! 💪',
      'viúvo': 'Meus pêsames... Que você encontre paz! 🕊️',
      'complicado': 'A vida é complicada mesmo... Vai dar tudo certo! 😔',
      'não mono': 'Que liberdade interessante! Me conta como funciona! 💫',
      'relacionamento aberto': 'Que relacionamento moderno! Que dê certo! 🔓',
      'ficando': 'Que fase gostosa! Aproveita! 😏',
      'ficando sério': 'Que evolução! Felicidades! 😍'
    };

    return responses[status] || 'Que interessante! Me conta mais! 💕';
  }
}
