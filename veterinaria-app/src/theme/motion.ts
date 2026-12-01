/**
 * Tokens de animação do app - curvas e durações canônicas (skill de
 * animação / padrão Emil Kowalski), pra todo mundo usar os mesmos valores
 * em vez de "chutar" um número/curva diferente em cada componente.
 *
 * - EASE_OUT: entrando/aparecendo na tela.
 * - EASE_IN_OUT: se movendo/mudando de estado já visível na tela.
 * - EASE_DRAWER: painéis que deslizam (Drawer, bottom sheet).
 * - EASE_STANDARD: hover simples / mudança de cor (o "ease" padrão do CSS
 *   já serve bem aqui, não precisa de curva customizada).
 */
export const EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)';
export const EASE_IN_OUT = 'cubic-bezier(0.77, 0, 0.175, 1)';
export const EASE_DRAWER = 'cubic-bezier(0.32, 0.72, 0, 1)';
export const EASE_STANDARD = 'ease';

export const DURATION = {
  // Feedback de toque/clique (botão, item de lista) - precisa ser quase
  // imperceptível, é disparado várias vezes por dia.
  press: 130,
  // Hover / troca de cor simples.
  hoverColor: 180,
  // Indicador de seleção (pílula do item de navegação ativo).
  navSelect: 200,
  // Abrir/fechar um drawer ou painel deslizante.
  drawerEnter: 300,
  drawerExit: 250,
} as const;
