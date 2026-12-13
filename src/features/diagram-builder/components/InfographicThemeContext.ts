import { createContext, useContext } from 'react';
import { INFOGRAPHIC_THEMES, type InfographicThemeDef } from '../constants/infographic.constants';

/** Theme of the "Infografía" style. In the classic style it stays on the default, which changes no colors. */
export const InfographicThemeContext = createContext<InfographicThemeDef>(INFOGRAPHIC_THEMES.infographic);

export const useInfographicTheme = () => useContext(InfographicThemeContext);
