import { createContext, useContext } from "react";

/** The site's color scheme, so every demo table can follow the dark-mode toggle. */
export const SiteThemeContext = createContext<{ isDark: boolean }>({ isDark: false });

/** Value for BoltTable's `theme` prop that matches the site toggle. */
export function useTableTheme(): "dark" | "light" {
  return useContext(SiteThemeContext).isDark ? "dark" : "light";
}
