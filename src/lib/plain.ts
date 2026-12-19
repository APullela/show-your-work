/**
 * Cleans up AI text: no em dashes, no Markdown, no odd hyphens.
 * Dashes used as minus signs in math are kept as real minus signs.
 */
export function plain(text: string) {
  return text
    .replace(/\*\*|__|`/g, "")
    .replace(/\u2011/g, "-")
    .replace(/[\u00a0\u2009\u202f]/g, " ")
    .replace(/\s*[\u2014\u2015]\s*/g, ", ")
    .replace(/(\S)\s+\u2013\s+(\S)/g, (_, before: string, after: string) =>
      /[\d)²³⁴πθ=]/.test(before) || /[\d(√π=]/.test(after) ? `${before} − ${after}` : `${before}, ${after}`,
    )
    .replace(/\u2013/g, "-")
    .replace(/,\s*([,.;!?])/g, "$1")
    .replace(/^,\s*|,\s*$/g, "")
    .replace(/[ \t]*\n+[ \t]*/g, " ")
    .trimEnd();
}
