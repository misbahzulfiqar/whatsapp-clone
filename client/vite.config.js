import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    // emoji-picker-react is large; we lazy-load it, but keep warning threshold realistic
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules/emoji-picker-react")) {
            return "emoji-picker";
          }
          if (id.includes("node_modules/lucide-react")) {
            return "lucide-icons";
          }
          if (id.includes("node_modules/socket.io-client")) {
            return "socket-io";
          }
        },
      },
    },
  },
});
