/** Words that shouldn't show up on a big screen in front of a class. Whole words only, so "class" and "assess" are fine. */
const RUDE = /\b(f+u+c+k\w*|s+h+i+t+\w*|bullshit|b+i+t+c+h+\w*|ass|asses|asshole\w*|dumbass\w*|bastards?|damn\w*|crap\w*|dicks?|dickhead\w*|cock|cocks|pussy|penis|vagina|boobs?|tits?|cum|porn\w*|sex|sexy|slut\w*|whores?|cunts?|piss\w*|fag\w*|nigg\w*|retard\w*|rape\w*|nazis?|hitler|stfu|wtf|kys|stupid|idiots?|idiotic|dumb|morons?|losers?|ugly|shut up|suck|sucks|kill yourself)\b/i;

/** Undoes the usual tricks, like "sh1t" and "f.u.c.k", before looking. */
export function isPolite(text: string) {
  const plain = text.replace(/[@4]/g, "a").replace(/[1!|]/g, "i").replace(/3/g, "e").replace(/0/g, "o").replace(/[$5]/g, "s");
  const joined = plain.replace(/\b(\w)(?:[\s.*_-]+(?=\w\b))/g, "$1");
  return ![text, plain, joined].some((t) => RUDE.test(t)) && !/https?:|www\./i.test(text);
}
