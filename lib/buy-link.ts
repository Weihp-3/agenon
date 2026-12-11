export function buyHrefForSession(hasUser: boolean): string {
  return hasUser ? "/pembelian" : "/login?callbackUrl=/pembelian";
}
