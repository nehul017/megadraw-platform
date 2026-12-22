import { cache } from "react";
import { getCurrentUser } from "./auth";

/** The signed-in user for this server render. The layout and the page share one lookup. */
export const currentUser = cache(getCurrentUser);
