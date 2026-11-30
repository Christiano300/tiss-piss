import type { ContentScriptContext } from "wxt/utils/content-script-context";
import SpotilightSearch from "@/components/SpotilightSearch.vue";


const searchItems = ref([] as ReturnType<typeof buildSearchItems>);

export function refreshSearchItems() {
  searchItems.value = buildSearchItems();
}

function buildSearchItems() {
  let favorites = {} as Record<string, { type: string; name: string; url: string }>;
  try {
    favorites = JSON.parse(localStorage.getItem("tiss-piss-favorites") || "{}");
  } catch {}

  if (!favorites || typeof favorites !== "object") {
    favorites = {};
  }

  const translatedPages = window.PISSLocale === "de" ? "Seiten" : "Pages";

  return [
    ...Object.entries(favorites).map(([courseNr, { type, name, url }]) => ({
      id: `course-${courseNr}`,
      name: `${type} ${name} (${courseNr})`,
      description: "Favoriten",
      url,
    })),
    {
      id: "calendar",
      name: window.PISSLocale === "de" ? "Kalender" : "Calendar",
      description: translatedPages,
      url: "/events/personSchedule.xhtml",
    },
    {
      id: "favorites",
      name: window.PISSLocale === "de" ? "Favoriten" : "Favorites",
      description: translatedPages,
      url: "/education/favorites.xhtml",
    },
  ];
}

const Root = defineComponent({
  setup() {
    return () =>
      h(SpotilightSearch, {
        values: searchItems.value,
      });
  },
});

export async function mountSearch(ctx: ContentScriptContext) {
  const ui = await createShadowRootUi(ctx, {
    name: "piss-spotlight-search",
    position: "overlay",
    anchor: "body",

    onMount(container) {
      const app = createApp(Root);
      app.mount(container);
      return app;
    },

    onRemove(app) {
      app?.unmount();
    },
  });

  ui.mount();
}