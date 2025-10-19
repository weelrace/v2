import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { MemberV2 } from '@/database/models/v2/MemberV2Schema';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
import { ValidationPipeline } from '@/validators/ValidationPipeline';

@injectable()
export class InstaCommandV2 extends BaseCommandV2 {
  readonly name = 'insta';
  readonly description = '📸 Configura seu Instagram no perfil';
  readonly category = 'user' as const;
  readonly usage = '!insta @usuario ou !insta https://instagram.com/usuario';
  readonly aliases = ['instagram'];
  readonly examples = ['!insta @usuario', '!instagram https://instagram.com/usuario', '!insta usuario'];

  readonly permissions = {
    level: 'member' as const,
    requiresGroup: true,
    requiresUserAdmin: false,
    requiresBotAdmin: false,
    cooldown: 0 // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE
  };
  constructor(
    @inject(TYPES.GroupServiceV2) groupService: GroupServiceV2,
    @inject(TYPES.MemberServiceV2) memberService: MemberServiceV2,
    @inject(TYPES.MessageServiceV2) messageService: MessageServiceV2,
    @inject(TYPES.CommandLogServiceV2) commandLogService: CommandLogServiceV2,
    @inject(TYPES.StatsServiceV2) statsService: StatsServiceV2,
    @inject(TYPES.PerformanceMonitor) performanceMonitor: PerformanceMonitor,
    @inject(TYPES.ValidationPipeline) private validationPipeline: ValidationPipeline
  ) {
    super(groupService, memberService, messageService, commandLogService, statsService, performanceMonitor);
    
  }

  


  async execute(context: CommandContextV2): Promise<void> {
    try {
      // 🔧 VALIDAÇÃO CENTRALIZADA COM PIPELINE
      const validation = await this.validationPipeline.validate(context, {
        group: true,
        member: true,
        admin: false,
        blacklist: true,
        command: 'instacommandv2'
      });

      if (!validation.ok) {
        console.log(`❌ [InstaCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [InstaCommandV2] Validação centralizada aprovada');
      const { isGroup, args, message, senderJid } = context;
      
      if (!senderJid) {
        await this.sendMessage(context, '❌ *Erro: Não foi possível identificar o usuário!*');
        return;
      }

      if (!isGroup) {
        await this.sendMessage(context, '❌ *Este comando só funciona em grupos!*');
        return;
      }

      // Se não tem argumentos, mostrar ajuda
      if (!args || args.length === 0) {
        await this.sendMessage(context, 
          '❌ *Instagram não fornecido!*\n\n' +
          '📝 *Como usar:*\n' +
          '• !insta @usuario\n' +
          '• !insta usuario (sem @)\n' +
          '• !insta https://instagram.com/usuario\n\n' +
          '💡 *Exemplos:*\n' +
          '• !insta @maria123\n' +
          '• !insta joao456\n' +
          '• !insta https://instagram.com/ana789\n\n' +
          '📸 *FUNCIONALIDADES:*\n' +
          '• Configura seu Instagram no perfil\n' +
          '• Use !instalista para ver a lista de todos os Instagrams\n' +
          '• Validação automática de formato'
        );
        return;
      }

      const instagramInput = (args || []).join(' ').trim();

      // Validar formato do Instagram
      const instagram = this.validateInstagram(instagramInput);
      if (!instagram) {
        await this.sendMessage(context, 
          '❌ *Formato inválido!*\n\n' +
          '📝 *Como usar:*\n' +
          '• !insta @usuario\n' +
          '• !insta usuario (sem @)\n' +
          '• !insta https://instagram.com/usuario\n\n' +
          '💡 *Exemplos:*\n' +
          '• !insta @maria123\n' +
          '• !insta joao456\n' +
          '• !insta https://instagram.com/ana789\n\n' +
          '📸 *FUNCIONALIDADES:*\n' +
          '• Configura seu Instagram no perfil\n' +
          '• Use !insta sem argumentos para ver a lista\n' +
          '• Validação automática de formato'
        );
        return;
      }

      // Buscar ou criar o usuário
      let member = await MemberV2.findOne({ id: senderJid });
      if (!member) {
        // Criar novo membro se não existir
        member = new MemberV2({
          id: senderJid,
          number: senderJid.split('@')[0],
          pushName: message?.pushName || 'Usuário',
          isBot: false,
          isActive: true,
          totalMessages: 0,
          totalCommands: 0,
          totalGroups: 1,
          lastActivity: new Date(),
          preferences: {
            language: 'pt-BR',
            timezone: 'America/Sao_Paulo',
            notifications: true,
            privacy: {
              showLastSeen: true,
              showProfilePic: true,
              showStatus: true
            }
          }
        });
      }

      // Salvar o Instagram no campo correto (profile.instagram)
      if (!(member as any).profile) {
        (member as any).profile = {};
      }
      (member as any).profile.instagram = instagram;
      await member.save();

      await this.sendMessage(context, 
        '✅ *Instagram configurado com sucesso!*\n\n' +
        '📸 *Seu Instagram:* ' + instagram + '\n' +
        '🔗 *Link:* https://instagram.com/' + instagram.replace('@', '') + '\n\n' +
        '💡 *Dica:* Use !instalista para ver a lista de todos os Instagrams cadastrados!'
      );

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao configurar Instagram');
    }
  }


  private validateInstagram(input: string): string | null {
    // Remover espaços
    input = input.trim();
    
    // Se for uma URL do Instagram
    if (input.includes('instagram.com/')) {
      const match = input.match(/instagram\.com\/([a-zA-Z0-9._]+)/);
      if (match) {
        return '@' + match[1];
      }
    }
    
    // Se já tem @
    if (input.startsWith('@')) {
      const username = input.substring(1);
      if (/^[a-zA-Z0-9._]+$/.test(username)) {
        return input;
      }
    }
    
    // Se não tem @, adicionar
    if (/^[a-zA-Z0-9._]+$/.test(input)) {
      return '@' + input;
    }
    
    return null;
  }
}
