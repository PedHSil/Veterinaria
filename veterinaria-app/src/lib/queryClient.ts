import { QueryClient } from '@tanstack/react-query';

/**
 * Cada requisição aqui é uma invocação de Netlify Function — com chance de
 * cold start e uma ida ao banco do outro lado. Então "não refazer a busca"
 * vale muito mais neste app do que num back-end sempre ligado.
 *
 * O que mudou e por quê:
 *
 * - `staleTime` de 30s → 5 min. Com 30s, sair de Clientes, abrir uma visita
 *   e voltar já disparava tudo de novo. Cadastro de clientes, animais e
 *   estoque não muda a cada meio minuto; e toda mutação já invalida a chave
 *   correspondente (ver os hooks em src/hooks/api), então uma alteração
 *   feita no próprio app aparece na hora, independentemente desse tempo.
 *
 * - `gcTime` de 24h. Esse é o tempo que o dado fica guardado em memória
 *   DEPOIS de nenhuma tela estar usando. Com o padrão (5 min), voltar para
 *   uma tela aberta há 10 minutos mostrava esqueleto de carregamento; agora
 *   ela abre instantaneamente com o dado antigo e revalida por baixo.
 *
 * - `refetchOnReconnect: false`. A rede do celular no campo oscila o tempo
 *   todo; sem isso, cada reconexão dispara uma rodada de refetch de todas as
 *   telas montadas.
 *
 * - `retry` mantido, mas sem repetir erro 4xx: reenviar uma requisição que
 *   voltou 401/403/404 só dobra o custo e atrasa a mensagem de erro.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      gcTime: 24 * 60 * 60 * 1000,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
      retry: (failureCount, error) => {
        const status = (error as { status?: number })?.status;
        if (typeof status === 'number' && status >= 400 && status < 500) return false;
        return failureCount < 1;
      },
    },
  },
});
