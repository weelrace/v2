import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { ValidationPipeline } from '@/validators/ValidationPipeline';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';

/**
 * 🔇 COMANDO MUTAR - VERSÃO REFATORADA
 * 
 * Ativa/desativa comandos para membros comuns no grupo.
 * Sistema de controle de comandos por nível de permissão.
 */
@injectable()
export class MutarCommandV2 extends BaseCommandV2 {
  readonly name = 'mutar';
  readonly description = 'Ativa/desativa comandos para membros comuns no grupo';
  readonly category = 'admin' as const;
  readonly usage = '!mutar [on/off]';
  readonly aliases = ['mute', 'silenciar', 'mutegrupo'];
  readonly examples = [
    '!mutar on',
    '!mutar off',
    '!mutar'
  ];

  readonly permissions = {
    level: 'admin' as const,
    requiresGroup: true,
    requiresUserAdmin: true,
    requiresBotAdmin: false,
    cooldown: 0 // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 2 segundos de cooldown
  };

  // Comandos permitidos para membros quando o grupo está mutado
  // APENAS comandos de apresentação/perfil funcionam quando mutado
    private readonly allowedCommandsWhenMuted = [
    'perfil',
    'insta',
    'niver',
    'profile',
    'instagram',
    'birthday',
    'bday',
    'reapresentacao',
    'reap',
    'ppp',
    'ppt',
    'jokenpo',
    'pedrapapeltesoura',
    'avd',
    'verdadeoudesafio',
    'vod',
    'truthordare',
    'bam',
    'banfake',
    'confissao',
    'confess',
    'anonimo',
    'revomer',
    'reviver',
    'dado',
    'dice',
    'rolar',
    'moeda',
    'coin',
    'caraoucoroa',
    'ship',
    'compatibilidade',
    'fortune',
    'biscoito',
    'sorte',
    '8ball',
    'bola8',
    'pergunta',
    'piada',
    'joke',
    'risada',
    'abraco',
    'hug',
    'abraçar',
    'beijo',
    'kiss',
    'beijar',
    'tapa',
    'slap',
    'bater',
    'carinho',
    'pat',
    'acariciar',
    'elogio',
    'compliment',
    'elogiar',
    'motivar',
    'motivate',
    'motivacao',
    'cantada',
    'pickup',
    'flertar',
    'desafio',
    'challenge',
    'desafiar',
    'verdade',
    'truth',
    'verdadeiro',
    'jogo',
    'game',
    'jogar',
    'quiz',
    'pergunta',
    'question',
    'adivinhar',
    'guess',
    'adivinhacao',
    'palavra',
    'word',
    'palavrao',
    'frase',
    'phrase',
    'sentence',
    'historia',
    'story',
    'conto',
    'poema',
    'poem',
    'poesia',
    'musica',
    'music',
    'cantar',
    'danca',
    'dance',
    'dançar',
    'arte',
    'art',
    'desenhar',
    'foto',
    'photo',
    'imagem',
    'video',
    'video',
    'filme',
    'meme',
    'meme',
    'engracado',
    'gif',
    'gif',
    'animacao',
    'sticker',
    'sticker',
    'figurinha',
    'emoji',
    'emoji',
    'emoticon',
    'reacao',
    'reaction',
    'react',
    'votar',
    'vote',
    'votacao',
    'enquete',
    'poll',
    'pesquisa',
    'sorteio',
    'raffle',
    'sorte',
    'premio',
    'prize',
    'recompensa',
    'nivel',
    'level',
    'xp',
    'rank',
    'ranking',
    'posicao',
    'score',
    'pontuacao',
    'pontos',
    'achievement',
    'conquista',
    'trofeu',
    'badge',
    'insignia',
    'medalha',
    'trophy',
    'trofeu',
    'premio',
    'medal',
    'medalha',
    'conquista'
  ];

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
        admin: true,
        blacklist: true,
        command: 'mutar'
      });

      if (!validation.ok) {
        console.log(`❌ [MutarCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [MutarCommandV2] Validação centralizada aprovada');
      
      
      const { args, isGroup, groupJid } = context;

      if (!isGroup) {
        await this.sendMessage(context, 
          '❌ *Este comando só funciona em grupos!*'
        );
        return;
      }

      // Se não passou argumentos, mostrar status atual
      if (!args || args.length === 0) {
        await this.showStatus(context);
        return;
      }

      const action = (args && args[0]).toLowerCase();

      if (action !== 'on' && action !== 'off') {
        await this.sendMessage(context, 
          '❌ *Argumento inválido!*\n\n' +
          'Use "on" ou "off".\n\n' +
          '📝 *Exemplos:*\n' +
          '• !mutar on - Muta membros comuns\n' +
          '• !mutar off - Desmuta membros comuns'
        );
        return;
      }

      // Enviar reação de processamento por 3 segundos
      await this.reactMessage(context, '🔇');
      await new Promise(resolve => setTimeout(resolve, 3000));

      if (action === 'on') {
        await this.activateMute(context);
      } else {
        await this.deactivateMute(context);
      }

    } catch (error) {
      await this.reactMessage(context, '❌');
      console.error('[MutarCommandV2] Erro ao configurar mute:', error);
    }
  }

  private async showStatus(context: CommandContextV2): Promise<void> {
    try {
      const { groupJid } = context;
      
      // Buscar status real do grupo
      const group = await this.groupService.getGroupByJid(groupJid!);
      const isMuted = group?.settings?.muted || false;
      
      const status = isMuted ? '🔇 MUTADO' : '🔊 DESMUTADO';
      const emoji = isMuted ? '🔇' : '🔊';
      
      let muteInfo = '';
      if (isMuted && group?.settings?.mutedBy && group?.settings?.mutedAt) {
        const mutedBy = group.settings.mutedBy;
        const mutedAt = new Date(group.settings.mutedAt).toLocaleString('pt-BR');
        muteInfo = `\n📅 *Mutado em:* ${mutedAt}\n👤 *Mutado por:* ${mutedBy}`;
      }
      
      await this.sendMessage(context, 
        `${emoji} *STATUS DO MUTE*\n\n` +
        `📊 *Status:* ${status}\n` +
        `👥 *Membros comuns:* ${isMuted ? 'Comandos bloqueados' : 'Comandos liberados'}\n` +
        `👑 *Admins:* Sempre podem usar comandos${muteInfo}\n\n` +
        `💡 *Como usar:*\n` +
        `• !mutar on - Mutar membros comuns\n` +
        `• !mutar off - Desmutar membros comuns\n\n` +
        `⚠️ *Atenção:* Apenas admins podem usar este comando!`
      );

    } catch (error) {
      await this.reactMessage(context, '❌');
      console.error('[MutarCommandV2] Erro ao verificar status do mute:', error);
    }
  }

  private async activateMute(context: CommandContextV2): Promise<void> {
    try {
      const { groupJid } = context;
      
      // ✅ VALIDAÇÃO E SALVAMENTO SEGURO
      const muteData = {
        muted: true,
        mutedBy: context.userId,
        mutedAt: new Date(),
        // Logs de auditoria
        muteHistory: {
          action: 'activate',
          adminId: context.userId,
          adminName: context.userName || 'Desconhecido',
          timestamp: new Date(),
          reason: 'Comando manual'
        },
        // Configurações de segurança
        muteConfig: {
          allowedCommands: this.allowedCommandsWhenMuted,
          lastUpdated: new Date(),
          version: '2.0'
        }
      };

      const success = await this.groupService.updateGroupSettings(groupJid!, muteData);

      if (success) {
        // ✅ LOG DE AUDITORIA
        await this.commandLogService.logCommand({
          command: 'mutar',
          action: 'activate',
          groupId: groupJid!,
          userId: context.userId,
          success: true,
          metadata: { muteData }
        });

        // Reação de sucesso
        await this.reactMessage(context, '✅');
        await this.sendMessage(context, 
          '🔇 *Grupo mutado com sucesso!*\n\n' +
          '👥 *Membros comuns:* Apenas comandos de apresentação\n' +
          '👑 *Admins:* Sempre podem usar comandos\n' +
          '✅ *Permitidos:* ' + this.allowedCommandsWhenMuted.slice(0, 10).join(', ') + '...\n\n' +
          `📅 *Mutado em:* ${new Date().toLocaleString('pt-BR')}\n` +
          `👤 *Por:* ${context.userName || 'Admin'}`
        );
        console.log(`🔇 [MutarCommand] Grupo ${groupJid} mutado com sucesso - LOGS SALVOS`);
      } else {
        await this.reactMessage(context, '❌');
        await this.sendMessage(context, '❌ *Erro ao mutar grupo!* Tente novamente.');
        
        // ✅ LOG DE ERRO
        await this.commandLogService.logCommand({
          command: 'mutar',
          action: 'activate',
          groupId: groupJid!,
          userId: context.userId,
          success: false,
          error: 'Falha ao salvar configurações no banco'
        });
        
        console.error(`❌ [MutarCommand] Erro ao mutar grupo ${groupJid} - ERRO LOGADO`);
      }

    } catch (error) {
      await this.reactMessage(context, '❌');
      console.error('[MutarCommandV2] Erro ao mutar grupo:', error);
      
      // ✅ LOG DE ERRO DE EXCEÇÃO
      await this.commandLogService.logCommand({
        command: 'mutar',
        action: 'activate',
        groupId: context.groupJid!,
        userId: context.userId,
        success: false,
        error: error instanceof Error ? error.message : 'Erro desconhecido'
      });
    }
  }

  private async deactivateMute(context: CommandContextV2): Promise<void> {
    try {
      const { groupJid } = context;
      
      // ✅ VALIDAÇÃO E SALVAMENTO SEGURO
      const unmuteData = {
        muted: false,
        mutedBy: null,
        mutedAt: null,
        // Logs de auditoria
        muteHistory: {
          action: 'deactivate',
          adminId: context.userId,
          adminName: context.userName || 'Desconhecido',
          timestamp: new Date(),
          reason: 'Comando manual'
        },
        // Limpar configurações de mute
        muteConfig: {
          allowedCommands: [],
          lastUpdated: new Date(),
          version: '2.0'
        }
      };

      const success = await this.groupService.updateGroupSettings(groupJid!, unmuteData);

      if (success) {
        // ✅ LOG DE AUDITORIA
        await this.commandLogService.logCommand({
          command: 'mutar',
          action: 'deactivate',
          groupId: groupJid!,
          userId: context.userId,
          success: true,
          metadata: { unmuteData }
        });

        // Reação de sucesso
        await this.reactMessage(context, '✅');
        await this.sendMessage(context, 
          '🔊 *Grupo desmutado com sucesso!*\n\n' +
          '👥 *Membros comuns:* Comandos liberados\n' +
          '👑 *Admins:* Sempre podem usar comandos\n' +
          '🎉 *Todos podem usar comandos novamente!*\n\n' +
          `📅 *Desmutado em:* ${new Date().toLocaleString('pt-BR')}\n` +
          `👤 *Por:* ${context.userName || 'Admin'}`
        );
        console.log(`🔊 [MutarCommand] Grupo ${groupJid} desmutado com sucesso - LOGS SALVOS`);
      } else {
        await this.reactMessage(context, '❌');
        await this.sendMessage(context, '❌ *Erro ao desmutar grupo!* Tente novamente.');
        
        // ✅ LOG DE ERRO
        await this.commandLogService.logCommand({
          command: 'mutar',
          action: 'deactivate',
          groupId: groupJid!,
          userId: context.userId,
          success: false,
          error: 'Falha ao salvar configurações no banco'
        });
        
        console.error(`❌ [MutarCommand] Erro ao desmutar grupo ${groupJid} - ERRO LOGADO`);
      }

    } catch (error) {
      await this.reactMessage(context, '❌');
      console.error('[MutarCommandV2] Erro ao desmutar grupo:', error);
      
      // ✅ LOG DE ERRO DE EXCEÇÃO
      await this.commandLogService.logCommand({
        command: 'mutar',
        action: 'deactivate',
        groupId: context.groupJid!,
        userId: context.userId,
        success: false,
        error: error instanceof Error ? error.message : 'Erro desconhecido'
      });
    }
  }

  /**
   * Verifica se um comando é permitido quando o grupo está mutado
   */
  public static async isCommandAllowedWhenMuted(
    commandName: string, 
    isUserAdmin: boolean, 
    groupServiceV2: GroupServiceV2, 
    groupJid: string
  ): Promise<boolean> {
    try {
      console.log(`[MutarCommandV2] Verificando comando: ${commandName}, Admin: ${isUserAdmin}, Grupo: ${groupJid}`);
      
      // Admins sempre podem usar comandos
      if (isUserAdmin) {
        console.log(`[MutarCommandV2] Admin detectado - permitindo comando ${commandName}`);
        return true;
      }

      // Implementar verificação real de mute
      const isMuted = await this.checkMuteStatusStatic(groupJid);
      
      console.log(`[MutarCommandV2] Configurações do grupo:`, { 
        commandsDisabled: isMuted, 
        disabledCommands: [] 
      });

      if (!isMuted) {
        console.log(`[MutarCommandV2] Grupo não está mutado - permitindo comando ${commandName}`);
        return true; // Grupo não está mutado
      }

      // Comandos permitidos quando mutado
      // APENAS comandos de apresentação/perfil funcionam quando mutado
      const allowedCommands = [
        'perfil', 'insta', 'niver', 'profile', 'instagram', 'birthday', 'bday', 'reapresentacao', 'reap'
      ];

      const isAllowed = allowedCommands.includes(commandName.toLowerCase());
      console.log(`[MutarCommandV2] Comando ${commandName} permitido quando mutado: ${isAllowed}`);
      
      return isAllowed;
    } catch (error) {
      console.error('[MutarCommandV2] Erro ao verificar permissão:', error);
      return true; // Em caso de erro, permitir comando
    }
  }

  /**
   * 🔇 Verifica status real de mute do grupo
   */
  private async checkMuteStatus(context: CommandContextV2): Promise<boolean> {
    try {
      const { groupJid } = context;
      
      // Buscar configurações do grupo
      const group = await this.groupService.getGroupByJid(groupJid!);
      
      if (!group || !group.settings) {
        console.log(`⚠️ [MutarCommandV2] Grupo não encontrado: ${groupJid}`);
        return false;
      }
      
      // Verificar se o grupo está mutado
      const isMuted = group.settings.muted || false;
      
      console.log(`🔇 [MutarCommandV2] Status de mute do grupo ${groupJid}: ${isMuted}`);
      
      return isMuted;
    } catch (error) {
      console.error(`❌ [MutarCommandV2] Erro ao verificar status de mute:`, error);
      return false;
    }
  }

  /**
   * 🔇 Verifica status real de mute do grupo (método estático)
   */
  private static async checkMuteStatusStatic(groupJid: string): Promise<boolean> {
    try {
      // Buscar configurações do grupo usando GroupUnified primeiro
      const { GroupUnified, GroupV2 } = await import('@/database/models/v2');
      
      // ✅ NOVO: Buscar primeiro em groups_unified (sistema principal)
      let group: any = await GroupUnified.findOne({ groupId: groupJid }).lean();
      
      if (!group) {
        // Fallback: buscar em groups_v2
        group = await GroupV2.findOne({ groupId: groupJid }).lean();
      }
      
      if (!group || !(group as any).settings) {
        console.log(`⚠️ [MutarCommandV2] Grupo não encontrado: ${groupJid}`);
        return false;
      }
      
      // Verificar se o grupo está mutado
      const isMuted = (group as any).settings.muted || false;
      
      console.log(`🔇 [MutarCommandV2] Status de mute do grupo ${groupJid}: ${isMuted}`);
      
      return isMuted;
    } catch (error) {
      console.error(`❌ [MutarCommandV2] Erro ao verificar status de mute:`, error);
      return false;
    }
  }
}
