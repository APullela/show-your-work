const NBSP = "\u00a0";

/** Keeps short math like “2 × 2” and “(3x² + 1)” on one line. Longer math can still wrap at + and =. */
export const mathText = (text: string) =>
  text
    .replace(/(\d) ([×÷]) (?=[\d(−-])/g, `$1${NBSP}$2${NBSP}`)
    .replace(/((?:^|\s)(?=\S*[²³⁴ˣ])[\dA-Za-z²³⁴ˣ]{1,4}) ([+−-]) (?=\d)/g, `$1${NBSP}$2${NBSP}`)
    .replace(/\([^()\s]{1,6}(?: [+−×÷·-] [^()\s]{1,6}){1,2}\)/g, (group) => group.replaceAll(" ", NBSP));
