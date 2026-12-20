/** Keeps short math like “2 × 2” on one line. Longer math can still wrap at + and =. */
export const mathText = (text: string) => text.replace(/(\d) ([×÷]) (?=[\d(−-])/g, "$1\u00a0$2\u00a0");
