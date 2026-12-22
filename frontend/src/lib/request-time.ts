import { cache } from "react";

/** One "now" for the whole server render, so every section agrees on what is overdue. */
export const requestTime = cache(() => Date.now());
