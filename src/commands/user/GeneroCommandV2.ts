import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { ValidationPipeline } from '@/validators/ValidationPipeline';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';

/**
 * 🏳️‍⚧️ COMANDO GÊNERO - VERSÃO REFATORADA
 * 
 * Define a identidade de gênero do usuário no perfil.
 * Suporte para 19 opções de gênero com siglas e números.
 */
@injectable()
export class GeneroCommandV2 extends BaseCommandV2 {
  readonly name = 'genero';
  readonly description = 'Define sua identidade de gênero no perfil';
  readonly category = 'user' as const;
  readonly usage = '!genero [opção] | !genero [número] | !genero [sigla]';
  readonly aliases = ['gender', 'genero', 'identidade'];
  readonly examples = [
    '!genero M - Homem cisgênero',
    '!genero 1 - Homem cisgênero',
    '!genero NB - Não-binárie',
    '!genero 5 - Não-binárie',
    '!genero X - Prefere não dizer'
  ];

  readonly permissions = {
    level: 'member' as const,
    requiresGroup: false,
    requiresUserAdmin: false,
    requiresBotAdmin: false,
    cooldown: 0
  };

  // Mapeamento de opções de gênero
  private readonly genderOptions = {
    // Por sigla
    'M': { name: 'Homem cisgênero', number: 1 },
    'F': { name: 'Mulher cisgênero', number: 2 },
    'TM': { name: 'Homem trans', number: 3 },
    'TF': { name: 'Mulher trans', number: 4 },
    'NB': { name: 'Não-binárie', number: 5 },
    'GF': { name: 'Gênero fluido', number: 6 },
    'AG': { name: 'Agênero', number: 7 },
    'GQ': { name: 'Gênero queer', number: 8 },
    'BIG': { name: 'Bigênero', number: 9 },
    'POLI': { name: 'Poligênero', number: 10 },
    'PANG': { name: 'Pangênero', number: 11 },
    'DEM': { name: 'Demigênero', number: 12 },
    'ANDR': { name: 'Andrógino', number: 13 },
    'NEUT': { name: 'Neutrois', number: 14 },
    'INT': { name: 'Intergênero', number: 15 },
    'TRANSFEM': { name: 'Transfeminine', number: 16 },
    'TRANSMAS': { name: 'Transmasculine', number: 17 },
    'X': { name: 'Prefere não dizer', number: 18 },
    
    // Por número
    '1': { name: 'Homem cisgênero', sigla: 'M' },
    '2': { name: 'Mulher cisgênero', sigla: 'F' },
    '3': { name: 'Homem trans', sigla: 'TM' },
    '4': { name: 'Mulher trans', sigla: 'TF' },
    '5': { name: 'Não-binárie', sigla: 'NB' },
    '6': { name: 'Gênero fluido', sigla: 'GF' },
    '7': { name: 'Agênero', sigla: 'AG' },
    '8': { name: 'Gênero queer', sigla: 'GQ' },
    '9': { name: 'Bigênero', sigla: 'BIG' },
    '10': { name: 'Poligênero', sigla: 'POLI' },
    '11': { name: 'Pangênero', sigla: 'PANG' },
    '12': { name: 'Demigênero', sigla: 'DEM' },
    '13': { name: 'Andrógino', sigla: 'ANDR' },
    '14': { name: 'Neutrois', sigla: 'NEUT' },
    '15': { name: 'Intergênero', sigla: 'INT' },
    '16': { name: 'Transfeminine', sigla: 'TRANSFEM' },
    '17': { name: 'Transmasculine', sigla: 'TRANSMAS' },
    '18': { name: 'Prefere não dizer', sigla: 'X' }
  };

  private validationPipeline!: ValidationPipeline;

  constructor(
    @inject(TYPES.GroupServiceV2) groupService: any,
    @inject(TYPES.MemberServiceV2) memberService: any,
    @inject(TYPES.MessageServiceV2) messageService: any,
    @inject(TYPES.CommandLogServiceV2) commandLogService: any,
    @inject(TYPES.StatsServiceV2) statsService: any,
    @inject(TYPES.PerformanceMonitor) performanceMonitor: any,
    @inject(TYPES.MemberServiceV2) private memberServiceV2: MemberServiceV2,
    @inject(TYPES.ValidationPipeline) validationPipeline: ValidationPipeline
  ) {
    super(groupService, memberService, messageService, commandLogService, statsService, performanceMonitor);
    this.validationPipeline = validationPipeline;
  }

  async execute(context: CommandContextV2): Promise<void> {
    try {
      console.log(`🏳️‍⚧️ [GeneroCommand] Comando executado por ${context.senderJid}`);

      // Validar argumentos
      if (!context.args || context.args.length === 0) {
        await this.showGenderOptions(context);
        return;
      }

      const option = context.args[0].toUpperCase();
      
      // Verificar se a opção é válida
      if (!this.genderOptions[option as keyof typeof this.genderOptions]) {
        await this.sendError(context, 
          '❌ *Opção inválida!*\n\n' +
          '💡 **Use uma das opções disponíveis:**\n' +
          '• Por sigla: `!genero M`, `!genero NB`, `!genero X`\n' +
          '• Por número: `!genero 1`, `!genero 5`, `!genero 19`\n\n' +
          '📋 **Digite `!genero` para ver todas as opções**'
        );
        return;
      }

      // Obter dados da opção selecionada
      const selectedOption = this.genderOptions[option as keyof typeof this.genderOptions];
      
      // Atualizar perfil do usuário
      await this.updateUserGender(context, selectedOption.name);

      // 🔧 CORREÇÃO: Reagir com bandeira específica do gênero ao invés de texto
      const genderEmoji = this.getGenderEmoji(selectedOption.name);
      await this.reactMessage(context, genderEmoji);

      console.log(`🏳️‍⚧️ [GeneroCommand] Gênero atualizado para ${selectedOption.name} por ${context.senderJid}`);

    } catch (error) {
      console.error('❌ [GeneroCommand] Erro ao atualizar gênero:', error);
      await this.sendError(context, 'Erro interno ao atualizar gênero. Tente novamente.');
    }
  }

  /**
   * 📋 Mostra todas as opções de gênero disponíveis - MELHORADO
   */
  private async showGenderOptions(context: CommandContextV2): Promise<void> {
    let message = `🏳️‍⚧️ *IDENTIDADE DE GÊNERO*\n\n`;
    
    message += `✨ *Escolha sua identidade de gênero:*\n\n`;
    
    // Categorizar opções para melhor organização
    const cisOptions = [
      { sigla: 'M', name: 'Homem cisgênero', number: 1, emoji: '👨' },
      { sigla: 'F', name: 'Mulher cisgênero', number: 2, emoji: '👩' }
    ];

    const transOptions = [
      { sigla: 'TM', name: 'Homem trans', number: 3, emoji: '🏳️‍⚧️' },
      { sigla: 'TF', name: 'Mulher trans', number: 4, emoji: '🏳️‍⚧️' },
      { sigla: 'TRANSFEM', name: 'Transfeminine', number: 16, emoji: '🏳️‍⚧️' },
      { sigla: 'TRANSMAS', name: 'Transmasculine', number: 17, emoji: '🏳️‍⚧️' }
    ];

    const nonBinaryOptions = [
      { sigla: 'NB', name: 'Não-binárie', number: 5, emoji: '⚧️' },
      { sigla: 'GF', name: 'Gênero fluido', number: 6, emoji: '🌊' },
      { sigla: 'AG', name: 'Agênero', number: 7, emoji: '⚪' },
      { sigla: 'GQ', name: 'Gênero queer', number: 8, emoji: '🌈' },
      { sigla: 'BIG', name: 'Bigênero', number: 9, emoji: '🔄' },
      { sigla: 'POLI', name: 'Poligênero', number: 10, emoji: '🔀' },
      { sigla: 'PANG', name: 'Pangênero', number: 11, emoji: '🌍' },
      { sigla: 'DEM', name: 'Demigênero', number: 12, emoji: '🌙' },
      { sigla: 'ANDR', name: 'Andrógino', number: 13, emoji: '⚖️' },
      { sigla: 'NEUT', name: 'Neutrois', number: 14, emoji: '⚫' },
      { sigla: 'INT', name: 'Intergênero', number: 15, emoji: '🔄' }
    ];

    const otherOptions = [
      { sigla: 'X', name: 'Prefere não dizer', number: 18, emoji: '❓' }
    ];

    // Seção Cisgênero
    message += `👥 *CISGÊNERO:*\n`;
    cisOptions.forEach(option => {
      message += `${option.emoji} \`${option.sigla}\` ou \`${option.number}\` - ${option.name}\n`;
    });
    message += `\n`;

    // Seção Transgênero
    message += `🏳️‍⚧️ *TRANSGÊNERO:*\n`;
    transOptions.forEach(option => {
      message += `${option.emoji} \`${option.sigla}\` ou \`${option.number}\` - ${option.name}\n`;
    });
    message += `\n`;

    // Seção Não-binário
    message += `⚧️ *NÃO-BINÁRIO:*\n`;
    nonBinaryOptions.forEach(option => {
      message += `${option.emoji} \`${option.sigla}\` ou \`${option.number}\` - ${option.name}\n`;
    });
    message += `\n`;

    // Seção Outros
    message += `❓ *OUTROS:*\n`;
    otherOptions.forEach(option => {
      message += `${option.emoji} \`${option.sigla}\` ou \`${option.number}\` - ${option.name}\n`;
    });
    message += `\n`;

    // Exemplos e instruções
    message += `💡 *COMO USAR:*\n`;
    message += `• \`!genero M\` ou \`!genero 1\` - Homem cisgênero\n`;
    message += `• \`!genero NB\` ou \`!genero 5\` - Não-binárie\n`;
    message += `• \`!genero X\` ou \`!genero 19\` - Prefere não dizer\n\n`;
    
    message += `🔒 *PRIVACIDADE:* Sua identidade será salva apenas no seu perfil.\n`;
    message += `👁️ *VER PERFIL:* \`!perfil\` ou \`!verperfil\``;

    await this.sendMessage(context, message);
  }

  /**
   * 🏳️‍⚧️ Obtém emoji específico para cada gênero
   */
  private getGenderEmoji(genderName: string): string {
    const genderEmojis: { [key: string]: string } = {
      'Homem cisgênero': '👨',
      'Mulher cisgênero': '👩',
      'Homem trans': '🏳️‍⚧️',
      'Mulher trans': '🏳️‍⚧️',
      'Transfeminine': '🏳️‍⚧️',
      'Transmasculine': '🏳️‍⚧️',
      'Não-binárie': '⚧️',
      'Gênero fluido': '🌊',
      'Agênero': '⚪',
      'Gênero queer': '🌈',
      'Bigênero': '🔄',
      'Poligênero': '🔀',
      'Pangênero': '🌍',
      'Demigênero': '🌙',
      'Andrógino': '⚖️',
      'Neutrois': '⚫',
      'Intergênero': '🔄',
      'Prefere não dizer': '❓'
    };

    return genderEmojis[genderName] || '🏳️‍⚧️';
  }

  /**
   * 💾 Atualiza o gênero do usuário no perfil
   */
  private async updateUserGender(context: CommandContextV2, genderName: string): Promise<void> {
    try {
      const userId = context.senderJid;
      if (!userId) {
        throw new Error('ID do usuário não encontrado');
      }

      // Buscar dados atuais do usuário
      const memberData = await this.memberServiceV2.getMember(userId);
      if (!memberData) {
        throw new Error('Usuário não encontrado no sistema');
      }

      // Atualizar campo de gênero no perfil
      const updateData = {
        'profile.gender': genderName,
        updatedAt: new Date()
      };

      // Salvar no banco de dados
      await this.memberServiceV2.updateMember(userId, updateData);

      console.log(`💾 [GeneroCommand] Gênero salvo: ${genderName} para ${userId}`);

    } catch (error) {
      console.error('❌ [GeneroCommand] Erro ao salvar gênero:', error);
      throw error;
    }
  }
}
