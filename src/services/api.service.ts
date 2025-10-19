import axios from 'axios';
import FormData from 'form-data';

export class APIService {
    private static readonly REMOVE_BG_API = 'https://api.remove.bg/v1.0/removebg';
    private static readonly EMOJI_MIX_API = 'https://emojimix-api.com/api/v1';

    static async removeBackground(imageBuffer: Buffer, apiKey: string): Promise<Buffer> {
        try {
            console.log('[APIService] 🎭 Removendo fundo da imagem...');

            const formData = new FormData();
            
            // Converter Buffer para Blob corretamente
            const blob = new Blob([new Uint8Array(imageBuffer)], { type: 'image/png' });
            formData.append('image_file', blob, 'image.png');
            formData.append('size', 'auto');

            const response = await axios.post(this.REMOVE_BG_API, formData, {
                headers: {
                    'X-Api-Key': apiKey,
                    ...formData.getHeaders()
                },
                responseType: 'arraybuffer'
            });

            console.log('[APIService] ✅ Fundo removido com sucesso');
            return Buffer.from(response.data);

        } catch (error) {
            console.error('[APIService] ❌ Erro ao remover fundo:', error);
            throw new Error('Erro ao remover fundo da imagem');
        }
    }

    static async mixEmojis(emoji1: string, emoji2: string): Promise<Buffer> {
        try {
            console.log(`[APIService] 🎪 Misturando emojis: ${emoji1} + ${emoji2}`);

            const response = await axios.get(`${this.EMOJI_MIX_API}/mix`, {
                params: { emoji1, emoji2 },
                responseType: 'arraybuffer'
            });

            console.log('[APIService] ✅ Emojis misturados com sucesso');
            return Buffer.from(response.data);

        } catch (error) {
            console.error('[APIService] ❌ Erro ao misturar emojis:', error);
            throw new Error('Erro ao misturar emojis');
        }
    }
}
