// Only system-generated location labels; never names, titles or issued content.
export function placeLabel(value: string) {
  return value.replace(
    /Retiro en el dep[oó]sito del operador(?= en Argentina(?:$| ·)| ·|$)/gi,
    "Retiro en el punto del agente de carga",
  );
}
