const list = new Intl.ListFormat("en", { type: "conjunction" });

/** "Maya, Leo and Zoe" */
export const listNames = (names: string[]) => list.format(names);
