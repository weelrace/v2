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
 * ♈ COMANDO SIGNOLISTA - VERSÃO V2
 * 
 * Lista todos os usuários organizados por signos.
 * Mostra estatísticas e distribuição por grupos.
 */
@injectable()
export class SignoListaCommandV2 extends BaseCommandV2 {
  // Propriedades obrigatórias da BaseCommandV2
  protected readonly name = 'signolista';
  protected readonly description = 'Lista todos os usuários organizados por signos';
  protected readonly usage = '!signolista';
  protected readonly category = 'user';
  protected readonly permissions = { 
    level: 'member' as const, 
    requiresGroup: false, 
    requiresUserAdmin: false, 
    requiresBotAdmin: false, 
    cooldown: 10 
  };
  protected readonly aliases = ['signolista', 'signolist', 'signos'];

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
      console.log(`♈ [SignoListaCommand] Comando executado por ${context.senderJid}`);
      
      // 🔧 VALIDAÇÃO CENTRALIZADA COM PIPELINE
      const validation = await this.validationPipeline.validate(context, {
        group: false,
        member: true,
        admin: false,
        blacklist: true,
        command: 'signolista'
      });

      if (!validation.ok) {
        console.log(`❌ [SignoListaCommand] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [SignoListaCommand] Validação centralizada aprovada');
      
      await this.reactMessage(context, '♈');

      // Buscar todos os usuários com signo cadastrado
      const usersWithSigno = await this.memberService.findMembers({ 
        signo: { $exists: true, $ne: null },
        isActive: true 
      });
      
      if (!usersWithSigno || usersWithSigno.length === 0) {
        await this.sendMessage(context, 
          '♈ *LISTA DE SIGNOS*\n\n' +
          '📭 Nenhum usuário cadastrou signo ainda.\n\n' +
          '💡 *Para cadastrar seu signo:*\n' +
          '• Use o comando !cadastrar signo [seu signo]\n' +
          '• Ou !perfil signo [seu signo]\n\n' +
          '🌟 *Signos disponíveis:*\n' +
          'Áries, Touro, Gêmeos, Câncer, Leão, Virgem,\n' +
          'Libra, Escorpião, Sagitário, Capricórnio, Aquário, Peixes'
        );
        return;
      }

      // Organizar por signos
      const usersBySigno = this.organizeUsersBySigno(usersWithSigno);
      
      // Gerar relatório
      const report = await this.generateSignoReport(usersBySigno);
      
      await this.sendMessage(context, report);

      // Log da execução
      await this.commandLogService.logCommand({
        command: 'signolista',
        userId: context.senderJid,
        groupId: context.groupJid || context.chatId || '',
        success: true,
        executionTime: Date.now(),
        metadata: {
          totalUsers: usersWithSigno.length,
          totalSignos: Object.keys(usersBySigno).length
        }
      });

    } catch (error) {
      console.error('❌ [SignoListaCommand] Erro na execução:', error);
      await this.handleError(context, error, 'Erro ao listar usuários por signos');
    }
  }

  /**
   * ♈ ORGANIZAR USUÁRIOS POR SIGNO
   */
  private organizeUsersBySigno(users: any[]): Record<string, any[]> {
    const usersBySigno: Record<string, any[]> = {};
    
    for (const user of users) {
      const signo = user.personalInfo?.signo;
      if (signo) {
        if (!usersBySigno[signo]) {
          usersBySigno[signo] = [];
        }
        usersBySigno[signo].push(user);
      }
    }
    
    return usersBySigno;
  }

  /**
   * 📋 GERAR RELATÓRIO DE SIGNOS
   */
  private async generateSignoReport(usersBySigno: Record<string, any[]>): Promise<string> {
    let report = '♈ *LISTA DE SIGNOS - USUÁRIOS CADASTRADOS*\n\n';
    
    const totalUsers = Object.values(usersBySigno).flat().length;
    const totalSignos = Object.keys(usersBySigno).length;
    
    report += `📊 *ESTATÍSTICAS GERAIS:*\n`;
    report += `👥 Total de usuários: ${totalUsers}\n`;
    report += `♈ Total de signos: ${totalSignos}\n`;
    report += `📅 Data: ${new Date().toLocaleString('pt-BR')}\n\n`;
    
    report += '━━━━━━━━━━━━━━━━━━━━━━\n\n';
    
    // Ordenar signos por ordem zodiacal
    const signosOrder = [
      'Áries', 'Touro', 'Gêmeos', 'Câncer', 'Leão', 'Virgem',
      'Libra', 'Escorpião', 'Sagitário', 'Capricórnio', 'Aquário', 'Peixes'
    ];
    
    // Listar por signos
    for (const signo of signosOrder) {
      if (usersBySigno[signo] && usersBySigno[signo].length > 0) {
        const users = usersBySigno[signo];
        const emoji = this.getSignoEmoji(signo);
        
        report += `${emoji} *${signo}*\n`;
        report += `👥 ${users.length} usuário(s)\n\n`;
        
        users.forEach((user, index) => {
          const displayName = user.pushName || user.name || user.displayName || 'Usuário';
          const number = user.number ? this.formatNumber(user.number) : 'N/A';
          const instagram = user.socialMedia?.instagram ? `@${user.socialMedia.instagram}` : 'N/A';
          
          report += `${index + 1}. *${displayName}*\n`;
          report += `   📞 Número: ${number}\n`;
          report += `   📱 Instagram: ${instagram}\n`;
          report += `   📅 Cadastrado: ${new Date(user.createdAt).toLocaleDateString('pt-BR')}\n\n`;
        });
        
        report += '━━━━━━━━━━━━━━━━━━━━━━\n\n';
      }
    }
    
    // Estatísticas por signo
    report += '📊 *ESTATÍSTICAS POR SIGNO:*\n\n';
    for (const signo of signosOrder) {
      if (usersBySigno[signo] && usersBySigno[signo].length > 0) {
        const emoji = this.getSignoEmoji(signo);
        const count = usersBySigno[signo].length;
        const percentage = ((count / totalUsers) * 100).toFixed(1);
        
        report += `${emoji} ${signo}: ${count} usuário(s) (${percentage}%)\n`;
      }
    }
    
    report += '\n💡 *COMANDOS RELACIONADOS:*\n';
    report += '• `!cadastrar signo [seu signo]` - Cadastrar signo\n';
    report += '• `!perfil` - Ver seu perfil\n';
    report += '• `!instalista` - Lista de Instagram\n';
    report += '• `!signolista` - Ver esta lista novamente\n\n';
    
    report += '🌟 *Obrigado por usar o Amanda Bot V3.2!*';
    
    return report;
  }

  /**
   * 🌟 OBTER EMOJI DO SIGNO
   */
  private getSignoEmoji(signo: string): string {
    const emojis: Record<string, string> = {
      'Áries': '♈',
      'Touro': '♉',
      'Gêmeos': '♊',
      'Câncer': '♋',
      'Leão': '♌',
      'Virgem': '♍',
      'Libra': '♎',
      'Escorpião': '♏',
      'Sagitário': '♐',
      'Capricórnio': '♑',
      'Aquário': '♒',
      'Peixes': '♓'
    };
    
    return emojis[signo] || '♈';
  }

  /**
   * 📞 FORMATAR NÚMERO PARA EXIBIÇÃO
   */
  private formatNumber(number: string): string {
    if (!number) return 'N/A';
    
    // Formatar número brasileiro
    if (number.length === 13 && number.startsWith('55')) {
      return `+55 ${number.substring(2, 4)} ${number.substring(4, 9)}-${number.substring(9)}`;
    } else if (number.length === 12 && number.startsWith('55')) {
      return `+55 ${number.substring(2, 4)} ${number.substring(4, 8)}-${number.substring(8)}`;
    } else {
      return `+${number}`;
    }
  }
}
