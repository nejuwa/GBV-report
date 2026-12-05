/// <reference types="vite/client" />

declare module '*.jsx' {
  const component: any;
  export default component;
  export const ThemeProvider: any;
  export const AccessibilityProvider: any;
  export const useAccessibility: any;
  export const VaultProvider: any;
  export const useVault: any;
}

declare module '*.js' {
  const value: any;
  export default value;
  export const api: any;
}
