import type { ReactNode } from 'react';
import { Box } from '@mui/material';

/**
 * Limita a largura de telas de formulario/detalhe. Sem isso, num monitor
 * comum os campos esticavam por toda a area de conteudo (mais de 1000px) -
 * linhas longas demais pra ler e formularios "vazios" e espalhados. Listas e
 * painel continuam usando a largura toda (ver AppLayout).
 */
export default function PageWidth({ size, children }: { size: 'form' | 'detail'; children: ReactNode }) {
  return <Box sx={{ width: '100%', maxWidth: size === 'form' ? 880 : 1040, mx: 'auto' }}>{children}</Box>;
}
