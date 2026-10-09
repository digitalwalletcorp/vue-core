#### CopyButton

A button that copies a value to the clipboard.

```vue
<template>
  <span>{{ userId }}</span>
  <CopyButton :value="userId" @copied="onCopied" />
  <span v-if="copied">Copied!</span>
</template>

<script setup lang="ts">
import { ref } from 'vue';

const userId = 12345678;
const copied = ref(false);
let timerId: number | null = null;

const onCopied = () => {
  copied.value = true;

  // Clear the previous timer to prevent timers from overlapping during rapid successive inputs.
  if (timerId !== null) {
    clearTimeout(timerId);
  }

  // Hide again after 2 seconds.
  timerId = setTimeout(() => {
    copied.value = false;
    timerId = null;
  }, 2000);
};
</script>
```

The component only handles copying the value. You can use the `copied` handler to show a notification, such as a message or snackbar.

> 💡 **Usage Notes**
> * The button has `type="button"`, so it never submits a form.
> * Attributes such as `class`, `style`, `title`, and `disabled` are passed directly through to the `<button>` element.
> * The clipboard is available only in a secure context (HTTPS or `localhost`). Otherwise `failed` is emitted.

##### 🔧 Props

| Prop    | Type                                          | Description |
| ------- | --------------------------------------------- | ----------- |
| `value` | `string \| number \| (() => string \| number)` | Required. The value to copy. Passing a function defers evaluation until clicked (lazy evaluation), ensuring dynamic data is generated at the exact moment of click without rendering overhead. |

```vue
<!-- Static Value: Evaluated on component render -->
<!-- The value "Order #12345" is fixed when rendered and copied as-is on click -->
<CopyButton value="Order #12345" @copied="onCopied" />

<!-- Dynamic Value (Function): Evaluated on click -->
<!-- Generates and copies the latest timestamp at the exact moment the button is clicked -->
<CopyButton :value="getCurrentTimestamp" @copied="onCopied" />

<script setup lang="ts">
// Called only when the copy button is clicked
const getCurrentTimestamp = () => {
  return new Date().toISOString(); // e.g. "2026-10-09T06:40:00.000Z"
};
</script>
```

##### 📤 Events

| Event    | Payload   | Description |
| -------- | --------- | ----------- |
| `copied` | `string`  | Emitted with the copied text after a successful copy. |
| `failed` | `unknown` | Emitted with the error when the clipboard rejects the copy. |

##### 🧩 Slots

| Slot      | Description |
| --------- | ----------- |
| `default` | Replaces the icon. Defaults to `SvgMemo` from `@digitalwalletcorp/vue-svg-icons`. |

##### 🎨 Styling

The root `<button>` has the `dwui-copy-button` class. It has no border and no background, so it blends into the text next to it.

| CSS variable        | Description               | Default     |
| ------------------- | ------------------------- | ----------- |
| `--dwui-background-copy-button-hover` | Background of the button when hovered. | `rgba(0, 0, 0, 0.08)` (light)<br>`rgba(255, 255, 255, 0.12)` (dark) |
| `--dwui-width-focus-ring`             | Width of the focus ring.               | `2px`                                                               |
| `--dwui-outline-color-focus-ring`     | Color of the focus ring.               | `Highlight`                                                         |
| `--dwui-offset-focus-ring`            | Offset of the focus ring.              | `2px`                                                               |
