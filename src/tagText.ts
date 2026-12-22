// Presentation only. Keep the raw binding (N), price, replay labels and
// unbound Tag Library text intact, including inside Activation and Summon.
export function tagText(text: string) {
  return text.replace(/\((\d+)×10\)%/g, (_, n: string) => Number(n) * 10 + '%')
}
export function thresholdText(text: string, n?: number) {
  // Incompatibility lists refer to every threshold. They have no bound N.
  return text.replaceAll('(N×10)%', n === undefined ? '…%' : n * 10 + '%')
}
