import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
import { ValidationPipeline } from '@/validators/ValidationPipeline';
import { MongoClient } from 'mongodb';

@injectable()
export class FixWelcomeSystemCommandV2 extends BaseCommandV2 {
  readonly name = 'fixwelcome' as const;
  private validationPipeline!: ValidationPipeline;
  readonly description = '🔧 Corrige sistema de boas-vindas em todos os grupos';
  readonly category = 'owner' as const;
  readonly usage = '!fixwelcome';
  readonly aliases = ['fixbemvindo', 'corrigirbemvindo'];
  readonly examples = ['!fixwelcome'];

  readonly permissions = {
    level: 'owner' as const,
    requiresGroup: false,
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
    @inject(TYPES.ValidationPipeline) validationPipeline: ValidationPipeline
  ) {
    super(groupService, memberService, messageService, commandLogService, statsService, performanceMonitor);
    this.validationPipeline = validationPipeline;
  }

  async execute(context: CommandContextV2): Promise<void> {
    try {
      // 🔧 VALIDAÇÃO CENTRALIZADA COM PIPELINE
      const validation = await this.validationPipeline.validate(context, {
        group: false,
        member: true,
        admin: false,
        blacklist: true,
        command: 'fixwelcome'
      });

      if (!validation.ok) {
        console.log(`❌ [FixWelcomeSystemCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [FixWelcomeSystemCommandV2] Validação centralizada aprovada');
      
      await this.reactMessage(context, '🔧');
      
      await this.sendMessage(context, 
        '🔧 *INICIANDO CORREÇÃO DO SISTEMA DE BOAS-VINDAS*\n\n' +
        '⏳ Aguarde, isso pode levar alguns minutos...\n' +
        '📊 Processando todos os grupos...'
      );

      // Executar correção
      const result = await this.fixWelcomeSystem();

      if (result.success) {
        await this.sendMessage(context, 
          '🎉 *CORREÇÃO CONCLUÍDA COM SUCESSO!*\n\n' +
          `📊 *Estatísticas:*\n` +
          `• Grupos processados: ${result.groupsProcessed}\n` +
          `• Grupos atualizados: ${result.groupsUpdated}\n` +
          `• Mensagens preservadas: ${result.messagesPreserved}\n\n` +
          '✅ *Sistema de boas-vindas ativado em todos os grupos!*\n' +
          '✅ *Mensagens personalizadas foram preservadas!*\n' +
          '✅ *Cada grupo agora tem suas próprias configurações!*\n\n' +
          '🔧 *Problema resolvido:* Configurações globais não afetam mais grupos individuais'
        );
        await this.reactMessage(context, '✅');
      } else {
        await this.sendMessage(context, 
          '❌ *ERRO DURANTE A CORREÇÃO*\n\n' +
          `💥 Erro: ${result.error}\n\n` +
          '🔧 Tente novamente ou verifique os logs do sistema.'
        );
        await this.reactMessage(context, '❌');
      }

    } catch (error) {
      await this.handleError(context, error, 'Erro ao corrigir sistema de boas-vindas');
    }
  }

  /**
   * 🔧 Corrigir sistema de boas-vindas
   */
  private async fixWelcomeSystem(): Promise<{
    success: boolean;
    groupsProcessed: number;
    groupsUpdated: number;
    messagesPreserved: number;
    error?: string;
  }> {
    const mongoUri = process.env.MONGODB_URI;
    if (!mongoUri) {
      return {
        success: false,
        groupsProcessed: 0,
        groupsUpdated: 0,
        messagesPreserved: 0,
        error: 'MONGODB_URI não configurado'
      };
    }

    const client = new MongoClient(mongoUri);
    
    try {
      console.log('🔌 [FixWelcomeSystemCommandV2] Conectando ao MongoDB...');
      await client.connect();
      
      const db = client.db(process.env.MONGODB_DB_NAME || 'amandav2');
      const groupsCollection = db.collection('groups');
      
      console.log('📊 [FixWelcomeSystemCommandV2] Buscando todos os grupos...');
      const groups = await groupsCollection.find({}).toArray();
      
      console.log(`📋 [FixWelcomeSystemCommandV2] Encontrados ${groups.length} grupos`);
      
      let updatedCount = 0;
      let preservedMessages = 0;
      
      for (const group of groups) {
        try {
          console.log(`🔧 [FixWelcomeSystemCommandV2] Processando grupo: ${group.groupId}`);
          
          // Preparar atualizações
          const updates: any = {};
          
          // 1. Garantir que settings existe e está correto
          if (!group.settings) {
            updates.settings = {
              whoCanSendMessages: 'everyone',
              whoCanChangeInfo: 'admins',
              whoCanAddMembers: 'admins',
              whoCanRemoveMembers: 'admins',
              whoCanPromote: 'admins',
              whoCanDemote: 'admins',
              prefix: '!',
              aiEnabled: true,
              welcomeEnabled: true, // ✅ SEMPRE ATIVO por padrão
              goodbyeEnabled: true, // ✅ SEMPRE ATIVO por padrão
              antilinkEnabled: false,
              antifakeEnabled: false,
              antifloodEnabled: false,
              autoReplyEnabled: false,
              anonimatoEnabled: false,
              autostickerEnabled: false,
              stickerEnabled: true,
              musicEnabled: true,
              revealDeletedEnabled: false,
              activePersonality: 'padrao',
              disabledCommands: [],
              blacklist: [],
              wordFilter: []
            };
          } else {
            // Atualizar apenas os campos necessários
            updates['settings.welcomeEnabled'] = true;
            updates['settings.goodbyeEnabled'] = true;
          }
          
          // 2. Garantir que messages existe e está correto
          if (!group.messages) {
            updates.messages = {
              welcome: {
                enabled: true,
                message: '👋 Olá [@usr], BEM-VINDO AO [ndg]! 🎉[br]📝 Apresente-se para a família [ndg]:\n✨ Nome/apelido:\n🎂 Idade:\n🏡 Onde mora:\n🎯 O que mais curte:\n🌈 Sexualidade:\n💞 Relacionamento:\n📩 Privado: ON/OFF[br]📷 Não esqueça da foto com visualização normal![br]⚠️ Não esqueça de ler as regras! ⚠️'
              },
              goodbye: {
                enabled: true,
                message: '👋 [@usr] saiu do grupo [ndg]! Até logo!'
              },
              rules: '',
              description: ''
            };
          } else {
            // Preservar mensagens existentes e garantir que estão ativas
            if (group.messages.welcome) {
              updates['messages.welcome.enabled'] = true;
              if (!group.messages.welcome.message) {
                updates['messages.welcome.message'] = '👋 Olá [@usr], BEM-VINDO AO [ndg]! 🎉[br]📝 Apresente-se para a família [ndg]:\n✨ Nome/apelido:\n🎂 Idade:\n🏡 Onde mora:\n🎯 O que mais curte:\n🌈 Sexualidade:\n💞 Relacionamento:\n📩 Privado: ON/OFF[br]📷 Não esqueça da foto com visualização normal![br]⚠️ Não esqueça de ler as regras! ⚠️';
              } else {
                preservedMessages++;
              }
            } else {
              updates['messages.welcome'] = {
                enabled: true,
                message: '👋 Olá [@usr], BEM-VINDO AO [ndg]! 🎉[br]📝 Apresente-se para a família [ndg]:\n✨ Nome/apelido:\n🎂 Idade:\n🏡 Onde mora:\n🎯 O que mais curte:\n🌈 Sexualidade:\n💞 Relacionamento:\n📩 Privado: ON/OFF[br]📷 Não esqueça da foto com visualização normal![br]⚠️ Não esqueça de ler as regras! ⚠️'
              };
            }
            
            if (group.messages.goodbye) {
              updates['messages.goodbye.enabled'] = true;
              if (!group.messages.goodbye.message) {
                updates['messages.goodbye.message'] = '👋 [@usr] saiu do grupo [ndg]! Até logo!';
              }
            } else {
              updates['messages.goodbye'] = {
                enabled: true,
                message: '👋 [@usr] saiu do grupo [ndg]! Até logo!'
              };
            }
          }
          
          // 3. Adicionar timestamp de atualização
          updates.updatedAt = new Date();
          
          // 4. Aplicar atualizações
          const result = await groupsCollection.updateOne(
            { groupId: group.groupId },
            { $set: updates }
          );
          
          if (result.modifiedCount > 0) {
            updatedCount++;
            console.log(`✅ [FixWelcomeSystemCommandV2] Grupo ${group.groupId} atualizado`);
          }
          
        } catch (error) {
          console.error(`❌ [FixWelcomeSystemCommandV2] Erro ao processar grupo ${group.groupId}:`, error);
        }
      }
      
      return {
        success: true,
        groupsProcessed: groups.length,
        groupsUpdated: updatedCount,
        messagesPreserved: preservedMessages
      };
      
    } catch (error) {
      console.error('❌ [FixWelcomeSystemCommandV2] Erro durante a correção:', error);
      return {
        success: false,
        groupsProcessed: 0,
        groupsUpdated: 0,
        messagesPreserved: 0,
        error: error instanceof Error ? error.message : 'Erro desconhecido'
      };
    } finally {
      await client.close();
      console.log('🔌 [FixWelcomeSystemCommandV2] Conexão com MongoDB fechada');
    }
  }
}
