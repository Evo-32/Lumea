export function formatRWF(amount: number, numberLocale = 'en-US') {
  return `${Math.round(amount).toLocaleString(numberLocale)} RWF`;
}

export function deliveryFor(subtotal: number, threshold: number, fee: number) {
  return subtotal === 0 || subtotal >= threshold ? 0 : fee;
}
