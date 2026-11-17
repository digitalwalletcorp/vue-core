#### OverlayBox

A window shown over a dimmed backdrop that covers the whole page, with a title and a close button.
Clicking the close button or pressing `Esc` closes it. Clicking the backdrop also closes it when `closeOnBackdrop` is set.
The window can be resized by dragging any of its corners, and moved by dragging it when `dragMode` is set. The resize grip is shown in the bottom-right corner only.

```vue
<template>
  <button type="button" @click="isOpen = true">Edit</button>
  <OverlayBox v-model:open="isOpen" title="Edit item" drag-mode="header">
    <label>Name <input v-model="name"></label>
  </OverlayBox>
</template>

<script setup lang="ts">
import { ref } from 'vue';

const isOpen = ref(false);
const name = ref('');
</script>
```

When the box opens, the window is centered in the viewport and receives focus. When it closes, focus returns to the element that had it before.
While the box is open, the page behind it does not scroll.

> 💡 **Usage Notes**
> * `Esc` closes the box while it has focus. Only the box opened last closes, so a box opened from inside another box is closed first. While a `ModalDialog` is open above the box, `Esc` closes the dialog only.
> * `OverlayBox` and [`FloatingComponent`](https://github.com/digitalwalletcorp/vue-core/blob/main/docs/components/floating-component.md) windows are stacked in the order they are opened, so the one opened last is in front.
> * Keyboard focus is not trapped in the box, and elements with a higher `z-index` can appear above it. The box is not a modal `<dialog>`, so that windows and notifications opened from inside it, such as [`FloatingComponent`](https://github.com/digitalwalletcorp/vue-core/blob/main/docs/components/floating-component.md) and [`Snackbar`](https://github.com/digitalwalletcorp/vue-core/blob/main/docs/components/snackbar.md), stay visible and usable above the box.
> * Attributes such as `class` and `style` are passed through to the root element, which is the backdrop that covers the page.

##### 🔧 Props

| Prop              | Type                 | Default   | Description |
| ----------------- | -------------------- | --------- | ----------- |
| `open`            | `boolean`            | `false`   | Shows the box while `true`. Use `v-model:open` so that closing the box sets it to `false`. |
| `title`           | `LabelText`          |           | The title shown in the header. |
| `dragMode`        | `'body' \| 'header'` |           | Where to grab the window to move it. `header` moves it by the header only, and `body` by the whole window. Without it, the window cannot be moved. |
| `closeOnBackdrop` | `boolean`            | `false`   | Closes the box when the backdrop is clicked. |
| `loading`         | `boolean`            | `false`   | Covers the window with a dimmed layer and a spinner, so its contents cannot be used. |
| `closeLabel`      | `LabelText`          | `'Close'` | The accessible name of the close button. Translated by `dwui.overlay-box.close`. |

[`LabelText`](https://github.com/digitalwalletcorp/vue-core/blob/main/docs/helpers/label.md) is a string, a `{ code, bind }` object or a function. A string that is a translation key of your app is translated.

##### 📤 Events

| Event         | Payload   | Description |
| ------------- | --------- | ----------- |
| `update:open` | `boolean` | Emitted with `false` when the close button, `Esc`, or the backdrop closes the box. |
| `emit:close`  | -         | Emitted when the box has finished its closing animation and has been removed. |

##### 🧩 Slots

| Slot      | Description |
| --------- | ----------- |
| `title`   | Replaces the title. |
| `default` | The contents of the window. |

##### 🛠️ showOverlayBox()

Shows a component in an `OverlayBox` from code, such as a click handler, without placing the box in a template.
It returns a handle to close the box or switch its loading. Call it only in the browser, not during server-side rendering.
Inside a component, use [`useOverlayBox()`](#-useoverlaybox) instead. It passes the app context of the component to the box, so plugins and `provide`d values such as i18n or a store work in the contents, and it closes the box when the component is unmounted.

```ts
import { showOverlayBox } from '@digitalwalletcorp/vue-core';
import EditItem from '@/components/EditItem.vue';

const onClickEdit = () => {
  showOverlayBox(EditItem, { itemId: 42 }, {
    title: 'Edit item',
    dragMode: 'header'
  });
};
```

The component receives the props you pass, plus `close` and `setLoading`.

```vue
<template>
  <label>Name <input v-model="name"></label>
  <button type="button" @click="onClickSave">Save</button>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import type { OverlayBoxContentProps } from '@digitalwalletcorp/vue-core';

interface Props extends OverlayBoxContentProps {
  itemId: number;
}
const props = defineProps<Props>();

const name = ref('');

const onClickSave = async () => {
  props.setLoading(true);
  try {
    await fetch(`/api/items/${props.itemId}`, {
      method: 'PUT',
      body: JSON.stringify({ name: name.value })
    });
    props.close();
  } finally {
    props.setLoading(false);
  }
};
</script>
```

| Option            | Type                 | Default | Description |
| ----------------- | -------------------- | ------- | ----------- |
| `title`           | `LabelText`          |         | Same as the `title` prop. |
| `dragMode`        | `'body' \| 'header'` |         | Same as the `dragMode` prop. |
| `closeOnBackdrop` | `boolean`            |         | Same as the `closeOnBackdrop` prop. |
| `closeLabel`      | `LabelText`          |         | Same as the `closeLabel` prop. |
| `class`           | `ClassValue`         |         | Classes added to the root element of the box. |
| `style`           | `StyleValue`         |         | Styles added to the root element of the box. |
| `appContext`      | `AppContext`         |         | The context of your app. Without it, the app that installed `VueCore` is used. Pass this to use another app, or when `VueCore` is not installed and the component inside the box uses app-level plugins or `provide`d values (e.g., i18n, a store). `useOverlayBox()` passes it for you. |
| `onClose`         | `() => void`         |         | Called once the box has been removed from the page, whether it was closed from the handle, by the user, or by `closeAllOverlayBoxes()`. |

| Member                         | Description |
| ------------------------------ | ----------- |
| `close()`                      | Closes the box. It is removed from the page after the closing animation. |
| `setLoading(loading: boolean)` | Shows or hides the loading of the box. |

##### 🧩 useOverlayBox()

Call it in `setup()` of a component.
It returns `showOverlayBox()` tied to that component.
The boxes it opens close when the component is unmounted, and they receive the app context of the component, so you do not need to pass `appContext`.

When the component is the contents of a [`FloatingComponent`](https://github.com/digitalwalletcorp/vue-core/blob/main/docs/components/floating-component.md), the boxes it opened close together with the window.

```vue
<template>
  <button type="button" @click="onClickEdit">Edit</button>
</template>

<script setup lang="ts">
import { useOverlayBox } from '@digitalwalletcorp/vue-core';
import EditItem from '@/components/EditItem.vue';

const { showOverlayBox } = useOverlayBox();

const onClickEdit = () => {
  showOverlayBox(EditItem, { itemId: 42 }, {
    title: 'Edit item',
    dragMode: 'header'
  });
};
</script>
```

##### 🛠️ closeAllOverlayBoxes()

Closes every open box, for example before moving to another page.

```ts
import { closeAllOverlayBoxes } from '@digitalwalletcorp/vue-core';

router.beforeEach(() => {
  closeAllOverlayBoxes();
});
```

##### 🎨 Styling

The root element, which is the backdrop, has the `dwui-overlay-box` class, and the window has the `dwui-overlay-box-container` class.
The header has `dwui-overlay-box-header`, the title `dwui-overlay-box-title`, the close button `dwui-overlay-box-close-button`, and the area for the contents `dwui-overlay-box-body`.
The colors automatically adapt to the page's `color-scheme`, supporting light and dark modes.

| CSS variable        | Default     | Description |
| ------------------- | ----------- | ----------- |
| `--dwui-z-index-overlay-box`                       | `5000`                                                               | Stacking order of the box. Windows opened later are placed above this value. |
| `--dwui-background-overlay-box-backdrop`           | `rgba(0, 0, 0, 0.25)` (light)<br>`rgba(0, 0, 0, 0.5)` (dark)         | Background of the backdrop. |
| `--dwui-background-overlay-box`                    | `Canvas`                                                             | Background of the window. |
| `--dwui-color-text-overlay-box`                    | `CanvasText`                                                         | Text color of the window. |
| `--dwui-border-color-overlay-box`                  | `#8f8f8f` (light)<br>`#6b6f76` (dark)                                | Border color of the window and the header. |
| `--dwui-radius-overlay-box`                        | `4px`                                                                | Corner radius of the window. |
| `--dwui-box-shadow-overlay-box`                    | `0 2px 8px rgba(0, 0, 0, 0.33)`                                      | Shadow of the window. |
| `--dwui-padding-overlay-box-header`                | `0.17em 0.33em`                                                      | Padding of the header. |
| `--dwui-background-overlay-box-header`             | `transparent`                                                        | Background of the header. |
| `--dwui-color-text-overlay-box-header`             | Inherited from the window                                            | Text color of the header. |
| `--dwui-background-overlay-box-close-button-hover` | `rgba(0, 0, 0, 0.08)` (light)<br>`rgba(255, 255, 255, 0.12)` (dark)  | Background of the close button when hovered. |
| `--dwui-padding-overlay-box-body`                  | `0.4em`                                                              | Padding of the area for the contents. |
| `--dwui-color-text-overlay-box-resizer`            | `GrayText`                                                           | Color of the resize grip. |
| `--dwui-background-overlay-box-loading`            | `rgba(0, 0, 0, 0.25)` (light)<br>`rgba(0, 0, 0, 0.5)` (dark)         | Background of the layer shown while loading. |
| `--dwui-size-overlay-box-spinner`                  | `100px`                                                              | Maximum size of the spinner. In a small window, the spinner shrinks to fit, down to `40px`. |
| `--dwui-border-color-overlay-box-spinner`          | `rgba(0, 0, 0, 0.15)` (light)<br>`rgba(255, 255, 255, 0.2)` (dark)   | Color of the spinner's track. |
| `--dwui-border-color-overlay-box-spinner-accent`   | `rgba(47, 90, 74, 0.8)` (light)<br>`rgba(140, 200, 170, 0.8)` (dark) | Color of the spinner's moving part. |
| `--dwui-outline-width-focus-ring`                  | `2px`                                                                | Width of the focus ring. |
| `--dwui-outline-color-focus-ring`                  | `Highlight`                                                          | Color of the focus ring. |
| `--dwui-outline-offset-focus-ring`                 | `2px`                                                                | Offset of the focus ring. |
