import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // FreshCart design tokens
        cream: "#F3EFE7",       // app background
        ink: "#1E2A22",         // primary dark text
        primary: {
          DEFAULT: "#2F9E5B",   // brand green
          dark: "#268049",
          light: "#E3F3EA",
        },
        accent: "#FF7A45",      // discount / offer orange
        muted: "#8A9188",       // secondary text
        faint: "#9BA69E",
        // pastel category tiles
        tile: {
          green: "#E9F0E1",
          yellow: "#FCF3D9",
          peach: "#FDEEDC",
          blue: "#E3F1FB",
          sand: "#F3E9D2",
          rose: "#FBE7E7",
          mint: "#E3F3EA",
          pink: "#FBE9EE",
          lilac: "#EDE7FB",
        },
      },
      fontFamily: {
        sans: ["var(--font-dm-sans)", "DM Sans", "system-ui", "sans-serif"],
      },
      borderRadius: {
        xl: "1rem",
        "2xl": "1.25rem",
        "3xl": "1.75rem",
      },
      boxShadow: {
        card: "0 4px 20px rgba(30, 42, 34, 0.06)",
        nav: "0 -2px 20px rgba(30, 42, 34, 0.08)",
        float: "0 8px 30px rgba(30, 42, 34, 0.12)",
      },
      maxWidth: {
        app: "480px", // mobile canvas width
      },
    },
  },
  plugins: [],
};

export default config;
