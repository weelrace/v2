/**
 * Menu completo da Amanda v4.0.0
 * Atualizado com novo formato detalhado
 */

import { getMenuEstiloMilton } from './menu-estilo-milton';

export function getMenuCompleto(isPrivate: boolean = false): string {
    // Usar o novo sistema de menu no estilo Milton
    return getMenuEstiloMilton(isPrivate);
}
