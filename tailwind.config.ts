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
        st: {
          bg: "#0E0B1A",
          surface: "#151126",
          elevated: "#1F1936",
          accent: "#FF4D6D",
          violet: "#7C5CFF",
          text: "#F5F3FF",
          muted: "#9B95B8",
          border: "#2B2446",
        },
      },
    },
  },
  plugins: [],
};

export default config;
