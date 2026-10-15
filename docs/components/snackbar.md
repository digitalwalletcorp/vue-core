#### Snackbar

A short message shown at an edge of the screen.
Clicking it closes it, and it can also close by itself after a given time.

Show it from code with `showSnackbar()`.
There is no component to place in a template.

```ts
import { showSnackbar } from '@digitalwalletcorp/vue-core';

showSnackbar('The item has been saved.', {
  title: 'Saved',
  duration: 5000
});
```

Snackbars with the same `placement` and `direction` are shown in the same area, and a new one is added to the end.
Snackbars with a different `placement` or `direction` are shown in another area.

```ts
showSnackbar(`Item ${itemId} has been deleted.`, {
  title: 'Items',
  label: 'Delete',
  placement: 'bottom-start',
  direction: 'row',
  clearable: true
});
```

This shows the snackbars from the bottom left to the right, wrapping to the next row at the edge of the screen.
With `clearable`, a button at the start of the area closes all of its snackbars.

> 💡 **Usage Notes**
> * Snackbars stay on the screen when the page changes without reloading. Call `closeAllSnackbars()` when you want to close them.
> * The message is shown as text, not as HTML, in a single line. A message longer than the snackbar is cut off and shown in full as its tooltip.
> * Call these functions only in the browser, not during server-side rendering.

##### 🛠️ showSnackbar()

Shows a snackbar.

| Option       | Type                                    | Default       | Description |
| ------------ | --------------------------------------- | ------------- | ----------- |
| `title`      | `string`                                |               | The title shown above the message. |
| `label`      | `string`                                |               | A short text shown on the right side of the title. |
| `timestamp`  | `string`                                |               | A time shown below the message. Pass it already formatted. |
| `duration`   | `number`                                |               | The time in milliseconds before the snackbar closes by itself. Without it, the snackbar stays until it is clicked. |
| `placement`  | `'top' \| 'top-start' \| 'top-end' \| 'bottom' \| 'bottom-start' \| 'bottom-end'` | `'bottom'`    | Where to show the snackbar. |
| `direction`  | `'overlap' \| 'column' \| 'row'`        | `'overlap'`   | How to line up the snackbars in the area. `overlap` shows them on top of each other with the newest in front, `column` stacks them vertically, and `row` lines them up horizontally and wraps at the edge of the screen. |
| `clearable`  | `boolean`                               | `false`       | Shows a button that closes all the snackbars in the area. |
| `clearLabel` | `string`                                | `'Clear all'` | The accessible name of the button. |
| `class`      | `ClassValue`                            |               | Classes added to the snackbar. |
| `style`      | `StyleValue`                            |               | Styles added to the snackbar. |
| `onClose`    | `(reason: SnackbarCloseReason) => void` |               | Called when the snackbar closes. |

`reason` tells how the snackbar was closed.

| Reason       | Description |
| ------------ | ----------- |
| `'click'`    | The snackbar was clicked. |
| `'duration'` | The time given by `duration` has passed. |
| `'clear'`    | The button of `clearable` or `closeAllSnackbars()` closed it. |
| `'handle'`   | `close()` of the handle closed it. |

It returns a handle to close the snackbar.

| Member    | Description |
| --------- | ----------- |
| `close()` | Closes the snackbar. |

```ts
const progress = showSnackbar('Creating the report...');
try {
  await createReport();
} finally {
  progress.close();
}
```

##### 🛠️ closeAllSnackbars()

Closes every snackbar.

```ts
import { closeAllSnackbars } from '@digitalwalletcorp/vue-core';

router.beforeEach(() => {
  closeAllSnackbars();
});
```

##### 🎨 Styling

Each area has the `dwui-snackbar-container` class, and each snackbar has `dwui-snackbar`.
In a snackbar, the title has `dwui-snackbar-title`, the label `dwui-snackbar-label`, the message `dwui-snackbar-message`, and the time `dwui-snackbar-timestamp`.
The button of `clearable` has `dwui-snackbar-clear-button`.
The snackbar is dark in both light and dark modes.

| CSS variable        | Default     | Description |
| ------------------- | ----------- | ----------- |
| `--dwui-z-index-snackbar`                 | `7000`                              | Stacking order of the areas. |
| `--dwui-padding-snackbar-container`       | `4px`                               | Space between the edge of the screen and the snackbars. |
| `--dwui-gap-snackbar-container`           | `4px`                               | Space between the snackbars, and between the clear button and the snackbars. |
| `--dwui-width-snackbar`                   | `300px`                             | Width of the snackbar. |
| `--dwui-padding-snackbar`                 | `6px 8px`                           | Padding of the snackbar. |
| `--dwui-radius-snackbar`                  | `0`                                 | Corner radius of the snackbar. |
| `--dwui-background-snackbar`              | `#323232`                           | Background of the snackbar. |
| `--dwui-color-text-snackbar`              | `#ffffff`                           | Text color of the message. |
| `--dwui-box-shadow-snackbar`              | `4px 4px 3px 0 rgba(0, 0, 0, 0.25)` | Shadow of the snackbar. |
| `--dwui-color-text-snackbar-header`       | `#d3d3d3`                           | Text color of the title and the label. |
| `--dwui-color-text-snackbar-timestamp`    | `#d3d3d3`                           | Text color of the time. |
| `--dwui-color-text-snackbar-clear-button` | Inherited from the page             | Color of the button of `clearable`. |
| `--dwui-width-focus-ring`                 | `2px`                               | Width of the focus ring. |
| `--dwui-outline-color-focus-ring`         | `Highlight`                         | Color of the focus ring. |
| `--dwui-offset-focus-ring`                | `2px`                               | Offset of the focus ring. |

Set the variables on a class to change only some of the snackbars.

```css
.operation-snackbar {
  --dwui-width-snackbar: 170px;
}
```

```ts
showSnackbar(message, {
  placement: 'bottom-start',
  direction: 'row',
  class: 'operation-snackbar'
});
```
