# Vue Core

Basic UI components for Vue 3.

#### ✨ Features

* **Tree-shaking**: Only import what you use. Importing a single component won't bundle the rest of the library.
* **Easy overrides**: Default styles use zero specificity (`:where()`), so your own CSS always wins.

#### 📦 Installation

```bash
npm install @digitalwalletcorp/vue-core @digitalwalletcorp/vue-svg-icons
# or
yarn add @digitalwalletcorp/vue-core @digitalwalletcorp/vue-svg-icons
```

> ##### ⚠️ Requirements
>
> * **Vue 3.5.29+**: Props are typed with Vue's `ClassValue`, which is exported since Vue 3.5.29.
> * **@digitalwalletcorp/vue-svg-icons 1.15.3+**: Used for the icons in components.

#### 📖 Usage

There are three ways to use the components.

|     | When to use | Bundled components |
| --- | ----------- | ------------------ |
| [Import individually](#1-import-components-individually)                          | When you want to minimize bundle size or prefer explicit imports      | Only the components you import |
| [Register all components globally (Vue)](#2-register-all-components-globally-vue) | When you want to use components without importing them in each file  | All components              |
| [Register components globally (Nuxt)](#3-register-components-globally-nuxt)       | When you want to use components globally in a Nuxt project            | Only the components you use |

##### 1. Import components individually

```vue
<script setup lang="ts">
import { CopyButton } from '@digitalwalletcorp/vue-core';
</script>

<template>
  <CopyButton value="Order #12345" />
</template>
```

##### 2. Register all components globally (Vue)

```ts
// main.ts
import { createApp } from 'vue';
import { registerComponents } from '@digitalwalletcorp/vue-core/register';
import App from './App.vue';

const app = createApp(App);
registerComponents(app);
app.mount('#app');
```

##### 3. Register components globally (Nuxt)

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ['@digitalwalletcorp/vue-core/nuxt']
});
```

##### 🔤 Types

The props, events and slots of each component are exported as types named `<Component>Props`, `<Component>Emits` and `<Component>Slots`, such as `ModalDialogProps` and `ModalDialogEmits`.
Use them when you wrap a component in your own component.

```vue
<script setup lang="ts">
import { ModalDialog } from '@digitalwalletcorp/vue-core';
import type { ModalDialogProps } from '@digitalwalletcorp/vue-core';

const props = defineProps<ModalDialogProps>();
</script>

<template>
  <ModalDialog v-bind="props" class="app-dialog" />
</template>
```

##### 📐 Stylesheet

Import the stylesheets to ensure default alignment and icon styles.

* **Vue:** Import in your entry file.

```ts
// main.ts
import '@digitalwalletcorp/vue-core/style.css';
import '@digitalwalletcorp/vue-svg-icons/style.css'; // Required for components using icons from vue-svg-icons
```

* **Nuxt:** Add to your config array.

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  css: [
    '@digitalwalletcorp/vue-core/style.css',
    '@digitalwalletcorp/vue-svg-icons/style.css' // Required for components using icons from vue-svg-icons
  ]
});
```

> **💡 Icon Styles**
>
> Components such as `AccordionFieldset` rely on [@digitalwalletcorp/vue-svg-icons](https://www.npmjs.com/package/@digitalwalletcorp/vue-svg-icons). Importing its stylesheet ensures icons align properly with text.

##### 📏 Sizes

The spaces around the texts, such as paddings, gaps, and margins, are set in `em`, so that they follow the font size of your application.
The defaults are the `em` values that give the pixel sizes below at a font size of `12px`.
Line elements (borders, outlines, shadows) and non-text component sizes are set in `px`.

| px | em |
| -- | ------ |
| 2  | 0.17   |
| 3  | 0.25   |
| 4  | 0.33   |
| 5  | 0.4    |
| 6  | 0.5    |
| 8  | 0.67   |
| 10 | 0.83   |
| 12 | 1      |
| 14 | 1.17   |
| 16 | 1.33   |
| 18 | 1.5    |
| 20 | 1.67   |
| 22 | 1.83   |
| 28 | 2.33   |
| 30 | 2.5    |

##### 🗂️ Stacking Order

The components that are shown above the page use the layers below.
Give your own elements a `z-index` that fits between these layers.

| Layer | Components | `z-index` |
| ----- | ---------- | --------- |
| Top layer of the browser | `ScreenLoading`, `ModalDialog`, `HelpPopper`, `WarningPopper`, `HelpButton` | None. Always above every `z-index`. |
| Snackbars | Snackbars | `7000` (`--dwui-z-index-snackbar`) |
| Windows | `OverlayBox`, `FloatingComponent` | `5000` plus the number of open windows (`--dwui-z-index-overlay-box`, `--dwui-z-index-floating-component`) |

##### ⚙️ Adapting to your application

**🎨 Dark Mode & Theme Support**

Components automatically adapt to your application's color-scheme (supporting both light and dark modes natively).

- **Follow OS Setting:** Add `:root { color-scheme: light dark; }` to your global CSS.
- **Custom Theme Switching:** Change the CSS `color-scheme` property on `:root` or a parent container (e.g., `color-scheme: dark`). The components will switch automatically.
- **No Theme Switching:** Add `:root { color-scheme: light; }` to your global CSS, and the components are displayed in light mode.

> ⚠️ **Declare `color-scheme` even if you don't switch themes**
> This library uses the CSS `light-dark()` function for theming. Some build tools, when optimizing for older browsers, require a `color-scheme` declaration to correctly process these styles. Without it, default styles (like backgrounds and borders) may be missing in the production build, even if they appear correctly on the development server. To prevent this, please declare `color-scheme` in your global CSS.

**🛠️ Customizing Styles (`--dwui-*` Variables)**

Default styles use CSS variables (`--dwui-*`) and zero-specificity selectors (`:where()`), making them easy to override. The variables of each component are listed in its document. [docs/dwui-variables.css](https://github.com/digitalwalletcorp/vue-core/blob/main/docs/dwui-variables.css) lists all of them with their default values, grouped by the component they apply to. Copy the lines you want to change into your own `dwui-variables.css`.

The following default styles do not use `:where()`. To override them, use a CSS rule with higher specificity.

| Component | Style | Reason |
| --------- | ----- | ------ |
| [`ScreenLoading`](https://github.com/digitalwalletcorp/vue-core/blob/main/docs/components/screen-loading.md) | `outline` on focus | The loading does not accept user interaction, so it does not show a focus ring. |

We recommend creating a `dwui-variables.css` file to map your application's design tokens to the library's `--dwui-*` variables, and importing it after the library stylesheet. If you use both `vue-forms` and `vue-core`, you can use a single `dwui-variables.css` file for both libraries, as they share common variables like those for focus rings.

```css
/* dwui-variables.css */
:root {
  --dwui-background-tab-header: var(--app-tab-header-background);
  --dwui-color-text-tab-header: var(--app-tab-header-text);
  --dwui-background-tab-header-selected: var(--app-tab-header-selected-background);
  --dwui-color-text-tab-header-selected: var(--app-tab-header-selected-text);
}
```

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  css: [
    '@digitalwalletcorp/vue-core/style.css',
    '@digitalwalletcorp/vue-svg-icons/style.css',
    '@/assets/css/default.css', // your global CSS
    '@/assets/css/dwui-variables.css'
  ]
});
```

**🧭 Application-wide Options (`VueCore`)**

Settings that are the same on every page, such as the texts of `DataTable` or the timezone of the time on snackbars, can be set once for the whole application instead of being passed to each component.
Install the `VueCore` plugin with `app.use` and pass the options to it.
A prop wins over the application-wide value, and without either, the default of the library is used.

```ts
// Vue: main.ts
import { VueCore } from '@digitalwalletcorp/vue-core';

app.use(VueCore, {
  dataTable: {
    labels: { totalCount: 'Total', totalUnit: 'records', noData: 'No data' },
    sortMode: 'page'
  }
});
```

```ts
// Nuxt: plugins/vue-core.ts
import { VueCore } from '@digitalwalletcorp/vue-core';

export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.vueApp.use(VueCore, {
    dataTable: {
      labels: { totalCount: 'Total', totalUnit: 'records', noData: 'No data' },
      sortMode: 'page'
    },
    snackbar: {
      // The timezone the user selected. A ref or a function is read each time a snackbar is shown.
      timezone: () => userSession.timezone
    }
  });
});
```

| Property    | Type               | Description |
| ----------- | ------------------ | ----------- |
| `translate` | `VueCoreTranslate` | Translates the texts with your own function instead of vue-i18n. See **Translation** below. |
| `dataTable` | `DataTableOptions` | Sets default props for [`DataTable`](https://github.com/digitalwalletcorp/vue-core/blob/main/docs/components/data-table.md) components across the application. For example, you can configure default labels or sort behavior. |
| `snackbar`  | `SnackbarOptions`  | Sets the default `timezone` of the time shown on snackbars, as a string, a ref, or a function that returns it. It applies to the snackbars shown with [`useSnackbar()`](https://github.com/digitalwalletcorp/vue-core/blob/main/docs/components/snackbar.md) and to `CopyButton`. |
| `csv`       | `CsvOptions`       | Sets the defaults of the CSV download of `DataTable`, such as the delimiter, the encoding and the text of the confirmation dialog. It applies to the functions returned by [`useDataTableDownload()`](https://github.com/digitalwalletcorp/vue-core/blob/main/docs/components/data-table.md). |

Installing `VueCore` also connects the dialogs, windows and snackbars shown from code to your app, so plugins and `provide`d values such as i18n or a store work inside them.
Install it without options if you only need this.

To set the options for only a part of the application, `provide` them with `vueCoreOptionsKey` in a component above the components.

**🌐 Translation**

This library works with [vue-i18n](https://vue-i18n.intlify.dev/) (in Composition API mode) for automatic translation, without depending on it.

When your app uses vue-i18n, you can pass translation keys directly as strings to any prop or option that accepts `LabelText`, such as `title` and `label`.
The library translates them, and the texts follow a change of the language.
See [Label Helpers](https://github.com/digitalwalletcorp/vue-core/blob/main/docs/helpers/label.md) for the forms of a text.

```ts
// 'message.saved' and 'title.member' are translated automatically.
showSnackbar('message.saved', { title: 'title.member' });
```

The texts of the components, such as the buttons of a dialog, are English by default and are translated by the keys below.
`vueCoreMessages` holds the keys with the English texts.
Spread it into your messages, and translate the texts in the other locales.

```ts
import { createI18n } from 'vue-i18n';
import { vueCoreMessages } from '@digitalwalletcorp/vue-core';

const i18n = createI18n({
  legacy: false,
  locale: 'en',
  messages: {
    en: { ...vueCoreMessages },
    ja: {
      'dwui.modal-dialog.yes': 'はい',
      'dwui.modal-dialog.no': 'いいえ'
    }
  }
});
```

A text set where the component is used wins, then the application-wide options of `VueCore`, then the translation, and then the English text.

To translate with another i18n library, pass `translate` to `VueCore`.
It receives a key and the values to put into the message, and returns the key as it is when it has no message for the key.

```ts
app.use(VueCore, {
  translate: (key, params) => myI18n.has(key) ? myI18n.translate(key, params) : key
});
```

| Key                                    | English |
| -------------------------------------- | ------- |
| `dwui.modal-dialog.ok`                 | `OK` |
| `dwui.modal-dialog.yes`                | `YES` |
| `dwui.modal-dialog.no`                 | `NO` |
| `dwui.modal-dialog.cancel`             | `CANCEL` |
| `dwui.overlay-box.close`               | `Close` |
| `dwui.floating-component.close`        | `Close` |
| `dwui.floating-component.copy`         | `Copy` |
| `dwui.floating-component.copied`       | `Copied` |
| `dwui.snackbar.clear-all`              | `Clear all` |
| `dwui.copy-button.copy`                | `Copy` |
| `dwui.help-popper.help`                | `Help` |
| `dwui.help-button.help`                | `Help` |
| `dwui.warning-popper.warning`          | `Warning` |
| `dwui.dark-mode-selector.dark-mode`    | `Dark mode` |
| `dwui.data-table.total-count`          | `Total` |
| `dwui.data-table.total-unit`           | (empty) |
| `dwui.data-table.limit`                | `Rows per page` |
| `dwui.data-table.no-data`              | `No data found` |
| `dwui.data-table.page-number`          | `Page` |
| `dwui.data-table.download-page`        | `Download this page` |
| `dwui.data-table.download-all`         | `Download all` |
| `dwui.data-table.first-page`           | `First page` |
| `dwui.data-table.previous-page`        | `Previous page` |
| `dwui.data-table.previous-pages`       | `Previous pages` |
| `dwui.data-table.next-pages`           | `Next pages` |
| `dwui.data-table.next-page`            | `Next page` |
| `dwui.data-table.last-page`            | `Last page` |
| `dwui.data-table.confirm-download-all` | `This may take a while. Do you want to continue?` |
| `dwui.data-table.downloading-all`      | `Downloading all data. Please wait a moment.` |
| `dwui.data-table.download`             | `Download` |
| `dwui.data-table.headers-required`     | `This feature is not supported because no headers are specified. This may be a configuration mistake, so please check the settings.` |

#### 🛠️ Helper Functions

Dialogs, snackbars and floating windows are shown from code, so you can call them from a click handler or a store action without placing a component in the template.

```ts
import { showConfirmationDialog, showSnackbar } from '@digitalwalletcorp/vue-core';

const onClickDelete = async () => {
  const result = await showConfirmationDialog('Do you want to delete this item?', { title: 'Delete item' });
  if (result === 'yes') {
    await deleteItem();
    showSnackbar('The item has been deleted.', { duration: 5000 });
  }
};
```

| Function | Description |
| -------- | ----------- |
| [`showInformationDialog()` / `showConfirmationDialog()` / `showWarningDialog()` / `showErrorDialog()` / `showModalDialog()`](https://github.com/digitalwalletcorp/vue-core/blob/main/docs/components/modal-dialog.md) | Shows a modal dialog with a message and returns the button the user chose. |
| [`showSnackbar()` / `closeAllSnackbars()` / `useSnackbar()`](https://github.com/digitalwalletcorp/vue-core/blob/main/docs/components/snackbar.md) | Shows a short message at an edge of the screen. |
| [`showOverlayBox()` / `closeAllOverlayBoxes()` / `useOverlayBox()`](https://github.com/digitalwalletcorp/vue-core/blob/main/docs/components/overlay-box.md) | Shows a component in an `OverlayBox` and returns a handle to close it. |
| [`showFloatingComponent()` / `showFloatingMessage()` / `closeAllFloatingComponents()` / `useFloatingComponent()`](https://github.com/digitalwalletcorp/vue-core/blob/main/docs/components/floating-component.md) | Shows a component or a message in a window that floats over the page without a backdrop. |
| [`showScreenLoading()`](https://github.com/digitalwalletcorp/vue-core/blob/main/docs/components/screen-loading.md) | Covers the whole screen with a spinner until the returned handle is closed. |
| [`downloadDataTablePage()` / `downloadDataTableAll()` / `dataTableToCsv()` / `useDataTableDownload()`](https://github.com/digitalwalletcorp/vue-core/blob/main/docs/components/data-table.md) | Saves the rows of a `DataTable` as a CSV file. |
| [`headersToCsvColumns()` / `rowToCsvColumns()`](https://github.com/digitalwalletcorp/vue-core/blob/main/docs/components/data-table.md) | Converts `DataTable` headers and rows into CSV columns. |
| [`saveFile()`](https://github.com/digitalwalletcorp/vue-core/blob/main/docs/helpers/file.md) | Saves a `Blob`, an `ArrayBuffer` or a data URL as a file through the download of the browser. |
| [`resolveLabel()`](https://github.com/digitalwalletcorp/vue-core/blob/main/docs/helpers/label.md) | Resolves a `LabelText` into a string. |

Functions that help you implement components, such as waiting for an element to appear or finding the first field to focus, are listed in [Component Helpers](https://github.com/digitalwalletcorp/vue-core/blob/main/docs/helpers/component.md).

Many components and helper functions accept texts as `LabelText`.
It can be a `string`, which is translated when it is a translation key of your app, a `{ code, bind }` object for a translation with parameters, or a function.
This allows texts to follow language changes automatically.
See [Label Helpers](https://github.com/digitalwalletcorp/vue-core/blob/main/docs/helpers/label.md) for more details.

#### 🧰 Components

| Component | Description |
| --------- | ----------- |
| [`AccordionFieldset`](https://github.com/digitalwalletcorp/vue-core/blob/main/docs/components/accordion-fieldset.md) | A fieldset whose contents can be collapsed and expanded from the legend. |
| [`AccordionSection`](https://github.com/digitalwalletcorp/vue-core/blob/main/docs/components/accordion-section.md) | An area whose contents can be collapsed and expanded with a toggle button below them. |
| [`CopyButton`](https://github.com/digitalwalletcorp/vue-core/blob/main/docs/components/copy-button.md) | A button that copies a value to the clipboard. |
| [`DarkModeSelector`](https://github.com/digitalwalletcorp/vue-core/blob/main/docs/components/dark-mode-selector.md) | A switch that toggles between light and dark mode and remembers the choice. |
| [`DataTable`](https://github.com/digitalwalletcorp/vue-core/blob/main/docs/components/data-table.md) | A table for a list of records, with sortable and resizable headers, row selection, and paging controls. |
| [`DiffText`](https://github.com/digitalwalletcorp/vue-core/blob/main/docs/components/diff-text.md) | Compares two strings character by character and shows the added, removed and unchanged characters in different colors. |
| [`HelpButton`](https://github.com/digitalwalletcorp/vue-core/blob/main/docs/components/help-button.md) | A question-mark button that shows its contents in a popover next to the button. |
| [`HelpPopper`](https://github.com/digitalwalletcorp/vue-core/blob/main/docs/components/help-popper.md) | A question-mark icon that shows its contents in a tooltip while hovered or focused. |
| [`HighlightText`](https://github.com/digitalwalletcorp/vue-core/blob/main/docs/components/highlight-text.md) | Shows a text with every part that matches a word highlighted. |
| [`HourglassLoading`](https://github.com/digitalwalletcorp/vue-core/blob/main/docs/components/hourglass-loading.md) | Shows an hourglass in place of a value while it is loading. |
| [`IntersectionLazyComponent`](https://github.com/digitalwalletcorp/vue-core/blob/main/docs/components/intersection-lazy-component.md) | Renders its contents only once it scrolls into view. |
| [`LabelIcon`](https://github.com/digitalwalletcorp/vue-core/blob/main/docs/components/label-icon.md) | Displays an icon and a text label side by side. |
| [`LabelButton`](https://github.com/digitalwalletcorp/vue-core/blob/main/docs/components/label-button.md) | Renders a button containing an icon and a text label. |
| [`ModalDialog`](https://github.com/digitalwalletcorp/vue-core/blob/main/docs/components/modal-dialog.md) | A dialog that shows a message and asks the user to answer with its buttons. |
| [`OverlayBox`](https://github.com/digitalwalletcorp/vue-core/blob/main/docs/components/overlay-box.md) | A window shown over a dimmed backdrop that covers the whole page, with a title and a close button. |
| [`PageSection`](https://github.com/digitalwalletcorp/vue-core/blob/main/docs/components/page-section.md) | A section of a page with a heading. |
| [`PageTitle`](https://github.com/digitalwalletcorp/vue-core/blob/main/docs/components/page-title.md) | The title bar of a page, with the contents of the default slot on its right side. |
| [`ScreenLoading`](https://github.com/digitalwalletcorp/vue-core/blob/main/docs/components/screen-loading.md) | Covers the whole screen with a dimmed backdrop and shows a spinner. |
| [`TabGroup` / `TabContent`](https://github.com/digitalwalletcorp/vue-core/blob/main/docs/components/tab-group.md) | Switches between contents with tab headers. |
| [`WarningPopper`](https://github.com/digitalwalletcorp/vue-core/blob/main/docs/components/warning-popper.md) | A warning icon that shows its contents in a tooltip while hovered or focused. |

#### 📜 License

This project is licensed under the MIT License. See the [LICENSE](https://opensource.org/licenses/MIT) file for details.
