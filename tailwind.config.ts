import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Paleta de la vista de emergencia: alto contraste (rojo / blanco / negro)
        brand: { DEFAULT: "#dc2626", dark: "#b91c1c" },
      },
    },
  },
  plugins: [],
};
export default config;
