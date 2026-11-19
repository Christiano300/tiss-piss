<template>
    <div v-if="visible"
        class="bg-slate-700/40 backdrop-blur-md rounded-xl p-2 fixed left-0 right-0 w-fit mx-auto max-h-3/4 mt-32 z-100 flex flex-col">
        <input type="text" v-model="search" placeholder="Search..." ref="input" @blur="handleSearchBlur"
            @input="selectedIdx = 0"
            class="w-full text-3xl p-5 rounded-lg bg-transparent bg-none border-none outline-none text-white" />
        <div
            class="py-2 px-1 overflow-y-scroll scrollbar-thin scrollbar-gutter-both scrollbar-thumb-slate-300/40 scrollbar-track-transparent">
            <div v-for="value, idx in filteredValues" :key="value.item.id"
                class="rounded-xl my-1 px-3 py-1 hover:bg-slate-400/20 cursor-pointer"
                :class="{ 'bg-slate-400/40!': idx === selectedIdx }" @mousedown.left="selectedIdx = idx; submit();"
                @click="selectedIdx = idx; submit();">
                <p class="text-white text-3xl my-1">{{ value.item.name }}</p>
                <p class="text-gray-300 text-lg my-1">{{ value.item.description }}</p>
            </div>
        </div>
    </div>
    <div v-else class="fixed right-6 bottom-6">
        <button
            class="bg-fuchsia-400/90 backdrop-blur-md rounded-full w-16 h-16 border-none hover:bg-fuchsia-300/90 flex justify-center items-center cursor-pointer"
            @pointerdown.prevent="show($event)">
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 16 16">
                <path fill="currentColor"
                    d="M6.5 1a5.5 5.5 0 0 1 4.437 8.749l3.556 2.846a1.351 1.351 0 1 1-1.898 1.898l-2.846-3.556A5.5 5.5 0 1 1 6.5 1m0 2a3.5 3.5 0 1 0 0 7a3.5 3.5 0 0 0 0-7" />
            </svg>
        </button>
    </div>
</template>

<script setup lang="ts">
import Fuse from 'fuse.js/basic'
const props = defineProps<{ values: { name: string, description: string, id: string, url: string }[] }>();

const inputElement = useTemplateRef("input");

const visible = ref(false);

const fuse = computed(() => {
    return new Fuse(props.values, {
        keys: ['name', 'description'],
        threshold: 0.5,
        distance: 500, // large distance => small but existant location penalty
        shouldSort: true,
        includeMatches: true,
        isCaseSensitive: false,
    });
});

const search = ref('');
const filteredValues = computed(() => {
    return search.value ? fuse.value.search(search.value) : props.values.map((item) => ({ item, matches: [] }));
});

const selectedIdx = ref(0);

onMounted(() => {
    window.addEventListener("keydown", handleKeydown);
});

onUnmounted(() => {
    window.removeEventListener("keydown", handleKeydown);
});

onUpdated(() => {
    if (visible.value) {
        inputElement.value?.focus({ preventScroll: true });
    }
});

function handleSearchBlur() {
    if (visible.value && document.activeElement !== inputElement.value) {
        visible.value = false;
    }
}

function handleKeydown(ev: KeyboardEvent) {
    if (ev.isComposing) return;
    if (!visible.value) {
        if (ev.key === " " && ev.altKey && !ev.repeat) {
            ev.preventDefault();
            show(ev);
        }
        return;
    }
    if (ev.key === 'ArrowDown') {
        selectedIdx.value = Math.min(selectedIdx.value + 1, filteredValues.value.length - 1);
    } else if (ev.key === 'ArrowUp') {
        selectedIdx.value = Math.max(selectedIdx.value - 1, 0);
    } else if (ev.key === 'Escape') {
        visible.value = false;
    } else if (ev.key === 'Enter') {
        submit();
    }
}

function show(event: Event) {
    if (event instanceof MouseEvent && event.button !== 0) return;
    visible.value = true;
    search.value = '';
    selectedIdx.value = 0;
    nextTick(() => {
        inputElement.value?.focus({ preventScroll: true });
    });
}

function submit() {
    const selectedValue = filteredValues.value[selectedIdx.value];
    if (selectedValue) {
        visible.value = false;
        const u = new URL(selectedValue.item.url, location.origin);
        if ((u.protocol === "http:" || u.protocol === "https:") && u.host.endsWith("tuwien.ac.at")) {
            window.location.href = u.href;
        } else {
            console.warn(`[tiss-piss] Spotlight search tried to access forbidden URL: '${u.href}'`)
        }
    }
}
</script>