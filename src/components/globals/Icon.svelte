<script lang="ts">
  import { ICONS, type IconName } from "./icons";

  type Props = {
    name: IconName;
    /** px number, or a token like "var(--icon-sm)". Defaults to 1em so it scales with text. */
    size?: number | string;
    strokeWidth?: number;
    /** Accessible label. Omit for decorative icons (the default). */
    label?: string;
    class?: string;
  };
  let { name, size = "1em", strokeWidth = 1.75, label, class: className = "" }: Props = $props();
  const dim = $derived(typeof size === "number" ? `${size}px` : size);
</script>

<svg
  class="icon {className}"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width={strokeWidth}
  stroke-linecap="round"
  stroke-linejoin="round"
  style:width={dim}
  style:height={dim}
  role={label ? "img" : undefined}
  aria-label={label}
  aria-hidden={label ? undefined : "true"}
>
  {@html ICONS[name]}
</svg>

<style>
  .icon { flex-shrink: 0; display: inline-block; vertical-align: middle; }
</style>
