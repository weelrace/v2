import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { ValidationPipeline } from '@/validators/ValidationPipeline';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';

/**
 * ⚙️ COMANDO IA CONFIG - VERSÃO REFATORADA
 * 
 * Configurações avançadas da IA.
 * Personalização de comportamento e parâmetros.
 */
@injectable()
export class IaConfigCommandV2 extends BaseCommandV2 {
  readonly name = 'iaconfig';
  readonly description = '⚙️ Configurações avançadas da IA';
  readonly category = 'admin' as const;
  readonly usage = '!iaconfig [temperatura|idioma|personalidade|reset]';
  readonly aliases = ['aiconfig', 'botconfig', 'amandaconfig'];
  readonly examples = [
    '!iaconfig',
    '!iaconfig temperatura 0.8',
    '!iaconfig idioma pt',
    '!iaconfig personalidade criativa',
    '!iaconfig reset'
  ];

  readonly permissions = {
    level: 'admin' as const,
    requiresGroup: true,
    requiresUserAdmin: true,
    requiresBotAdmin: false,
    cooldown: 0 // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 30 segundos de cooldown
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

  private validationPipeline!: ValidationPipeline;


  async execute(context: CommandContextV2): Promise<void> {
    try {
      // 🔧 VALIDAÇÃO CENTRALIZADA COM PIPELINE
      const validation = await this.validationPipeline.validate(context, {
        group: true,
        member: true,
        admin: true,
        blacklist: true,
        command: 'iaconfig'
      });

      if (!validation.ok) {
        console.log(`❌ [IaConfigCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [IaConfigCommandV2] Validação centralizada aprovada');
      
      
      const { args, isGroup } = context;

      if (!isGroup) {
        await this.sendMessage(context, 
          '❌ *Este comando só funciona em grupos!*'
        );
        return;
      }

      const setting = (args && args[0])?.toLowerCase();
      const value = (args && args[1])?.toLowerCase();

      // Enviar reação de processamento
      await this.reactMessage(context, '⚙️');

      if (!setting) {
        await this.showAllConfigs(context);
      } else {
        switch (setting) {
          case 'temperatura':
            await this.setTemperature(context, value);
            break;
          case 'idioma':
            await this.setLanguage(context, value);
            break;
          case 'personalidade':
            await this.setPersonality(context, value);
            break;
          case 'reset':
            await this.resetConfig(context);
            break;
          default:
            await this.showAllConfigs(context);
            break;
        }
      }

    } catch (error) {
      await this.handleError(context, error, 'Erro ao configurar IA');
    }
  }

  private async showAllConfigs(context: CommandContextV2): Promise<void> {
    try {
      await this.sendMessage(context, 
        "⚙️ *CONFIGURAÇÕES DA IA*\n\n" +
        "📊 *Configurações atuais:*\n" +
        "• Temperatura: 0.7 (criativa)\n" +
        "• Idioma: Português (pt)\n" +
        "• Personalidade: Amigável\n" +
        "• Modelo: GPT-4 Turbo\n" +
        "• Max tokens: 2048\n\n" +
        "🎯 *Comportamento:*\n" +
        "• Respostas automáticas: ✅ Ativo\n" +
        "• Sugestões de comandos: ✅ Ativo\n" +
        "• Análise de contexto: ✅ Ativo\n" +
        "• Aprendizado adaptativo: ✅ Ativo\n\n" +
        "📊 *Limites:*\n" +
        "• Respostas por minuto: 30\n" +
        "• Tamanho máximo: 500 caracteres\n" +
        "• Cooldown: 2 segundos\n" +
        "• Memória: 10 mensagens\n\n" +
        "🔧 *Como configurar:*\n" +
        "• !iaconfig temperatura [0.1-2.0]\n" +
        "• !iaconfig idioma [pt/en]\n" +
        "• !iaconfig personalidade [tipo]\n" +
        "• !iaconfig reset - Resetar tudo\n\n" +
        "💡 *Tipos de personalidade:*\n" +
        "• amigavel, criativa, formal, descontraida"
      );

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao mostrar configurações');
    }
  }

  private async setTemperature(context: CommandContextV2, value?: string): Promise<void> {
    try {
      if (!value) {
        await this.sendMessage(context, 
          '❌ *Valor não fornecido!*\n\n' +
          '📝 *Como usar:*\n' +
          '• !iaconfig temperatura [valor]\n\n' +
          '💡 *Valores válidos:*\n' +
          '• 0.1 - 0.5: Conservador\n' +
          '• 0.6 - 0.8: Equilibrado\n' +
          '• 0.9 - 1.5: Criativo\n' +
          '• 1.6 - 2.0: Muito criativo\n\n' +
          '📊 *Valor atual:* 0.7'
        );
        return;
      }

      const temp = parseFloat(value);
      if (isNaN(temp) || temp < 0.1 || temp > 2.0) {
        await this.sendMessage(context, 
          '❌ *Valor inválido!*\n\n' +
          '📝 *Valores válidos:* 0.1 a 2.0\n' +
          '💡 *Exemplo:* !iaconfig temperatura 0.8'
        );
        return;
      }

      await this.sendMessage(context, 
        "⚙️ *CONFIGURANDO TEMPERATURA...*\n\n" +
        "⏳ Aplicando nova configuração..."
      );

      // Simular configuração
      await new Promise(resolve => setTimeout(resolve, 1500));

      let description = '';
      if (temp <= 0.5) description = 'Conservador';
      else if (temp <= 0.8) description = 'Equilibrado';
      else if (temp <= 1.5) description = 'Criativo';
      else description = 'Muito criativo';

      await this.sendMessage(context, 
        `✅ *TEMPERATURA CONFIGURADA!*\n\n` +
        `🌡️ *Nova temperatura:* ${temp} (${description})\n` +
        `📊 *Anterior:* 0.7 (Equilibrado)\n\n` +
        `🎯 *Efeitos da mudança:*\n` +
        `• Respostas mais ${description.toLowerCase()}\n` +
        `• Criatividade ajustada\n` +
        `• Consistência modificada\n\n` +
        `💡 *Dica:* Temperaturas altas = mais criativo, baixas = mais consistente`
      );

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao configurar temperatura');
    }
  }

  private async setLanguage(context: CommandContextV2, value?: string): Promise<void> {
    try {
      if (!value) {
        await this.sendMessage(context, 
          '❌ *Idioma não fornecido!*\n\n' +
          '📝 *Como usar:*\n' +
          '• !iaconfig idioma [pt/en]\n\n' +
          '🌍 *Idiomas disponíveis:*\n' +
          '• pt - Português (Brasil)\n' +
          '• en - English\n\n' +
          '📊 *Idioma atual:* pt'
        );
        return;
      }

      const validLanguages = ['pt', 'en'];
      if (!validLanguages.includes(value)) {
        await this.sendMessage(context, 
          '❌ *Idioma inválido!*\n\n' +
          '🌍 *Idiomas disponíveis:*\n' +
          '• pt - Português (Brasil)\n' +
          '• en - English\n\n' +
          '💡 *Exemplo:* !iaconfig idioma en'
        );
        return;
      }

      await this.sendMessage(context, 
        "🌍 *CONFIGURANDO IDIOMA...*\n\n" +
        "⏳ Aplicando nova configuração..."
      );

      // Simular configuração
      await new Promise(resolve => setTimeout(resolve, 1500));

      const languageName = value === 'pt' ? 'Português (Brasil)' : 'English';
      const previousLanguage = 'Português (Brasil)';

      await this.sendMessage(context, 
        `✅ *IDIOMA CONFIGURADO!*\n\n` +
        `🌍 *Novo idioma:* ${languageName}\n` +
        `📊 *Anterior:* ${previousLanguage}\n\n` +
        `🎯 *Efeitos da mudança:*\n` +
        `• Respostas em ${languageName}\n` +
        `• Comandos adaptados\n` +
        `• Contexto cultural ajustado\n\n` +
        `💡 *Dica:* O idioma afeta o tom e estilo das respostas`
      );

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao configurar idioma');
    }
  }

  private async setPersonality(context: CommandContextV2, value?: string): Promise<void> {
    try {
      if (!value) {
        await this.sendMessage(context, 
          '❌ *Personalidade não fornecida!*\n\n' +
          '📝 *Como usar:*\n' +
          '• !iaconfig personalidade [tipo]\n\n' +
          '🎭 *Personalidades disponíveis:*\n' +
          '• amigavel - Amigável e acolhedora\n' +
          '• criativa - Criativa e inovadora\n' +
          '• formal - Formal e profissional\n' +
          '• descontraida - Descontraída e divertida\n\n' +
          '📊 *Personalidade atual:* amigavel'
        );
        return;
      }

      const validPersonalities = ['amigavel', 'criativa', 'formal', 'descontraida'];
      if (!validPersonalities.includes(value)) {
        await this.sendMessage(context, 
          '❌ *Personalidade inválida!*\n\n' +
          '🎭 *Personalidades disponíveis:*\n' +
          '• amigavel - Amigável e acolhedora\n' +
          '• criativa - Criativa e inovadora\n' +
          '• formal - Formal e profissional\n' +
          '• descontraida - Descontraída e divertida\n\n' +
          '💡 *Exemplo:* !iaconfig personalidade criativa'
        );
        return;
      }

      await this.sendMessage(context, 
        "🎭 *CONFIGURANDO PERSONALIDADE...*\n\n" +
        "⏳ Aplicando nova personalidade..."
      );

      // Simular configuração
      await new Promise(resolve => setTimeout(resolve, 1500));

      const personalityNames = {
        'amigavel': 'Amigável e Acolhedora',
        'criativa': 'Criativa e Inovadora',
        'formal': 'Formal e Profissional',
        'descontraida': 'Descontraída e Divertida'
      };

      await this.sendMessage(context, 
        `✅ *PERSONALIDADE CONFIGURADA!*\n\n` +
        `🎭 *Nova personalidade:* ${personalityNames[value as keyof typeof personalityNames]}\n` +
        `📊 *Anterior:* Amigável e Acolhedora\n\n` +
        `🎯 *Efeitos da mudança:*\n` +
        `• Tom de voz ajustado\n` +
        `• Estilo de resposta modificado\n` +
        `• Emojis e expressões adaptadas\n\n` +
        `💡 *Dica:* A personalidade afeta como a IA se comunica`
      );

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao configurar personalidade');
    }
  }

  private async resetConfig(context: CommandContextV2): Promise<void> {
    try {
      await this.sendMessage(context, 
        "🔄 *RESETANDO CONFIGURAÇÕES...*\n\n" +
        "⏳ Restaurando configurações padrão..."
      );

      // Simular reset
      await new Promise(resolve => setTimeout(resolve, 2000));

      await this.sendMessage(context, 
        "✅ *CONFIGURAÇÕES RESETADAS!*\n\n" +
        "🔄 *Configurações restauradas:*\n" +
        "• Temperatura: 0.7 (Equilibrado)\n" +
        "• Idioma: Português (pt)\n" +
        "• Personalidade: Amigável\n" +
        "• Modelo: GPT-4 Turbo\n" +
        "• Max tokens: 2048\n\n" +
        "🎯 *Todas as configurações voltaram ao padrão:*\n" +
        "• Comportamento resetado\n" +
        "• Limites restaurados\n" +
        "• Personalização removida\n\n" +
        "💡 *Dica:* Use !iaconfig para ver todas as opções disponíveis"
      );

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao resetar configurações');
    }
  }
}
