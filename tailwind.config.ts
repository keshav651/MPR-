import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        maroon: {
          50: "#fdf2f4",
          100: "#fbe6ea",
          200: "#f5ccd4",
          300: "#eba4b3",
          400: "#df7088",
          500: "#cc4161",
          600: "#b02648",
          700: "#8c1936",
          800: "#74162e",
          900: "#5f1327",
          950: "#390714",
        },
      },
    },
  },
  plugins: [],
};

export default config;
