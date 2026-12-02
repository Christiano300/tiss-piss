<script lang="ts" setup>
import { computed, onMounted, ref } from 'vue';
import {
  getNavFavorites,
  type NavCategory,
  type NavFavorite,
} from '@/entrypoints/tiss.content/navFavorites';

const favorites = ref<NavFavorite[]>([]);
const loadError = ref(false);

const showPiss = ref(localStorage.getItem('tiss-piss-piss-text') === 'PISS');

function togglePiss() {
  localStorage.setItem('tiss-piss-piss-text', showPiss.value ? 'PISS' : 'PLUS');
  const logoTextElement = document.querySelector('.logo-text:last-child');
  if (logoTextElement) {
    logoTextElement.textContent = showPiss.value ? 'PISS' : 'PLUS';
  }
}

onMounted(async () => {
  try {
    document.title = 'Dashboard | TU Wien';
    favorites.value = await getNavFavorites();
  } catch {
    loadError.value = true;
    favorites.value = [];
  }
});

const GROUP_ORDER: NavCategory[] = ['education', 'organization', 'research', 'general'];

const GROUP_LABELS: Record<NavCategory, string> = {
  education: 'Education',
  organization: 'Organization',
  research: 'Research',
  general: 'General',
};

const groups = computed(() =>
  GROUP_ORDER.map((category) => ({
    category,
    label: GROUP_LABELS[category],
    items: favorites.value.filter((f) => f.category === category),
  })).filter((g) => g.items.length > 0),
);
</script>

<template>
  <div id="piss-dashboard">
    <h1>Dashboard</h1>
    <p v-if="loadError" class="piss-dashboard-hint">
      Could not load your pinned pages. Star pages in the left navigation to pin them here.
    </p>
    <p v-else-if="favorites.length === 0" class="piss-dashboard-hint">
      No pinned pages yet. Star pages in the left navigation to pin them here.
    </p>
    <div>
      <input type="checkbox" name="piss-text" id="check-piss-text" v-model="showPiss" @change="togglePiss" />
      <label for="check-piss-text">Show PISS instead of PLUS in the title bar</label>
    </div>
    <section v-for="group in groups" :key="group.category" class="piss-dashboard-group">
      <h2>{{ group.label }}</h2>
      <div class="grid grid-cols-5 gap-4">
        <a
          v-for="item in group.items"
          :key="item.href"
          :href="item.href"
          class="p-3 rounded-lg border border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
        >
          {{ item.label }}
        </a>
      </div>
    </section>
  </div>
</template>