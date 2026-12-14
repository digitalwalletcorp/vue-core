#### IntersectionLazyComponent

A performance optimization component that delays rendering its contents until they scroll into view using `IntersectionObserver`.
Once rendered, the contents remain in the DOM even if scrolled out of view again. Ideal for lazy-loading images, heavy charts, iframe embeds, or long list items.

```vue
<template>
  <div class="image-grid">
    <IntersectionLazyComponent
      :key="item.id"
      root-margin="200px"
      v-for="item in items"
    >
      <img :src="item.imageUrl" alt="" width="200" height="200">
      <!-- Placeholder prevents Cumulative Layout Shift (CLS) before loading -->
      <template #placeholder>
        <div class="skeleton-loader" style="width: 200px; height: 200px;" />
      </template>
    </IntersectionLazyComponent>
  </div>
</template>
```

> 💡 **Usage Notes**
> * The root element is a `<div>`. Non-prop attributes such as `class` and `style` are applied to it.
> * Before the contents are rendered, the element is empty and has no height unless you provide a `placeholder` slot or a `min-height`. Setting this avoids layout shifts (CLS) while scrolling.
> * Nothing is rendered on the server. The contents appear on the client once the element scrolls into view.

##### 🔧 Props

| Prop         | Type                 | Default  | Description |
| ------------ | -------------------- | -------- | ----------- |
| `root`       | `Element \| null`    | viewport | The scrollable element whose bounds are used to decide whether the contents are in view. |
| `rootMargin` | `string`             |          | Grows or shrinks the bounds, in the same syntax as the CSS `margin` property. For example, `200px` starts rendering 200px before the element comes into view. |
| `threshold`  | `number \| number[]` | `0`      | How much of the element must be in view (`0` to `1`) before the contents are rendered. `0` means any part of it. |

```vue
<template>
  <!-- Start loading the image 200px before it comes into view -->
  <IntersectionLazyComponent root-margin="200px">
    <img :src="item.imageUrl">
  </IntersectionLazyComponent>

  <!-- Inside a scrollable container, pass it as root so that rootMargin applies to its bounds -->
  <div ref="refScroller" style="height: 400px; overflow: auto;">
    <IntersectionLazyComponent
      v-for="item in items"
      :key="item.id"
      :root="refScroller"
      root-margin="200px"
    >
      <img :src="item.imageUrl">
    </IntersectionLazyComponent>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';

const refScroller = ref<HTMLElement>();
</script>
```

##### 📤 Events

| Event          | Payload | Description |
| -------------- | ------- | ----------- |
| `emit:visible` | -       | Emitted once when the contents are rendered. Use it to start fetching data for the contents (lazy fetching). |

##### 🧩 Slots

| Slot          | Description |
| ------------- | ----------- |
| `default`     | The contents rendered once the element comes into view. |
| `placeholder` | Shown until then. Give it the same height as the contents to keep the layout stable. |

```vue
<template>
  <IntersectionLazyComponent>
    <img :src="item.imageUrl" width="120" height="120">
    <template #placeholder>
      <div style="width: 120px; height: 120px;"></div>
    </template>
  </IntersectionLazyComponent>
</template>
```

##### 🎨 Styling

The root `<div>` has the `dwui-intersection-lazy-component` class. It has no styles of its own.

```css
/* Example: Alternatively, set a minimum height if you do not use the placeholder slot */
.dwui-intersection-lazy-component {
  min-height: 200px;
}
```
