/**
 * Nome de arquivo seguro pro header Content-Disposition. Antes partes do nome
 * (data da visita/exame, `from`/`to` da query string) entravam cruas no
 * header: uma aspa quebrava o parametro `filename`, e um caractere fora do
 * latin1 fazia o Node lancar erro ao gravar o header (500 na geracao do PDF).
 */
export function slugify(value: string): string {
  return (
    value
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
      .slice(0, 80) || "arquivo"
  );
}

export function contentDisposition(filename: string): string {
  const safe = filename.replace(/[^A-Za-z0-9._-]/g, "-");
  return `attachment; filename="${safe}"`;
}
