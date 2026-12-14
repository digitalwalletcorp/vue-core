#### Component Helpers

Utility functions for building and debugging components.

> 💡 **Usage Notes**
> * These functions work with the DOM directly. Use them only in the browser, not during server-side rendering (SSR).

```ts
import { findElement, findElementIndex, findFirstFocusable, getComponentTrace } from '@digitalwalletcorp/vue-core';
```

##### 🛠️ findElement()

Waits for an element to appear and returns it.
It calls `finder` again each time the DOM inside `root` changes, until `finder` returns an element. If no element is returned within `timeout`, it resolves to `null`.
This is useful for accessing elements that are rendered asynchronously, such as after an API call.

```ts
import { findElement } from '@digitalwalletcorp/vue-core';

const tbody = ref<HTMLTableSectionElement>();

const row = await findElement(() => tbody.value?.querySelector('tr'), { root: tbody.value });
if (row) {
  rowHeight.value = row.clientHeight;
}
```

| Parameter | Type | Default | Description |
| --------- | ---- | ------- | ----------- |
| `finder`  | `() => Element \| null \| undefined` | | Returns the element, or `null` or `undefined` while it does not exist. |
| `options.timeout` | `number` | `3000` | Milliseconds to wait. |
| `options.root`    | `Node`   | `document.body` | The area to watch for changes. |

> 💡 **Usage Notes**
> * If the function throws while waiting, the returned promise is rejected with the error.

##### 🛠️ findElementIndex()

Returns the position of the first element whose attribute has the given value, among the elements that match a selector. The position starts at `0`.
It returns `-1` if no element has the value.

```ts
import { findElementIndex } from '@digitalwalletcorp/vue-core';

// <ul class="tabs"><li data-tab="home"></li><li data-tab="settings"></li></ul>
const index = findElementIndex(document.querySelector('.tabs'), 'li', 'data-tab', 'settings'); // 1
```

| Parameter        | Type | Description |
| ---------------- | ---- | ----------- |
| `root`           | `ParentNode \| null \| undefined` | The area to search. `document.body` if `null` or `undefined`. |
| `selector`       | `string` | A CSS selector for the elements to count. |
| `attributeName`  | `string` | The attribute to compare. |
| `attributeValue` | `string` | The value to find. |

##### 🛠️ findFirstFocusable()

Finds and returns the first focusable element within a given area.
This is useful for moving focus into a dialog or form when it opens.
Returns `null` if no focusable element is found.

```ts
import { nextTick } from 'vue';
import { findFirstFocusable } from '@digitalwalletcorp/vue-core';

const form = ref<HTMLElement>();

const openForm = async () => {
  isFormOpen.value = true;
  await nextTick();
  findFirstFocusable(form.value)?.focus();
};
```

These elements are returned:

* `button`, `input`, `textarea` and `select`
* `a` with an `href` attribute
* Elements with `tabindex`, except `tabindex="-1"`
* Elements with `contenteditable`, except `contenteditable="false"`

These elements are skipped:

* Elements that are `disabled`, or inside a `disabled` `fieldset`
* Elements inside or with `aria-disabled="true"`
* Fields that are `readonly`, and `input type="hidden"`
* Elements that are not visible

##### 🛠️ getComponentTrace()

Traces the component hierarchy upwards from a given component instance, and returns the component and its parents in that order.
This is useful for logging and debugging, for example within Vue's global error handler.

```ts
import { getComponentTrace } from '@digitalwalletcorp/vue-core';

app.config.errorHandler = (err, instance, info) => {
  logger.error({
    error: err,
    info,
    components: getComponentTrace(instance)
  });
};
```

Each item has these properties:

| Property   | Type       | Description |
| ---------- | ---------- | ----------- |
| `name`     | `string \| undefined` | The name of the component. Components in `.vue` files get their name from the file name. |
| `file`     | `string \| undefined` | The path of the `.vue` file. Only in development builds. |
| `propKeys` | `string[]` | The names of the props the component received. |
