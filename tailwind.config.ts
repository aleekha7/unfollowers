import type { Config } from "tailwindcss";

const config: Config = {
  // Toggle dark mode with a `dark` class on the <html> element.
  darkMode: "class",
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Instagram pink, reserved for the primary CTA only.
        instagram: "#E1306C",
      },
    },
  },
  plugins: [],
};

export default config;
