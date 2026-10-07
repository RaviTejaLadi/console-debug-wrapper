import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import tailwindcss from "@tailwindcss/vite";
import dts from "vite-plugin-dts";
import path from "path";

const external = (id: string) =>
  id === "react" ||
  id === "react-dom" ||
  id.startsWith("react/") ||
  id.startsWith("react-dom/");

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    dts({
      tsconfigPath: "./tsconfig.lib.json",
      rollupTypes: true,
      insertTypesEntry: true,
      include: [
        "src/components/ConsoleDebugWrapper",
        "src/components/ui",
        "src/lib/utils.ts",
      ],
    }),
    {
      name: "emit-css-import",
      generateBundle(_options, bundle) {
        for (const file of Object.values(bundle)) {
          if (file.type === "chunk" && file.fileName === "index.js") {
            file.code = file.code.replace(
              '"use client";',
              '"use client";\nimport "./style.css";'
            );
          }
        }
      },
    },
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    emptyOutDir: true,
    copyPublicDir: false,
    cssCodeSplit: false,
    sourcemap: false,
    lib: {
      entry: path.resolve(__dirname, "src/components/ConsoleDebugWrapper/index.ts"),
      name: "ConsoleDebugWrapper",
      fileName: (format) => (format === "es" ? "index.js" : "index.umd.js"),
      formats: ["es", "umd"],
      cssFileName: "style",
    },
    rollupOptions: {
      external,
      output: {
        banner: '"use client";',
        globals: {
          react: "React",
          "react-dom": "ReactDOM",
          "react/jsx-runtime": "jsxRuntime",
        },
      },
    },
  },
});
