import { MongoClient } from 'mongodb';
import { GroupV2 } from '@/database/models/v2/GroupV2Schema';
import * as dotenv from 'dotenv';

// Carregar variáveis de ambiente
dotenv.config();

/**
 * 🔧 SCRIPT PARA CORRIGIR SISTEMA DE BOAS-VINDAS
 * 
 * Este script:
 * 1. Ativa o bem-vindo em todos os grupos
 * 2. Preserva mensagens já configuradas
 * 3. Corrige configurações inconsistentes
 * 4. Garante que cada grupo tenha suas próprias configurações
 */

async function fixWelcomeSystem() {
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    console.error('❌ MONGODB_URI não configurado');
    return;
  }

  const client = new MongoClient(mongoUri);
  
  try {
    console.log('🔌 Conectando ao MongoDB...');
    await client.connect();
    
    const db = client.db(process.env.MONGODB_DB_NAME || 'amandav2');
    const groupsCollection = db.collection('groups');
    
    console.log('📊 Buscando todos os grupos...');
    const groups = await groupsCollection.find({}).toArray();
    
    console.log(`📋 Encontrados ${groups.length} grupos`);
    
    let updatedCount = 0;
    let preservedMessages = 0;
    
    for (const group of groups) {
      try {
        console.log(`\n🔧 Processando grupo: ${group.groupId}`);
        console.log(`📝 Nome: ${group.name || 'Sem nome'}`);
        
        // Verificar configurações atuais
        const currentWelcomeEnabled = group.settings?.welcomeEnabled;
        const currentWelcomeMessage = group.messages?.welcome?.message;
        const currentGoodbyeEnabled = group.settings?.goodbyeEnabled;
        const currentGoodbyeMessage = group.messages?.goodbye?.message;
        
        console.log(`📊 Configurações atuais:`, {
          welcomeEnabled: currentWelcomeEnabled,
          goodbyeEnabled: currentGoodbyeEnabled,
          hasWelcomeMessage: !!currentWelcomeMessage,
          hasGoodbyeMessage: !!currentGoodbyeMessage
        });
        
        // Preparar atualizações
        const updates: any = {};
        
        // 1. Garantir que settings existe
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
        
        // 2. Garantir que messages existe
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
          console.log(`✅ Grupo ${group.groupId} atualizado com sucesso`);
        } else {
          console.log(`ℹ️ Grupo ${group.groupId} já estava correto`);
        }
        
      } catch (error) {
        console.error(`❌ Erro ao processar grupo ${group.groupId}:`, error);
      }
    }
    
    console.log(`\n🎉 CORREÇÃO CONCLUÍDA!`);
    console.log(`📊 Estatísticas:`);
    console.log(`   • Grupos processados: ${groups.length}`);
    console.log(`   • Grupos atualizados: ${updatedCount}`);
    console.log(`   • Mensagens preservadas: ${preservedMessages}`);
    console.log(`\n✅ Sistema de boas-vindas ativado em todos os grupos!`);
    console.log(`✅ Mensagens personalizadas foram preservadas!`);
    console.log(`✅ Cada grupo agora tem suas próprias configurações!`);
    
  } catch (error) {
    console.error('❌ Erro durante a correção:', error);
  } finally {
    await client.close();
    console.log('🔌 Conexão com MongoDB fechada');
  }
}

// Executar o script
if (require.main === module) {
  fixWelcomeSystem()
    .then(() => {
      console.log('🏁 Script finalizado');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Erro fatal:', error);
      process.exit(1);
    });
}

export { fixWelcomeSystem };
