/** "Bom dia" / "Boa tarde" / "Boa noite" conforme a hora local. */
export function greeting(date: Date = new Date()): string {
  const hour = date.getHours();
  if (hour < 12) return "Bom dia";
  if (hour < 18) return "Boa tarde";
  return "Boa noite";
}

/** Ex: "Terça-feira, 1 de dezembro". */
export function longDate(date: Date = new Date()): string {
  const text = date.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
  return text.charAt(0).toUpperCase() + text.slice(1);
}
