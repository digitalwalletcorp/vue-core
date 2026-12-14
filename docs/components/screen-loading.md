#### ScreenLoading

Covers the whole screen with a dimmed backdrop and a spinner while `loading` is `true`, preventing user interaction.
Pressing the Esc key will not close the `ScreenLoading`.

```vue
<template>
  <button type="button" @click="load">Load</button>
  <ScreenLoading :loading="isLoading" />
</template>

<script setup lang="ts">
import { ref } from 'vue';

const isLoading = ref(false);
const load = async () => {
  isLoading.value = true;
  try {
    await fetch('/api/items');
  } finally {
    isLoading.value = false;
  }
};
</script>
```

##### 🔧 Props

| Prop      | Type      | Default | Description |
| --------- | --------- | ------- | ----------- |
| `loading` | `boolean` |         | Shows the loading while `true`. Required. |
| `ssr`     | `boolean` | `true`  | Set it to `false` not to show the loading in the server-rendered HTML. See below. |

##### ⏳ Covering the page until it becomes interactive

With server-side rendering, the page is visible before it responds to clicks.
To cover the page during that time, start with `loading` as `true`.

```vue
<template>
  <ScreenLoading :loading="isLoading" />
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';

const isLoading = ref(true);
onMounted(() => {
  isLoading.value = false;
});
</script>
```

To show the loading only after the page becomes interactive, set `ssr` to `false`.

##### 🛠️ showScreenLoading()

Shows the loading from code that has no template, such as a request interceptor or a store action.
It returns a handle to close the loading. Call it only in the browser, not during server-side rendering.

```ts
import { showScreenLoading } from '@digitalwalletcorp/vue-core';

const loading = showScreenLoading();
try {
  await fetchData();
} finally {
  loading.close();
}
```

| Option  | Type         | Default | Description |
| ------- | ------------ | ------- | ----------- |
| `class` | `ClassValue` |         | Classes added to the root element of the loading. |
| `style` | `StyleValue` |         | Styles added to the root element of the loading. |

| Member    | Description |
| --------- | ----------- |
| `close()` | Closes the loading and removes it from the page. Calling it more than once has no further effect. |

> 💡 **Usage Notes**
> * Each call shows its own loading and returns a handle for it. Calling `close()` on one handle does not affect the others, so pair every call with `close()`.

##### 🎨 Styling

The root `<dialog>` has the `dwui-screen-loading` class, and the spinner has the `dwui-screen-loading-spinner` class.

| CSS variable        | Default     | Description |
| ------------------- | ----------- | ----------- |
| `--dwui-background-screen-loading`                  | `rgba(0, 0, 0, 0.25)` (light)<br>`rgba(0, 0, 0, 0.5)` (dark)         | Background of the backdrop that covers the page. |
| `--dwui-size-screen-loading-spinner`                | `100px`                                                              | Diameter of the spinner. |
| `--dwui-border-width-screen-loading-spinner`        | `6px`                                                                | Width of the spinner ring. |
| `--dwui-border-color-screen-loading-spinner`        | `rgba(0, 0, 0, 0.15)` (light)<br>`rgba(255, 255, 255, 0.2)` (dark)   | Color of the spinner ring. |
| `--dwui-border-color-screen-loading-spinner-accent` | `rgba(47, 90, 74, 0.8)` (light)<br>`rgba(140, 200, 170, 0.8)` (dark) | Color of the rotating part of the ring. |
| `--dwui-z-index-screen-loading`                     | `9999`                                                               | Stacking order of the loading during server-side rendering, before the page becomes interactive. |

> 💡 **Usage Notes**
> * This component is designed to prevent user interaction, so it intentionally suppresses the focus ring (`outline`). To override this, you'll need a CSS rule with higher specificity than the component's default style.
