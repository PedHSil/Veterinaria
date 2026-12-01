import { api } from "../lib/api";

/**
 * Baixa um arquivo da API (PDF/planilha) e entrega ao navegador.
 *
 * Antes cada tela repetia o mesmo trecho e chamava `URL.revokeObjectURL`
 * logo depois do `link.click()`. No Safari (iPhone/iPad/Mac) e em alguns
 * Firefox o download e assincrono: o endereco era revogado antes de o
 * navegador ler o arquivo, e nada era baixado - sem erro nenhum na tela.
 * Agora a revogacao espera alguns segundos, e no iOS (que ignora o
 * atributo `download` em varias versoes) o arquivo abre numa aba nova.
 */
export async function downloadFromApi(path: string, filename: string): Promise<void> {
  const blob = await api.getBlob(path);
  const url = URL.createObjectURL(blob);

  const isIOS =
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

  if (isIOS) {
    // window.open depois de um await pode ser bloqueado como pop-up; nesse
    // caso cai no link normal abaixo.
    const opened = window.open(url, "_blank");
    if (opened) {
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      return;
    }
  }

  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
