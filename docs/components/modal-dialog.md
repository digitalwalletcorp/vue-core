#### ModalDialog

A dialog that shows a message and asks the user to answer with its buttons.
The page behind it cannot be used until it is closed.

Show it from code and wait for the answer.

```ts
import { showConfirmationDialog } from '@digitalwalletcorp/vue-core';

const onClickDelete = async () => {
  const result = await showConfirmationDialog('Do you want to delete this item?', {
    title: 'Delete item'
  });
  if (result === 'yes') {
    await deleteItem();
  }
};
```

The result is the button that closed the dialog: `'ok'`, `'yes'`, `'no'` or `'cancel'`.
Pressing `Esc` closes the dialog with `'cancel'`.

| Function                   | Icon     | Buttons    |
| -------------------------- | -------- | ---------- |
| `showInformationDialog()`  | Info     | OK         |
| `showConfirmationDialog()` | Question | Yes and No |
| `showWarningDialog()`      | Warning  | OK         |
| `showErrorDialog()`        | Error    | OK         |

Use `buttons` to show other buttons, and the label options to change their text.

```ts
const result = await showConfirmationDialog('Do you want to save the changes before closing?', {
  title: 'Unsaved changes',
  buttons: ['yes', 'no', 'cancel'],
  yesLabel: 'Save',
  noLabel: 'Don\'t save'
});
```

When the dialog opens, focus is automatically set on a button.
The priority for focusing is `Cancel`, `No`, `Yes`, and `OK`, in that order.
The left and right arrow keys move the focus between the buttons.
When the dialog closes, focus returns to the element that had it before.

> 💡 **Usage Notes**
> * Plain text formatting, such as line breaks and tabs, are preserved automatically (`white-space: pre-wrap`).
> * With `html: true`, the title and a string message are shown as raw HTML instead of escaped text.
> * An object message is shown as formatted text that cannot be parsed back as JSON. An object that has only `code`, or only `code` and `bind`, is not shown this way. It is translated as a [`LabelText`](https://github.com/digitalwalletcorp/vue-core/blob/main/docs/helpers/label.md).
> * An error thrown by axios is shown as one line of its method, URL, status and message.
> * `image` takes URLs that the browser can load. To show an image in your project's assets, import it to get its URL.
> * Call these functions only in the browser, not during server-side rendering.

##### 🛠️ showModalDialog()

Shows a dialog of the given `type`.
The functions above call it with their own `type`, and take the same options except `type`.

```ts
import { showModalDialog } from '@digitalwalletcorp/vue-core';
import newImageUrl from '@/assets/new-image.png';

const result = await showModalDialog(['Do you want to replace the image?', 'This cannot be undone.'], {
  type: 'confirm',
  image: [
    { src: oldImageUrl, alt: 'Current image' },
    { src: newImageUrl, alt: 'New image' }
  ]
});
```

The message is a [`LabelText`](https://github.com/digitalwalletcorp/vue-core/blob/main/docs/helpers/label.md) or an object. When it is an array, each item is shown as a paragraph.
A string that is a translation key of your app is translated, so the message follows a change of the language.

| Option        | Type                                     | Default    | Description |
| ------------- | ---------------------------------------- | ---------- | ----------- |
| `type`        | `'info' \| 'confirm' \| 'warn' \| 'error'` | `'info'`   | The kind of the dialog, which decides its icon and its default buttons. |
| `title`       | `LabelText`                              |            | The title shown next to the icon. |
| `html`        | `boolean`                                | `false`    | Shows the title, a string message and the `label` of an `IconMessage` as HTML. Other objects are shown as formatted text either way. |
| `image`       | `ModalDialogImage \| ModalDialogImage[]` |            | Images shown below the message. Each is a URL, or an object with `src` and optionally `alt` and `title`. `title` is shown as a tooltip when the image is hovered. |
| `icon`        | `Component`                              |            | A component shown in place of the icon of the `type`. |
| `buttons`     | `('ok' \| 'yes' \| 'no' \| 'cancel')[]`  | `['yes', 'no']` (confirm)<br>`['ok']` (others) | The buttons, from left to right. |
| `okLabel`     | `LabelText`                              | `'OK'`     | The text of the OK button. Translated by `dwui.modal-dialog.ok`. |
| `yesLabel`    | `LabelText`                              | `'YES'`    | The text of the Yes button. Translated by `dwui.modal-dialog.yes`. |
| `noLabel`     | `LabelText`                              | `'NO'`     | The text of the No button. Translated by `dwui.modal-dialog.no`. |
| `cancelLabel` | `LabelText`                              | `'CANCEL'` | The text of the Cancel button. Translated by `dwui.modal-dialog.cancel`. |
| `class`       | `ClassValue`                             |            | Classes added to the dialog. |
| `style`       | `StyleValue`                             |            | Styles added to the dialog. |
| `appContext`  | `AppContext`                             |            | The context of your app. Without it, the app that installed `VueCore` is used. Pass this to use another app, or when `VueCore` is not installed and the `icon` component or a message function uses app-level plugins or `provide`d values (e.g., i18n, a store). |

[`LabelText`](https://github.com/digitalwalletcorp/vue-core/blob/main/docs/helpers/label.md) is a string, a `{ code, bind }` object or a function. A string that is a translation key of your app is translated.

##### 🔹 Icon at the head of a paragraph

To put an icon at the head of a paragraph, pass an `IconMessage` object as the paragraph.
The icons are the same as the ones of [`PageSection`](https://github.com/digitalwalletcorp/vue-core/blob/main/docs/components/page-section.md).

```ts
const result = await showConfirmationDialog([
  'Do you want to update the following sections?',
  { icon: 'diamond', iconColor: '#f09536', label: 'Section1' },
  { icon: 'diamond', iconColor: '#f09536', label: 'Section2' }
]);
```

| Property      | Type                                 | Default    | Description |
| ------------- | ------------------------------------ | ---------- | ----------- |
| `icon`        | `'diamond' \| 'circle' \| 'square' \| 'pushpin' \| 'round-pushpin'` |            | The icon. Required. |
| `label`       | `LabelText \| number \| boolean`     |            | The text after the icon. Required. A number or a boolean is shown as a string. With `html: true`, the label is shown as HTML. |
| `iconVariant` | `'large' \| 'medium' \| 'small'`     | `'small'`  | The size of `diamond`, `circle` and `square`. |
| `iconColor`   | `string`                             | `#1a44b6` (diamond)<br>`#e78b2f` (circle)<br>`#d13a2b` (square) | The color of `diamond`, `circle` and `square`. |
| `iconAlign`   | `'top' \| 'middle' \| 'bottom'`      | `'middle'` | Where the icon is placed when the label wraps: next to the first line, the middle, or the last line. |

##### 🧩 Component

You can also place `ModalDialog` in a template.
It takes the options above as props, except `icon`, `class` and `style`, and the message as the `message` prop.

```vue
<template>
  <button type="button" @click="isOpen = true">Delete</button>
  <ModalDialog
    v-model:open="isOpen"
    type="confirm"
    title="Delete item"
    message="Do you want to delete this item?"
    @emit:close="onCloseDialog"
  >
    <template #icon>
      <SvgWastebasket />
    </template>
  </ModalDialog>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { SvgWastebasket } from '@digitalwalletcorp/vue-svg-icons';
import { ModalDialog } from '@digitalwalletcorp/vue-core';
import type { ModalDialogResult } from '@digitalwalletcorp/vue-core';

const isOpen = ref(false);

const onCloseDialog = async (result: ModalDialogResult) => {
  if (result === 'yes') {
    await deleteItem();
  }
};
</script>
```

| Prop      | Type                 | Default | Description |
| --------- | -------------------- | ------- | ----------- |
| `open`    | `boolean`            | `false` | Shows the dialog while `true`. Use `v-model:open` so that closing the dialog sets it to `false`. |
| `message` | `ModalDialogMessage \| ModalDialogMessage[]` |         | The message. When it is an array, each item is shown as a paragraph. An object is shown as formatted text. |

| Event         | Payload             | Description |
| ------------- | ------------------- | ----------- |
| `update:open` | `boolean`           | Emitted with `false` when a button or `Esc` closes the dialog. |
| `emit:close`  | `ModalDialogResult` | Emitted with the button that closed the dialog, or `'cancel'` for `Esc`. |

| Slot      | Description |
| --------- | ----------- |
| `icon`    | Replaces the icon of the `type`. |
| `default` | Replaces the message and the images. |

##### 🎨 Styling

The dialog has the `dwui-modal-dialog` class, and a class of its type: `dwui-modal-dialog-info`, `dwui-modal-dialog-confirm`, `dwui-modal-dialog-warn` or `dwui-modal-dialog-error`.
Inside it, the icon has `dwui-modal-dialog-icon`, the title `dwui-modal-dialog-title`, the message `dwui-modal-dialog-body`, and the images `dwui-modal-dialog-images`.
Each button has `dwui-modal-dialog-button`, and a class of its kind such as `dwui-modal-dialog-button-yes`.
The colors automatically adapt to the page's `color-scheme`, supporting light and dark modes.

| CSS variable        | Default     | Description |
| ------------------- | ----------- | ----------- |
| `--dwui-width-modal-dialog`               | `50vw`                                | Width of the dialog. |
| `--dwui-padding-modal-dialog`             | `1.67em 2.5em`                        | Padding of the dialog. |
| `--dwui-background-modal-dialog`          | `Canvas`                              | Background of the dialog. |
| `--dwui-color-text-modal-dialog`          | `CanvasText`                          | Text color of the dialog. |
| `--dwui-border-color-modal-dialog`        | `#8f8f8f` (light)<br>`#6b6f76` (dark) | Border color of the dialog. |
| `--dwui-radius-modal-dialog`              | `4px`                                 | Corner radius of the dialog. |
| `--dwui-box-shadow-modal-dialog`          | `0 2px 8px rgba(0, 0, 0, 0.33)`       | Shadow of the dialog. |
| `--dwui-background-modal-dialog-backdrop` | `rgba(0, 0, 0, 0.5)`                  | Background of the backdrop. |
| `--dwui-font-size-modal-dialog-icon`      | `1.83em`                              | Font size that sets the size of the icon. |
| `--dwui-width-modal-dialog-image`         | `200px`                               | Width of each image. |
| `--dwui-min-width-modal-dialog-button`    | `80px`                                | Minimum width of each button. |
| `--dwui-background-modal-dialog-button`        | `#f4f4f4` (light)<br>`#3a3c40` (dark) | Background of each button. |
| `--dwui-background-modal-dialog-button-hover`  | `#e6e6e6` (light)<br>`#474a50` (dark) | Background of a button when hovered. |
| `--dwui-background-modal-dialog-button-active` | `#d6d6d6` (light)<br>`#2f3135` (dark) | Background of a button when active. |
| `--dwui-border-color-modal-dialog-button`      | `#8f8f8f` (light)<br>`#6b6f76` (dark) | Border color of each button. |
| `--dwui-color-text-modal-dialog-button`        | `#1a1a1a` (light)<br>`#e6e6e6` (dark) | Text color of each button. |
| `--dwui-outline-width-focus-ring`              | `2px`                                 | Width of the focus ring of a button. |
| `--dwui-outline-color-focus-ring`              | `Highlight`                           | Color of the focus ring of a button. |
| `--dwui-outline-offset-focus-ring`             | `2px`                                 | Offset of the focus ring of a button. |

Set the variables on the class of a type to change the colors of that type.

```css
.dwui-modal-dialog-error {
  --dwui-background-modal-dialog: #fdecea;
  --dwui-color-text-modal-dialog: #611a15;
}
```
