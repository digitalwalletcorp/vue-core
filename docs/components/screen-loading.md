#### ScreenLoading

Covers the whole screen with a dimmed backdrop and a spinner while `loading` is `true`, preventing user interaction.
Built on the native HTML `<dialog>` element, it renders directly in the browser's **Top Layer**—ensuring it always sits above all other elements without needing custom `z-index` rules or worrying about parent `overflow` clipping.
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

| Prop      | Type      | Description |
| --------- | --------- | ----------- |
| `loading` | `boolean` | Shows the loading while `true`. Required. |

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

| Member    | Description |
| --------- | ----------- |
| `close()` | Closes the loading and removes it from the page. Calling it more than once has no further effect. |

> 💡 **Usage Notes**
> * Each call shows its own loading and returns a handle for it. Calling `close()` on one handle does not affect the others, so pair every call with `close()`.

##### 🎨 Styling

The root `<dialog>` has the `dwui-screen-loading` class, and the spinner has the `dwui-screen-loading-spinner` class.

| CSS variable        | Description               | Default     |
| ------------------- | ------------------------- | ----------- |
| `--dwui-background-screen-loading`          | Background of the backdrop that covers the page. | `rgba(0, 0, 0, 0.25)` (light)<br>`rgba(0, 0, 0, 0.5)` (dark)         |
| `--dwui-size-screen-loading`                | Diameter of the spinner.                         | `100px`                                                              |
| `--dwui-border-color-screen-loading`        | Color of the spinner ring.                       | `rgba(0, 0, 0, 0.15)` (light)<br>`rgba(255, 255, 255, 0.2)` (dark)   |
| `--dwui-border-color-screen-loading-accent` | Color of the rotating part of the ring.          | `rgba(47, 90, 74, 0.8)` (light)<br>`rgba(140, 200, 170, 0.8)` (dark) |
