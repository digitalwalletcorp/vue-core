#### FloatingComponent

A window that floats over the page, with a title and a close button.
Unlike `OverlayBox`, it has no backdrop, so the page behind it stays usable and several windows can be open at once.
The window can be resized by dragging any of its corners, and moved by dragging it when `dragMode` is set. The resize grip is shown in the bottom-right corner only.
Clicking a window brings it to the front.

Open it from code with `showFloatingComponent()` or `showFloatingMessage()`.
There is no component to place in a template, because the window is positioned in page coordinates and is rendered at the end of `<body>`.

```ts
import { showFloatingComponent } from '@digitalwalletcorp/vue-core';
import ItemDetail from '@/components/ItemDetail.vue';

const onClickDetail = (event: MouseEvent) => {
  showFloatingComponent(ItemDetail, { itemId: 42 }, {
    title: 'Item detail',
    anchor: event.currentTarget as HTMLElement,
    dragMode: 'header'
  });
};
```

The window opens below `anchor`, aligned to its left edge. When there is no room below, it opens above.
Without `anchor`, it opens at the top left of the visible part of the page.
With `center`, it opens at the center of the screen, whether `anchor` is given or not.
The window scrolls together with the page.

> 💡 **Usage Notes**
> * `FloatingComponent` and `OverlayBox` windows are stacked in the order they are opened (the last one opened appears on top).
> * A `FloatingComponent` opened from within an `OverlayBox` will appear in front of that box.
> * Opening an `OverlayBox` from within a `FloatingComponent` is not supported.
> * A double click does not close the window unless `closeOnDblClick` is set.
> * Call these functions only in the browser, not during server-side rendering.

##### 🛠️ showFloatingComponent()

Shows a component in a window.
The component receives the props you pass, plus `close` and `setLoading`.

```vue
<template>
  <dl>
    <dt>Name</dt>
    <dd>{{ item?.name }}</dd>
  </dl>
  <button type="button" @click="props.close()">Close</button>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import type { FloatingComponentContentProps } from '@digitalwalletcorp/vue-core';

interface Props extends FloatingComponentContentProps {
  itemId: number;
}
const props = defineProps<Props>();

const item = ref<{ name: string }>();

onMounted(async () => {
  props.setLoading(true);
  try {
    const response = await fetch(`/api/items/${props.itemId}`);
    item.value = await response.json();
  } finally {
    props.setLoading(false);
  }
});
</script>
```

It returns a handle to close the window or switch its loading.

| Member                         | Description |
| ------------------------------ | ----------- |
| `close()`                      | Closes the window. It is removed from the page after the closing animation. |
| `setLoading(loading: boolean)` | Shows or hides the loading of the window. |

##### 🛠️ showFloatingMessage()

Shows a string or an object in a window.
A string that is a translation key of your app is translated, so the message follows a change of the language, and the copy button copies the text as it is shown.
The header has a copy button that copies the message.
An object is shown as formatted text that cannot be parsed back as JSON. An object that has only `code`, or only `code` and `bind`, is translated as a [`LabelText`](https://github.com/digitalwalletcorp/vue-core/blob/main/docs/helpers/label.md) instead.
An [`IconMessage`](https://github.com/digitalwalletcorp/vue-core/blob/main/docs/components/modal-dialog.md#-icon-at-the-head-of-a-paragraph) is shown as its label with an icon at the head.
When the message is an array, each item is shown as a line, and the copy button copies the lines.

```ts
import { showFloatingMessage } from '@digitalwalletcorp/vue-core';

showFloatingMessage(response.data, {
  title: 'Response',
  dragMode: 'header'
});
```

```ts
showFloatingMessage(history.map((event) => ({
  icon: 'diamond',
  label: `${event.date} ${event.comment}`,
  iconAlign: 'top'
})), {
  title: 'History'
});
```

It returns the same handle as `showFloatingComponent()`.

##### ⚙️ Options

Both functions take the same options, except that `html` is only for `showFloatingMessage()`.

| Option            | Type                                  | Default   | Description |
| ----------------- | ------------------------------------- | --------- | ----------- |
| `title`           | `LabelText`                           |           | The title shown in the header. |
| `anchor`          | `HTMLElement`                         |           | The element to open the window below. |
| `center`          | `boolean`                             | `false`   | Opens the window at the center of the screen. |
| `dragMode`        | `'body' \| 'header'`                  |           | Where to grab the window to move it. `header` moves it by the header only, and `body` by the whole window. Without it, the window cannot be moved. With `body`, the contents cannot be scrolled by touch, because dragging the contents moves the window. |
| `closeLabel`      | `LabelText`                           | `'Close'` | The accessible name of the close button. Translated by `dwui.floating-component.close`. |
| `copyValue`       | `string \| number \| (() => string \| number)` |           | Adds a copy button to the header that copies this value. Passing a function defers evaluation until the moment of click (lazy evaluation). |
| `copyLabel`       | `LabelText`                           | `'Copy'`  | The accessible name of the copy button. Translated by `dwui.floating-component.copy`. |
| `showCopiedMessage` | `boolean`                         | `true`    | Shows a snackbar after the value is copied. |
| `copiedMessage`   | `LabelText`                           | `'Copied'` | The message of the snackbar shown after the value is copied. Translated by `dwui.floating-component.copied`. |
| `html`            | `boolean`                             | `false`   | Shows a string and the `label` of an `IconMessage` as HTML. Other objects are shown as formatted text either way. |
| `closeOnDblClick` | `boolean`                             | `false`   | Closes the window when it is double-clicked. |
| `lockScroll`      | `boolean`                             | `false`   | Stops the page behind the window from scrolling while the window is open. |
| `initialSize`     | `{ width?: number; height?: number }` |           | The initial width and height in pixels. Without them, the window fits its contents. A size larger than the viewport is reduced to 90% of the viewport. |
| `class`           | `ClassValue`                          |           | Classes added to the window. |
| `style`           | `StyleValue`                          |           | Styles added to the window. |
| `headerClass`     | `ClassValue`                          |           | Classes added to the header. |
| `headerStyle`     | `StyleValue`                          |           | Styles added to the header. |
| `appContext`      | `AppContext`                          |           | The context of your app. Without it, the app that installed `VueCore` is used. Pass this to use another app, or when `VueCore` is not installed and the component inside the window uses app-level plugins or `provide`d values (e.g., i18n, a store). `useFloatingComponent()` passes it for you. |
| `onClose`         | `() => void`                          |           | Called once the window has been removed from the page, whether it was closed from the handle, by the user, or by `closeAllFloatingComponents()`. |

[`LabelText`](https://github.com/digitalwalletcorp/vue-core/blob/main/docs/helpers/label.md) is a string, a `{ code, bind }` object or a function. A string that is a translation key of your app is translated.

##### 🧩 useFloatingComponent()

Call it in `setup()` of a component.
It returns `showFloatingComponent()` and `showFloatingMessage()` tied to that component.
The windows they open close when the component is unmounted, and they receive the app context of the component, so you do not need to pass `appContext`.

When the component is the contents of an `OverlayBox` or of another window, the windows it opened close together with it.

```vue
<template>
  <button type="button" @click="onClickHistory">History</button>
</template>

<script setup lang="ts">
import { useFloatingComponent } from '@digitalwalletcorp/vue-core';
import ItemHistory from '@/components/ItemHistory.vue';

const { showFloatingComponent } = useFloatingComponent();

const onClickHistory = (event: MouseEvent) => {
  showFloatingComponent(ItemHistory, { itemId: 42 }, {
    title: 'History',
    anchor: event.currentTarget as HTMLElement
  });
};
</script>
```

##### 🛠️ closeAllFloatingComponents()

Closes every open window, for example before moving to another page.

```ts
import { closeAllFloatingComponents } from '@digitalwalletcorp/vue-core';

router.beforeEach(() => {
  closeAllFloatingComponents();
});
```

##### 🎨 Styling

The window has the `dwui-floating-component` class.
The header has `dwui-floating-component-header`, the title `dwui-floating-component-title`, the copy button `dwui-floating-component-copy-button`, the close button `dwui-floating-component-close-button`, and the area for the contents `dwui-floating-component-body`.
The window opened by `showFloatingMessage()` has `dwui-floating-message`, and the text in it has `dwui-floating-component-message`.
The colors automatically adapt to the page's `color-scheme`, supporting light and dark modes.

| CSS variable        | Default     | Description |
| ------------------- | ----------- | ----------- |
| `--dwui-z-index-floating-component`                       | `5000`                                                               | Stacking order of the window. Windows opened later are placed above this value. |
| `--dwui-min-width-floating-component`                     | `200px`                                                              | Minimum width of the window. |
| `--dwui-max-height-floating-component`                    | `90vh`                                                               | Maximum height of the window. Contents taller than this scroll inside it. |
| `--dwui-max-width-floating-message`                       | `95vw`                                                               | Maximum width of the window opened by `showFloatingMessage()`. Lines longer than this wrap. |
| `--dwui-background-floating-component`                    | `Canvas`                                                             | Background of the window. |
| `--dwui-color-text-floating-component`                    | `CanvasText`                                                         | Text color of the window. |
| `--dwui-border-color-floating-component`                  | `#8f8f8f` (light)<br>`#6b6f76` (dark)                                | Border color of the window and the header. |
| `--dwui-radius-floating-component`                        | `4px`                                                                | Corner radius of the window. |
| `--dwui-box-shadow-floating-component`                    | `0 2px 8px rgba(0, 0, 0, 0.33)`                                      | Shadow of the window. |
| `--dwui-padding-floating-component-header`                | `0.17em 0.33em`                                                      | Padding of the header. |
| `--dwui-background-floating-component-header`             | `transparent`                                                        | Background of the header. |
| `--dwui-color-text-floating-component-header`             | Inherited from the window                                            | Text color of the header. |
| `--dwui-background-floating-component-close-button-hover` | `rgba(0, 0, 0, 0.08)` (light)<br>`rgba(255, 255, 255, 0.12)` (dark)  | Background of the close button when hovered. |
| `--dwui-padding-floating-component-body`                  | `0.4em`                                                              | Padding of the area for the contents. |
| `--dwui-color-text-floating-component-resizer`            | `GrayText`                                                           | Color of the resize grip. |
| `--dwui-background-floating-component-loading`            | `rgba(0, 0, 0, 0.25)` (light)<br>`rgba(0, 0, 0, 0.5)` (dark)         | Background of the layer shown while loading. |
| `--dwui-size-floating-component-spinner`                  | `100px`                                                              | Maximum size of the spinner. In a small window, the spinner shrinks to fit, down to `40px`. |
| `--dwui-border-color-floating-component-spinner`          | `rgba(0, 0, 0, 0.15)` (light)<br>`rgba(255, 255, 255, 0.2)` (dark)   | Color of the spinner's track. |
| `--dwui-border-color-floating-component-spinner-accent`   | `rgba(47, 90, 74, 0.8)` (light)<br>`rgba(140, 200, 170, 0.8)` (dark) | Color of the spinner's moving part. |
| `--dwui-outline-width-focus-ring`                         | `2px`                                                                | Width of the focus ring. |
| `--dwui-outline-color-focus-ring`                         | `Highlight`                                                          | Color of the focus ring. |
| `--dwui-outline-offset-focus-ring`                        | `2px`                                                                | Offset of the focus ring. |

The copy button is a [`CopyButton`](https://github.com/digitalwalletcorp/vue-core/blob/main/docs/components/copy-button.md), and its own CSS variables apply to it.
