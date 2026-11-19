import { defineConfig } from "wxt";
import tailwindcss from "@tailwindcss/vite";

// See https://wxt.dev/api/config.html
export default defineConfig({
  modules: ["@wxt-dev/module-vue"],
  vite: () => ({
    plugins: [tailwindcss()],
  }),
  webExt: {
    startUrls: ["https://tiss.tuwien.ac.at/"],
    keepProfileChanges: true,
  },
  manifest: ({ browser }) => ({
    permissions: browser === "chrome" ? ["favicon", "storage"] : ["storage"],
    web_accessible_resources: [
      {
        resources: ["icons/*.svg", "TUWEL_Logo.svg", "LectureTube.png"],
        matches: ["*://*.tiss.tuwien.ac.at/*"],
      },
    ],
    browser_specific_settings: {
      gecko: {
        id: "tiss-piss@patzl.dev",
        data_collection_permissions: {
          required: ["none"],
        },
      },
    },
  }),
});
