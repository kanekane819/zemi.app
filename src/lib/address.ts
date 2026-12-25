export function normalizeAddressForComparison(address: string): string {
  return address
    .normalize('NFKC')
    .replace(/[‐‑‒–—―−﹣－]/g, '-')
    .replace(/\s+/g, '')
}

export function addressesMatch(first: string, second: string): boolean {
  return normalizeAddressForComparison(first) === normalizeAddressForComparison(second)
}
