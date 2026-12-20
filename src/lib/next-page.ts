/** The page to open after signing in. Only our own pages: an address from anywhere else is ignored. */
export const safeNext = (page: string | undefined) => (page && page.length < 100 && /^(\/[A-Za-z0-9-]+)+$/.test(page) && !/^\/(login|api)(\/|$)/.test(page) ? page : null);
