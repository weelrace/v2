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
 * 📱 COMANDO INSTALISTA - VERSÃO V2
 * 
 * Lista todos os usuários que cadastraram Instagram no sistema.
 * Organiza por grupos e mostra estatísticas.
 */
@injectable()
export class InstaListaCommandV2 extends BaseCommandV2 {
  // Propriedades obrigatórias da BaseCommandV2
  protected readonly name = 'instalista';
  protected readonly description = 'Lista todos os usuários que cadastraram Instagram';
  protected readonly usage = '!instalista';
  protected readonly category = 'user';
  protected readonly permissions = { 
    level: 'member' as const, 
    requiresGroup: false, 
    requiresUserAdmin: false, 
    requiresBotAdmin: false, 
    cooldown: 10 
  };
  protected readonly aliases = ['instalista', 'instalist', 'instagramlist'];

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
      console.log(`📱 [InstaListaCommand] Comando executado por ${context.senderJid}`);
      
      // 🔧 VALIDAÇÃO CENTRALIZADA COM PIPELINE
      const validation = await this.validationPipeline.validate(context, {
        group: false,
        member: true,
        admin: false,
        blacklist: true,
        command: 'instalista'
      });

      if (!validation.ok) {
        console.log(`❌ [InstaListaCommand] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [InstaListaCommand] Validação centralizada aprovada');
      
      await this.reactMessage(context, '📱');

      // Buscar todos os usuários com Instagram cadastrado
      const usersWithInstagram = await this.memberService.findMembers({ 
        instagram: { $exists: true, $ne: null },
        isActive: true 
      });
      
      if (!usersWithInstagram || usersWithInstagram.length === 0) {
        await this.sendMessage(context, 
          '📱 *LISTA DE INSTAGRAM*\n\n' +
          '📭 Nenhum usuário cadastrou Instagram ainda.\n\n' +
          '💡 *Para cadastrar seu Instagram:*\n' +
          '• Use o comando !cadastrar instagram @seuusuario\n' +
          '• Ou !perfil instagram @seuusuario'
        );
        return;
      }

      // Organizar por grupos
      const usersByGroup = await this.organizeUsersByGroup(usersWithInstagram);
      
      // Gerar relatório
      const report = await this.generateInstagramReport(usersByGroup);
      
      await this.sendMessage(context, report);

      // Log da execução
      await this.commandLogService.logCommand({
        command: 'instalista',
        userId: context.senderJid,
        groupId: context.groupJid || context.chatId || '',
        success: true,
        executionTime: Date.now(),
        metadata: {
          totalUsers: usersWithInstagram.length,
          totalGroups: Object.keys(usersByGroup).length
        }
      });

    } catch (error) {
      console.error('❌ [InstaListaCommand] Erro na execução:', error);
      await this.handleError(context, error, 'Erro ao listar usuários com Instagram');
    }
  }

  /**
   * 📊 ORGANIZAR USUÁRIOS POR GRUPO
   */
  private async organizeUsersByGroup(users: any[]): Promise<Record<string, any[]>> {
    const usersByGroup: Record<string, any[]> = {};
    
    for (const user of users) {
      try {
        // Buscar grupos onde o usuário está presente
        const userGroups = await this.groupService.getUserGroups(user.id);
        
        for (const group of userGroups) {
          if (!usersByGroup[group.groupId]) {
            usersByGroup[group.groupId] = [];
          }
          usersByGroup[group.groupId].push({
            ...user,
            groupName: group.name || group.subject || 'Grupo Desconhecido'
          });
        }
      } catch (error) {
        console.error(`❌ [InstaListaCommand] Erro ao buscar grupos do usuário ${user.id}:`, error);
      }
    }
    
    return usersByGroup;
  }

  /**
   * 📋 GERAR RELATÓRIO DE INSTAGRAM
   */
  private async generateInstagramReport(usersByGroup: Record<string, any[]>): Promise<string> {
    let report = '📱 *LISTA DE INSTAGRAM - USUÁRIOS CADASTRADOS*\n\n';
    
    const totalUsers = Object.values(usersByGroup).flat().length;
    const totalGroups = Object.keys(usersByGroup).length;
    
    report += `📊 *ESTATÍSTICAS GERAIS:*\n`;
    report += `👥 Total de usuários: ${totalUsers}\n`;
    report += `🏠 Total de grupos: ${totalGroups}\n`;
    report += `📅 Data: ${new Date().toLocaleString('pt-BR')}\n\n`;
    
    report += '━━━━━━━━━━━━━━━━━━━━━━\n\n';
    
    // Listar por grupos
    for (const [groupId, users] of Object.entries(usersByGroup)) {
      const groupName = users[0]?.groupName || 'Grupo Desconhecido';
      
      report += `🏠 *${groupName}*\n`;
      report += `👥 ${users.length} usuário(s) com Instagram\n\n`;
      
      users.forEach((user, index) => {
        const displayName = user.pushName || user.name || user.displayName || 'Usuário';
        const instagram = user.socialMedia?.instagram || 'N/A';
        const number = user.number ? this.formatNumber(user.number) : 'N/A';
        
        report += `${index + 1}. *${displayName}*\n`;
        report += `   📱 Instagram: @${instagram}\n`;
        report += `   📞 Número: ${number}\n`;
        report += `   📅 Cadastrado: ${new Date(user.createdAt).toLocaleDateString('pt-BR')}\n\n`;
      });
      
      report += '━━━━━━━━━━━━━━━━━━━━━━\n\n';
    }
    
    report += '💡 *COMANDOS RELACIONADOS:*\n';
    report += '• `!cadastrar instagram @usuario` - Cadastrar Instagram\n';
    report += '• `!perfil` - Ver seu perfil\n';
    report += '• `!signolista` - Lista de signos\n';
    report += '• `!instalista` - Ver esta lista novamente\n\n';
    
    report += '🎉 *Obrigado por usar o Amanda Bot V3.2!*';
    
    return report;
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