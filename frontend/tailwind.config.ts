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
        brand: {
          DEFAULT: "#7c3aed", // violet-700
          light: "#8b5cf6",   // violet-500
          muted: "#4c1d95",   // violet-900
        },
      },
    },
  },
  plugins: [],
};

export default config;
