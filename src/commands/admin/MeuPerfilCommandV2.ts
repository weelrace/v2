/**
 * 👤 COMANDO MEU PERFIL - Amanda Bot V3.2
 * 
 * Comando para usuários verem seu próprio perfil/cargo
 */

import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { ValidationPipeline } from '@/validators/ValidationPipeline';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';

@injectable()
export class MeuPerfilCommandV2 extends BaseCommandV2 {
  readonly name = 'meucargo';
  readonly description = '👤 Mostra seu próprio cargo no grupo';
  readonly category = 'admin' as const;
  readonly usage = '!meucargo';
  readonly aliases = ['vercargo'];
  readonly examples = [
    '!meucargo - Mostra seu cargo',
    '!vercargo - Alias para ver seu cargo'
  ];

  readonly permissions = {
    level: 'member' as const,
    requiresGroup: true,
    requiresUserAdmin: false,
    requiresBotAdmin: false,
    cooldown: 5
  };

  private validationPipeline!: ValidationPipeline;

  constructor(
    @inject(TYPES.MemberServiceV2) private memberServiceV2: MemberServiceV2,
    @inject(TYPES.GroupServiceV2) groupService: any,
    @inject(TYPES.MemberServiceV2) memberService: any,
    @inject(TYPES.MessageServiceV2) messageService: any,
    @inject(TYPES.CommandLogServiceV2) commandLogService: any,
    @inject(TYPES.StatsServiceV2) statsService: any,
    @inject(TYPES.PerformanceMonitor) performanceMonitor: any,
    @inject(TYPES.ValidationPipeline) validationPipeline: ValidationPipeline
  ) {
    super(groupService, memberService, messageService, commandLogService, statsService, performanceMonitor);
    this.validationPipeline = validationPipeline;
  }

  async execute(context: CommandContextV2): Promise<void> {
    try {
      // 🔧 VALIDAÇÃO CENTRALIZADA COM PIPELINE
      const validation = await this.validationPipeline.validate(context, {
        group: true,
        member: true,
        admin: false,
        blacklist: true,
        command: 'meuperfil'
      });

      if (!validation.ok) {
        console.log(`❌ [MeuPerfilCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [MeuPerfilCommandV2] Validação centralizada aprovada');
      
      const { senderJid, isGroup } = context;

      if (!isGroup) {
        await this.sendMessage(context, '❌ *Este comando só funciona em grupos!*');
        return;
      }

      await this.reactMessage(context, '👤');

      // Buscar dados do usuário
      const userData = await this.memberServiceV2.getMember(senderJid || '');
      
      if (!userData || !userData.raw?.cargo) {
        await this.sendMessage(context, 
          '👤 *Seu Cargo*\n\n' +
          '❌ *Você ainda não tem um cargo definido.*\n\n' +
          '💡 *Para definir um cargo, peça para um administrador usar:*\n' +
          '• `!cargo @seu_nome [cargo]`'
        );
        return;
      }

      const cargo = userData.raw.cargo;
      const userName = context.message?.pushName || senderJid?.split('@')[0] || 'Usuário';

      // Construir mensagem do cargo
      let message = `👤 *Seu Cargo*\n\n`;
      message += `👤 **Usuário:** ${userName}\n`;
      message += `🎭 **Cargo:** ${cargo.text}\n`;
      
      if (cargo.hasImage) {
        message += `📷 **Imagem:** ✅ Incluída\n`;
      } else {
        message += `📷 **Imagem:** ❌ Não definida\n`;
      }
      
      if (cargo.createdAt) {
        const createdDate = new Date(cargo.createdAt).toLocaleDateString('pt-BR');
        message += `📅 **Definido em:** ${createdDate}\n`;
      }

      if (cargo.createdBy) {
        const createdBy = cargo.createdBy.split('@')[0];
        message += `👑 **Definido por:** ${createdBy}\n`;
      }

      await this.sendMessage(context, message);
      
      // Reagir com ✅
      await this.reactMessage(context, '✅');

      console.log(`👤 [MeuPerfilCommandV2] Cargo exibido para ${senderJid}`);

    } catch (error) {
      console.error('❌ [MeuPerfilCommandV2] Erro ao exibir cargo:', error);
      await this.sendError(context, 'Erro interno ao exibir cargo. Tente novamente.');
    }
  }
}
