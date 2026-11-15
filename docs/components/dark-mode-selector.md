#### DarkModeSelector

A switch that toggles between light and dark mode. It sets the `light` or `dark` class on the `<html>` element and saves the choice in `localStorage`.

```vue
<template>
  <header>
    <DarkModeSelector />
  </header>
</template>
```

How the mode is decided:

1. The value saved in `localStorage` (`light` or `dark`), if any.
2. Otherwise, the OS setting (`prefers-color-scheme`).

Switching the OS setting applies the new mode and saves it. Changing the mode automatically syncs across all open tabs and windows of the same site in real time.

To make the rest of your page follow the switch, map the class to the CSS `color-scheme` property in your global CSS. Components in this library use `light-dark()`, so they switch with it.

```css
html.light { color-scheme: light; }
html.dark { color-scheme: dark; }
```

> 💡 **Usage Notes**
> * Attributes such as `class`, `style`, `title`, and `disabled` are passed directly through to the `<button>` element.

##### ⚡️ Avoiding a flash of the wrong theme

The page is in the light state until the component is mounted. With server-side rendering, this can appear as a brief flash of the light theme before the saved mode is applied.

To prevent this, add the following inline script to the `<head>` of your HTML. It applies the saved mode to the `<html>` element before the page is rendered.

```html
<script>
(function () {
  try {
    // Use the same key as the `storageKey` prop.
    var saved = localStorage.getItem('dwui-color-scheme');
    var dark = saved === 'dark' || (!saved && matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.classList.add(dark ? 'dark' : 'light');
  } catch (e) {}
})();
</script>
```

##### 🔧 Props

| Prop         | Type     | Default               | Description |
| ------------ | -------- | --------------------- | ----------- |
| `storageKey` | `string` | `'dwui-color-scheme'` | The `localStorage` key that holds the chosen mode. |
| `label`      | `LabelText` | `'Dark mode'`      | The accessible name of the switch. Translated by `dwui.dark-mode-selector.dark-mode`. |

##### 📤 Events

| Event         | Payload             | Description |
| ------------- | ------------------- | ----------- |
| `emit:change` | `'light' \| 'dark'` | Emitted with the mode decided on mount, and again whenever the mode changes. |

##### 🧩 Slots

| Slot         | Description |
| ------------ | ----------- |
| `icon-light` | Replaces the icon shown in light mode. Defaults to `SvgHighBrightness` from `@digitalwalletcorp/vue-svg-icons`. |
| `icon-dark`  | Replaces the icon shown in dark mode. Defaults to `SvgMoonPhases` from `@digitalwalletcorp/vue-svg-icons`. |

##### 🎨 Styling

The root `<button>` has the `dwui-dark-mode-selector` class and `role="switch"`. Its `aria-checked` attribute is `true` in dark mode.

| CSS variable        | Default     | Description |
| ------------------- | ----------- | ----------- |
| `--dwui-background-dark-mode-selector`         | `azure`                                                            | Background of the track in light mode. |
| `--dwui-background-dark-mode-selector-checked` | `darkslategray`                                                    | Background of the track in dark mode. |
| `--dwui-background-dark-mode-selector-handle`  | `linear-gradient(0.25turn, #888484 0%, #b4abab 50%, #888484 100%)` | Background of the handle. |
| `--dwui-outline-width-focus-ring`              | `2px`                                                              | Width of the focus ring. |
| `--dwui-outline-color-focus-ring`              | `Highlight`                                                        | Color of the focus ring. |
| `--dwui-outline-offset-focus-ring`             | `2px`                                                              | Offset of the focus ring. |
