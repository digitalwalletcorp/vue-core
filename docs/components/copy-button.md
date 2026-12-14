#### CopyButton

A button that copies a value to the clipboard.

```vue
<template>
  <span>{{ userId }}</span>
  <CopyButton :value="userId" @emit:copy="onCopied" />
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

To tell the user with a [snackbar](snackbar.md) instead, pass `copiedMessage`.
The snackbar is shown after a successful copy and closes by itself after `copiedDuration`.

```vue
<CopyButton :value="userId" copied-message="The user ID has been copied." />
```

Without `copiedMessage`, the component only copies the value, and you can show your own notification from the `emit:copy` handler as above.

> 💡 **Usage Notes**
> * The button stays usable inside a disabled `<fieldset>`.
> * Attributes such as `class`, `style`, and `title` are passed directly through to the root element.
> * The clipboard is available only in a secure context (HTTPS or `localhost`). Otherwise `emit:error` is emitted.

##### 🔧 Props

| Prop    | Type                                           | Default | Description |
| ------- | ---------------------------------------------- | ------- | ----------- |
| `value` | `string \| number \| (() => string \| number)` |          | Required. The value to copy. Passing a function defers evaluation until clicked (lazy evaluation), ensuring dynamic data is generated at the exact moment of click without rendering overhead. |
| `label` | `LabelText`                                    | `'Copy'` | The accessible name of the button. Not used when the default slot gives the button text. Translated by `dwui.copy-button.copy`. |
| `copiedMessage`  | `LabelText` |        | The message shown in a snackbar after a successful copy. Without it, no snackbar is shown. The time of the snackbar follows `snackbar.timezone` set in the options of `VueCore`. |
| `copiedDuration` | `number` | `5000` | The time in milliseconds before the snackbar of `copiedMessage` closes by itself. |
| `disabled` | `boolean` | | Disables the button. |

##### 📤 Events

| Event        | Payload   | Description |
| ------------ | --------- | ----------- |
| `emit:copy`  | `string`  | Emitted with the copied text after a successful copy. |
| `emit:error` | `unknown` | Emitted with the error when the clipboard rejects the copy. |

##### 🧩 Slots

| Slot      | Description |
| --------- | ----------- |
| `default` | Replaces the icon. Defaults to `SvgMemo` from `@digitalwalletcorp/vue-svg-icons`. |

##### 🎨 Styling

The root element has the `dwui-copy-button` class. It has no border and no background, so it blends into the text next to it.

| CSS variable        | Default     | Description |
| ------------------- | ----------- | ----------- |
| `--dwui-background-copy-button-hover` | `rgba(0, 0, 0, 0.08)` (light)<br>`rgba(255, 255, 255, 0.12)` (dark) | Background of the button when hovered. |
| `--dwui-outline-width-focus-ring`     | `2px`                                                               | Width of the focus ring. |
| `--dwui-outline-color-focus-ring`     | `Highlight`                                                         | Color of the focus ring. |
| `--dwui-outline-offset-focus-ring`    | `2px`                                                               | Offset of the focus ring. |
