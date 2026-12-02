export function compactCurrencyParts(value: number): { value: number; suffix: string } {
  const isThousands = Math.abs(value) >= 1000;
  return {
    value: isThousands ? value / 1000 : value,
    suffix: isThousands ? 'K' : '',
  };
}
