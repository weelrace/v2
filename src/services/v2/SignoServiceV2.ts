import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { UserServiceV2 } from './UserServiceV2';
import { GroupServiceV2 } from './GroupServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
import { ErrorLogger } from '@/utils/error-logger.util';

/**
 * ♈ SIGNO SERVICE V2 - MONGODB ATLAS
 * 
 * Sistema completo de gerenciamento de signos que:
 * - Calcula signo baseado na data de nascimento
 * - Lista pessoas por signo
 * - Integra com sistema de aniversários
 * - Fornece informações sobre signos
 */
@injectable()
export class SignoServiceV2 {
  constructor(
    @inject(TYPES.UserServiceV2) private userService: UserServiceV2,
    @inject(TYPES.GroupServiceV2) private groupService: GroupServiceV2,
    @inject(TYPES.PerformanceMonitor) private performanceMonitor: PerformanceMonitor
  ) {}

  /**
   * ♈ Calcular signo baseado na data de nascimento
   */
  public calcularSigno(birthDate: Date): string {
    const month = birthDate.getMonth() + 1; // getMonth() retorna 0-11
    const day = birthDate.getDate();

    // Definir períodos dos signos
    if ((month === 3 && day >= 21) || (month === 4 && day <= 19)) {
      return 'aries';
    } else if ((month === 4 && day >= 20) || (month === 5 && day <= 20)) {
      return 'touro';
    } else if ((month === 5 && day >= 21) || (month === 6 && day <= 20)) {
      return 'gemeos';
    } else if ((month === 6 && day >= 21) || (month === 7 && day <= 22)) {
      return 'cancer';
    } else if ((month === 7 && day >= 23) || (month === 8 && day <= 22)) {
      return 'leao';
    } else if ((month === 8 && day >= 23) || (month === 9 && day <= 22)) {
      return 'virgem';
    } else if ((month === 9 && day >= 23) || (month === 10 && day <= 22)) {
      return 'libra';
    } else if ((month === 10 && day >= 23) || (month === 11 && day <= 21)) {
      return 'escorpiao';
    } else if ((month === 11 && day >= 22) || (month === 12 && day <= 21)) {
      return 'sagitario';
    } else if ((month === 12 && day >= 22) || (month === 1 && day <= 19)) {
      return 'capricornio';
    } else if ((month === 1 && day >= 20) || (month === 2 && day <= 18)) {
      return 'aquario';
    } else {
      return 'peixes';
    }
  }

  /**
   * 📅 Calcular signo a partir de string DD/MM
   */
  public calcularSignoPorData(dateString: string): string | null {
    try {
      const [day, month] = dateString.split('/').map(num => parseInt(num));
      const currentYear = new Date().getFullYear();
      
      // Criar data para o ano atual
      const birthDate = new Date(currentYear, month - 1, day);
      
      // Verificar se a data é válida
      if (birthDate.getDate() !== day || birthDate.getMonth() !== month - 1) {
        return null;
      }
      
      return this.calcularSigno(birthDate);
    } catch (error) {
      return null;
    }
  }

  /**
   * 📋 Listar pessoas por signo no grupo
   */
  public async getPessoasPorSigno(groupId: string): Promise<{
    success: boolean;
    message: string;
    signos: Array<{
      signo: string;
      nome: string;
      emoji: string;
      pessoas: Array<{
        userJid: string;
        name: string;
        birthDate: string;
        age: number;
      }>;
    }>;
  }> {
    const startTime = process.hrtime.bigint();
    
    try {
      console.log(`[SignoServiceV2] 📋 Listando pessoas por signo no grupo ${groupId}`);
      
      // Obter membros do grupo
      const group = await this.groupService.getGroup(groupId);
      if (!group) {
        return {
          success: false,
          message: '❌ *Grupo não encontrado!*',
          signos: []
        };
      }

      // Buscar usuários reais com aniversários configurados
      const pessoasComSigno: Array<{
        userJid: string;
        name: string;
        birthDate: string;
        age: number;
        signo: string;
      }> = [];

      // Obter todos os membros do grupo
      const members = group.members || [];
      
      for (const memberJid of members) {
        try {
          const user = await this.userService.getOrCreateUser(memberJid);
          
          // Verificar se o usuário tem aniversário e signo configurados
          if (user.profile.birthDate && user.profile.sign) {
            const birthDateStr = user.profile.birthDate.toLocaleDateString('pt-BR', {
              day: '2-digit',
              month: '2-digit'
            });
            
            pessoasComSigno.push({
              userJid: memberJid,
              name: user.pushName || user.displayName || 'Usuário',
              birthDate: birthDateStr,
              age: user.profile.age || 0,
              signo: user.profile.sign
            });
          }
        } catch (error) {
          console.warn(`[SignoServiceV2] ⚠️ Erro ao processar usuário ${memberJid}:`, error);
          continue;
        }
      }

      // Agrupar pessoas por signo
      const signosMap = new Map<string, Array<{
        userJid: string;
        name: string;
        birthDate: string;
        age: number;
      }>>();

      pessoasComSigno.forEach(pessoa => {
        if (!signosMap.has(pessoa.signo)) {
          signosMap.set(pessoa.signo, []);
        }
        signosMap.get(pessoa.signo)!.push({
          userJid: pessoa.userJid,
          name: pessoa.name,
          birthDate: pessoa.birthDate,
          age: pessoa.age
        });
      });

      // Converter para array e ordenar
      const signos = Array.from(signosMap.entries()).map(([signo, pessoas]) => ({
        signo,
        nome: this.getNomeSigno(signo),
        emoji: this.getEmojiSigno(signo),
        pessoas
      })).sort((a, b) => a.nome.localeCompare(b.nome));

      if (signos.length === 0) {
        return {
          success: true,
          message: '♈ *Nenhum signo configurado no grupo!*\n\n' +
                  '💡 *Configure seu aniversário com:*\n' +
                  '• !niver DD/MM\n' +
                  '• !aniversario DD/MM\n' +
                  '• !birthday DD/MM\n\n' +
                  '🎂 *O signo será calculado automaticamente!*',
          signos: []
        };
      }

      // Construir mensagem
      let message = '♈ *SIGNOS DO GRUPO* ♈\n\n';
      
      signos.forEach(signo => {
        message += `${signo.emoji} *${signo.nome.toUpperCase()}* ${signo.emoji}\n`;
        
        signo.pessoas.forEach(pessoa => {
          message += `👤 *${pessoa.name}*\n`;
          message += `📅 ${pessoa.birthDate} (${pessoa.age} anos)\n`;
        });
        
        message += '\n';
      });

      message += '💡 *Configure seu aniversário:*\n';
      message += '• !niver DD/MM\n';
      message += '• !aniversario DD/MM\n';
      message += '• !birthday DD/MM\n\n';
      message += '🎂 *O signo será calculado automaticamente!*';

      console.log(`[SignoServiceV2] ✅ Listados ${signos.length} signos com ${pessoasComSigno.length} pessoas`);
      
      return {
        success: true,
        message,
        signos
      };

    } catch (error) {
      console.error(`[SignoServiceV2] ❌ Erro ao listar pessoas por signo:`, error);
      ErrorLogger.error('Erro ao listar pessoas por signo:', error);
      return {
        success: false,
        message: '❌ *Erro interno!* Tente novamente mais tarde.',
        signos: []
      };
    } finally {
      const endTime = process.hrtime.bigint();
      this.performanceMonitor.logPerformance(
        'SignoServiceV2.getPessoasPorSigno',
        Number(endTime - startTime) / 1_000_000,
        groupId
      );
    }
  }

  /**
   * 📊 Obter estatísticas de signos
   */
  public async getEstatisticasSignos(groupId: string): Promise<{
    totalPessoas: number;
    signosComPessoas: number;
    signoMaisComum: string;
    distribuicao: Array<{
      signo: string;
      nome: string;
      emoji: string;
      quantidade: number;
      percentual: number;
    }>;
  }> {
    try {
      const result = await this.getPessoasPorSigno(groupId);
      
      const totalPessoas = result.signos.reduce((total, signo) => total + signo.pessoas.length, 0);
      const signosComPessoas = result.signos.length;
      
      // Encontrar signo mais comum
      let signoMaisComum = '';
      let maxPessoas = 0;
      
      result.signos.forEach(signo => {
        if (signo.pessoas.length > maxPessoas) {
          maxPessoas = signo.pessoas.length;
          signoMaisComum = signo.nome;
        }
      });

      // Calcular distribuição
      const distribuicao = result.signos.map(signo => ({
        signo: signo.signo,
        nome: signo.nome,
        emoji: signo.emoji,
        quantidade: signo.pessoas.length,
        percentual: totalPessoas > 0 ? Math.round((signo.pessoas.length / totalPessoas) * 100) : 0
      }));

      return {
        totalPessoas,
        signosComPessoas,
        signoMaisComum,
        distribuicao
      };
    } catch (error) {
      console.error(`[SignoServiceV2] ❌ Erro ao obter estatísticas:`, error);
      return {
        totalPessoas: 0,
        signosComPessoas: 0,
        signoMaisComum: '',
        distribuicao: []
      };
    }
  }

  /**
   * ♈ Obter nome do signo
   */
  private getNomeSigno(signo: string): string {
    const nomes: { [key: string]: string } = {
      'aries': 'Áries',
      'touro': 'Touro',
      'gemeos': 'Gêmeos',
      'cancer': 'Câncer',
      'leao': 'Leão',
      'virgem': 'Virgem',
      'libra': 'Libra',
      'escorpiao': 'Escorpião',
      'sagitario': 'Sagitário',
      'capricornio': 'Capricórnio',
      'aquario': 'Aquário',
      'peixes': 'Peixes'
    };
    
    return nomes[signo] || signo;
  }

  /**
   * ♈ Obter emoji do signo
   */
  private getEmojiSigno(signo: string): string {
    const emojis: { [key: string]: string } = {
      'aries': '♈',
      'touro': '♉',
      'gemeos': '♊',
      'cancer': '♋',
      'leao': '♌',
      'virgem': '♍',
      'libra': '♎',
      'escorpiao': '♏',
      'sagitario': '♐',
      'capricornio': '♑',
      'aquario': '♒',
      'peixes': '♓'
    };
    
    return emojis[signo] || '♈';
  }

  /**
   * 📅 Obter informações do signo
   */
  public getInfoSigno(signo: string): {
    nome: string;
    emoji: string;
    elemento: string;
    qualidade: string;
    planeta: string;
    periodo: string;
    caracteristicas: string[];
  } {
    const infoSignos: { [key: string]: any } = {
      'aries': {
        nome: 'Áries',
        emoji: '♈',
        elemento: 'Fogo',
        qualidade: 'Cardinal',
        planeta: 'Marte',
        periodo: '21 de março a 19 de abril',
        caracteristicas: ['Corajoso', 'Impulsivo', 'Líder', 'Energético', 'Competitivo']
      },
      'touro': {
        nome: 'Touro',
        emoji: '♉',
        elemento: 'Terra',
        qualidade: 'Fixo',
        planeta: 'Vênus',
        periodo: '20 de abril a 20 de maio',
        caracteristicas: ['Determinado', 'Paciente', 'Prático', 'Sensual', 'Persistente']
      },
      'gemeos': {
        nome: 'Gêmeos',
        emoji: '♊',
        elemento: 'Ar',
        qualidade: 'Mutável',
        planeta: 'Mercúrio',
        periodo: '21 de maio a 20 de junho',
        caracteristicas: ['Comunicativo', 'Curioso', 'Versátil', 'Inteligente', 'Adaptável']
      },
      'cancer': {
        nome: 'Câncer',
        emoji: '♋',
        elemento: 'Água',
        qualidade: 'Cardinal',
        planeta: 'Lua',
        periodo: '21 de junho a 22 de julho',
        caracteristicas: ['Emocional', 'Protetor', 'Intuitivo', 'Carinhoso', 'Sensível']
      },
      'leao': {
        nome: 'Leão',
        emoji: '♌',
        elemento: 'Fogo',
        qualidade: 'Fixo',
        planeta: 'Sol',
        periodo: '23 de julho a 22 de agosto',
        caracteristicas: ['Generoso', 'Criativo', 'Orgulhoso', 'Leal', 'Dramático']
      },
      'virgem': {
        nome: 'Virgem',
        emoji: '♍',
        elemento: 'Terra',
        qualidade: 'Mutável',
        planeta: 'Mercúrio',
        periodo: '23 de agosto a 22 de setembro',
        caracteristicas: ['Analítico', 'Perfeccionista', 'Prático', 'Modesto', 'Organizado']
      },
      'libra': {
        nome: 'Libra',
        emoji: '♎',
        elemento: 'Ar',
        qualidade: 'Cardinal',
        planeta: 'Vênus',
        periodo: '23 de setembro a 22 de outubro',
        caracteristicas: ['Diplomático', 'Justo', 'Harmonioso', 'Romântico', 'Sociável']
      },
      'escorpiao': {
        nome: 'Escorpião',
        emoji: '♏',
        elemento: 'Água',
        qualidade: 'Fixo',
        planeta: 'Plutão',
        periodo: '23 de outubro a 21 de novembro',
        caracteristicas: ['Intenso', 'Misterioso', 'Passional', 'Determinado', 'Transformador']
      },
      'sagitario': {
        nome: 'Sagitário',
        emoji: '♐',
        elemento: 'Fogo',
        qualidade: 'Mutável',
        planeta: 'Júpiter',
        periodo: '22 de novembro a 21 de dezembro',
        caracteristicas: ['Aventureiro', 'Otimista', 'Filosófico', 'Independente', 'Honesto']
      },
      'capricornio': {
        nome: 'Capricórnio',
        emoji: '♑',
        elemento: 'Terra',
        qualidade: 'Cardinal',
        planeta: 'Saturno',
        periodo: '22 de dezembro a 19 de janeiro',
        caracteristicas: ['Ambicioso', 'Responsável', 'Disciplinado', 'Prático', 'Persistente']
      },
      'aquario': {
        nome: 'Aquário',
        emoji: '♒',
        elemento: 'Ar',
        qualidade: 'Fixo',
        planeta: 'Urano',
        periodo: '20 de janeiro a 18 de fevereiro',
        caracteristicas: ['Inovador', 'Humanitário', 'Independente', 'Original', 'Progressista']
      },
      'peixes': {
        nome: 'Peixes',
        emoji: '♓',
        elemento: 'Água',
        qualidade: 'Mutável',
        planeta: 'Netuno',
        periodo: '19 de fevereiro a 20 de março',
        caracteristicas: ['Intuitivo', 'Compassivo', 'Artístico', 'Sensível', 'Espiritual']
      }
    };
    
    return infoSignos[signo] || {
      nome: 'Desconhecido',
      emoji: '♈',
      elemento: 'N/A',
      qualidade: 'N/A',
      planeta: 'N/A',
      periodo: 'N/A',
      caracteristicas: []
    };
  }
}
