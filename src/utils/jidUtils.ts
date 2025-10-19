/**
 * Utilitários para trabalhar com JIDs da Baileys
 * Suporta formatos JID e LID da Baileys
 * Corrige problemas de compatibilidade com formatos antigos (@c.us)
 */

/**
 * Verifica se um JID/LID é de um usuário comum
 * @param jid - JID/LID para verificar
 * @returns true se for um usuário comum
 */
export function isUser(jid: string): boolean {
    if (!jid) return false;
    
    // Suporta formatos JID e LID da Baileys
    return jid.endsWith("@s.whatsapp.net") || jid.endsWith("@lid.whatsapp.net") || jid.endsWith("@lid");
}

/**
 * Verifica se um JID é de um grupo
 * @param jid - JID para verificar
 * @returns true se for um grupo
 */
export function isGroup(jid: string): boolean {
    if (!jid) return false;
    return jid.endsWith("@g.us");
}

/**
 * Verifica se um JID é de uma lista de transmissão
 * @param jid - JID para verificar
 * @returns true se for uma lista de transmissão
 */
export function isBroadcast(jid: string): boolean {
    if (!jid) return false;
    return jid.endsWith("@broadcast");
}

/**
 * Normaliza um JID/LID, convertendo formatos antigos para os atuais da Baileys
 * @param jid - JID/LID para normalizar
 * @returns JID/LID normalizado
 */
export function normalizeJid(jid: string): string {
    if (!jid) return jid;
    
    // Converte @c.us para @s.whatsapp.net (formato atual da Baileys)
    // Mantém @lid como está (já é formato válido da Baileys)
    return jid.replace("@c.us", "@s.whatsapp.net");
}

/**
 * Extrai o número do telefone de um JID/LID de usuário
 * @param jid - JID/LID do usuário
 * @returns número do telefone ou null se não for um JID/LID de usuário
 */
export function extractPhoneNumber(jid: string): string | null {
    if (!isUser(jid)) return null;
    return jid.split("@")[0];
}

/**
 * Verifica se dois JIDs/LIDs são do mesmo usuário
 * @param jid1 - Primeiro JID/LID
 * @param jid2 - Segundo JID/LID
 * @returns true se forem do mesmo usuário
 */
export function isSameUser(jid1: string, jid2: string): boolean {
    if (!jid1 || !jid2) return false;
    
    const normalized1 = normalizeJid(jid1);
    const normalized2 = normalizeJid(jid2);
    
    return normalized1 === normalized2;
}

/**
 * Verifica se um JID/LID está em uma lista de JIDs/LIDs
 * @param targetJid - JID/LID para buscar
 * @param jidList - Lista de JIDs/LIDs
 * @returns true se o JID/LID estiver na lista
 */
export function isJidInList(targetJid: string, jidList: string[]): boolean {
    if (!targetJid || !jidList) return false;
    
    const normalizedTarget = normalizeJid(targetJid);
    
    return jidList.some(jid => isSameUser(normalizedTarget, jid));
}

/**
 * Remove JID/LID duplicados de uma lista, normalizando-os primeiro
 * @param jidList - Lista de JIDs/LIDs
 * @returns Lista sem duplicatas
 */
export function removeDuplicateJids(jidList: string[]): string[] {
    if (!jidList) return [];
    
    const normalized = jidList.map(normalizeJid);
    return [...new Set(normalized)];
}

/**
 * Valida se um JID/LID tem formato válido
 * @param jid - JID/LID para validar
 * @returns true se o JID/LID for válido
 */
export function isValidJid(jid: string): boolean {
    if (!jid) return false;
    
    const normalized = normalizeJid(jid);
    return isUser(normalized) || isGroup(normalized) || isBroadcast(normalized);
}

/**
 * Converte JID/LID para formato legível
 * @param jid - JID/LID para converter
 * @returns String legível do JID/LID
 */
export function jidToReadable(jid: string): string {
    if (!jid) return "JID/LID inválido";
    
    const normalized = normalizeJid(jid);
    
    if (isUser(normalized)) {
        const phoneNumber = extractPhoneNumber(normalized);
        const type = normalized.endsWith("@lid") ? "LID" : "JID";
        return `${type}: ${phoneNumber}`;
    } else if (isGroup(normalized)) {
        return `Grupo: ${normalized}`;
    } else if (isBroadcast(normalized)) {
        return `Broadcast: ${normalized}`;
    }
    
    return normalized;
}
