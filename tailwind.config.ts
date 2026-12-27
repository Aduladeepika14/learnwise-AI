import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: { extend: { colors: { ink: "#172033", brand: "#635bdb", canvas: "#f6f7fb" }, boxShadow: { soft: "0 8px 30px rgba(25,35,70,.06)" } } },
  plugins: []
};
export default config;
