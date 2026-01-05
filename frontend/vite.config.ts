import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vite.dev/config/
export default defineConfig({
	plugins: [
		react({
			babel: {
				plugins: [["babel-plugin-react-compiler"]],
			},
		}),
	],

	server: {
		proxy: {
			"^/datasets": {
				target: "http://localhost:1414",
				changeOrigin: true,
			},
			"^/dataset": {
				target: "http://localhost:1414",
				changeOrigin: true,
			},
		},
	},
});
