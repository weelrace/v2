import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { SignoServiceV2 } from '@/services/v2/SignoServiceV2';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
import { ValidationPipeline } from '@/validators/ValidationPipeline';

@injectable()
export class SignosCommandV2 extends BaseCommandV2 {
  readonly name = 'signos';
  readonly description = '♈ Lista pessoas do grupo organizadas por signo';
  readonly category = 'user' as const;
  readonly usage = '!signos [signo] ou !signos stats';
  readonly aliases = ['signo', 'zodiaco', 'astrologia'];
  readonly examples = ['!signos', '!signos aries', '!signos stats'];

  readonly permissions = {
    level: 'member' as const,
    requiresGroup: true,
    requiresUserAdmin: false,
    requiresBotAdmin: false,
    cooldown: 0
  };

  constructor(
    @inject(TYPES.GroupServiceV2) groupService: GroupServiceV2,
    @inject(TYPES.MemberServiceV2) memberService: MemberServiceV2,
    @inject(TYPES.MessageServiceV2) messageService: MessageServiceV2,
    @inject(TYPES.CommandLogServiceV2) commandLogService: CommandLogServiceV2,
    @inject(TYPES.StatsServiceV2) statsService: StatsServiceV2,
    @inject(TYPES.PerformanceMonitor) performanceMonitor: PerformanceMonitor,
    @inject(TYPES.SignoServiceV2) private signoService: SignoServiceV2
  ) {
    super(groupService, memberService, messageService, commandLogService, statsService, performanceMonitor);
  }

  async execute(context: CommandContextV2): Promise<void> {
    try {
      const { isGroup, args, groupId } = context;

      if (!isGroup) {
        await this.sendMessage(context, '❌ *Este comando só funciona em grupos!*');
        return;
      }

      // Reação de processamento
      await this.reactMessage(context, '♈');

      const action = args && args[0] ? args[0].toLowerCase() : 'listar';

      switch (action) {
        case 'stats':
        case 'estatisticas':
          await this.showEstatisticas(context);
          break;
          
        case 'help':
        case 'ajuda':
          await this.showHelp(context);
          break;
          
        default:
          if (this.isSignoValido(action)) {
            await this.showSignoEspecifico(context, action);
          } else {
            await this.showTodosSignos(context);
          }
          break;
      }

    } catch (error) {
      await this.handleError(context, error, 'Erro ao listar signos');
    }
  }

  /**
   * 📋 Mostrar todos os signos
   */
  private async showTodosSignos(context: CommandContextV2): Promise<void> {
    try {
      const result = await this.signoService.getPessoasPorSigno(context.groupId!);
      await this.sendMessage(context, result.message);
      
      if (result.success) {
        await this.reactMessage(context, '♈');
      } else {
        await this.reactMessage(context, '❌');
      }

    } catch (error) {
      await this.sendMessage(context, '❌ *Erro ao listar signos!*');
      await this.reactMessage(context, '❌');
    }
  }

  /**
   * ♈ Mostrar signo específico
   */
  private async showSignoEspecifico(context: CommandContextV2, signo: string): Promise<void> {
    try {
      const result = await this.signoService.getPessoasPorSigno(context.groupId!);
      
      if (!result.success) {
        await this.sendMessage(context, result.message);
        await this.reactMessage(context, '❌');
        return;
      }

      const signoEncontrado = result.signos.find(s => s.signo === signo);
      
      if (!signoEncontrado) {
        await this.sendMessage(context, 
          `♈ *SIGNO ${signo.toUpperCase()}* ♈\n\n` +
          `❌ *Nenhuma pessoa encontrada com este signo no grupo!*\n\n` +
          `💡 *Configure seu aniversário com:*\n` +
          `• !niver DD/MM\n` +
          `• !aniversario DD/MM\n` +
          `• !birthday DD/MM\n\n` +
          `🎂 *O signo será calculado automaticamente!*`
        );
        await this.reactMessage(context, '❌');
        return;
      }

      // Obter informações do signo
      const infoSigno = this.signoService.getInfoSigno(signo);
      
      let message = `♈ *SIGNO ${infoSigno.nome.toUpperCase()}* ♈\n\n`;
      
      message += `📅 *Período:* ${infoSigno.periodo}\n`;
      message += `🔥 *Elemento:* ${infoSigno.elemento}\n`;
      message += `⭐ *Qualidade:* ${infoSigno.qualidade}\n`;
      message += `🪐 *Planeta:* ${infoSigno.planeta}\n\n`;
      
      message += `👥 *PESSOAS DO GRUPO:*\n`;
      signoEncontrado.pessoas.forEach(pessoa => {
        message += `👤 *${pessoa.name}*\n`;
        message += `📅 ${pessoa.birthDate} (${pessoa.age} anos)\n`;
      });
      
      message += `\n✨ *Características:*\n`;
      infoSigno.caracteristicas.forEach(caracteristica => {
        message += `• ${caracteristica}\n`;
      });

      await this.sendMessage(context, message);
      await this.reactMessage(context, '♈');

    } catch (error) {
      await this.sendMessage(context, '❌ *Erro ao mostrar signo específico!*');
      await this.reactMessage(context, '❌');
    }
  }

  /**
   * 📊 Mostrar estatísticas
   */
  private async showEstatisticas(context: CommandContextV2): Promise<void> {
    try {
      const stats = await this.signoService.getEstatisticasSignos(context.groupId!);
      
      let message = '📊 *ESTATÍSTICAS DE SIGNOS* 📊\n\n';
      
      message += `👥 *Total de pessoas:* ${stats.totalPessoas}\n`;
      message += `♈ *Signos representados:* ${stats.signosComPessoas}/12\n`;
      message += `🏆 *Signo mais comum:* ${stats.signoMaisComum}\n\n`;
      
      message += `📈 *DISTRIBUIÇÃO:*\n`;
      stats.distribuicao.forEach(signo => {
        const barra = '█'.repeat(Math.floor(signo.percentual / 5));
        const espacos = '░'.repeat(20 - Math.floor(signo.percentual / 5));
        
        message += `${signo.emoji} *${signo.nome}*\n`;
        message += `${barra}${espacos} ${signo.percentual}% (${signo.quantidade})\n\n`;
      });
      
      message += `💡 *Configure seu aniversário:*\n`;
      message += `• !niver DD/MM\n`;
      message += `• !aniversario DD/MM\n`;
      message += `• !birthday DD/MM\n\n`;
      message += `🎂 *O signo será calculado automaticamente!*`;

      await this.sendMessage(context, message);
      await this.reactMessage(context, '📊');

    } catch (error) {
      await this.sendMessage(context, '❌ *Erro ao obter estatísticas!*');
      await this.reactMessage(context, '❌');
    }
  }

  /**
   * 💡 Mostrar ajuda
   */
  private async showHelp(context: CommandContextV2): Promise<void> {
    const helpMessage = 
      '♈ *SISTEMA DE SIGNOS* ♈\n\n' +
      '📝 *Comandos disponíveis:*\n\n' +
      '♈ *!signos* - Listar todos os signos\n' +
      '♈ *!signos [signo]* - Mostrar signo específico\n' +
      '📊 *!signos stats* - Estatísticas de signos\n' +
      '💡 *!signos help* - Esta ajuda\n\n' +
      '🎂 *COMO CONFIGURAR:*\n' +
      '• !niver DD/MM - Configurar aniversário\n' +
      '• !aniversario DD/MM - Alias para configurar\n' +
      '• !birthday DD/MM - Alias para configurar\n\n' +
      '♈ *SIGNOS DISPONÍVEIS:*\n' +
      '• aries, touro, gemeos, cancer\n' +
      '• leao, virgem, libra, escorpiao\n' +
      '• sagitario, capricornio, aquario, peixes\n\n' +
      '🎂 *O signo é calculado automaticamente baseado na data de nascimento!*';

    await this.sendMessage(context, helpMessage);
    await this.reactMessage(context, '💡');
  }

  /**
   * ✅ Verificar se é um signo válido
   */
  private isSignoValido(signo: string): boolean {
    const signosValidos = [
      'aries', 'touro', 'gemeos', 'cancer',
      'leao', 'virgem', 'libra', 'escorpiao',
      'sagitario', 'capricornio', 'aquario', 'peixes'
    ];
    
    return signosValidos.includes(signo.toLowerCase());
  }
}
