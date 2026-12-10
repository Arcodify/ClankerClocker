<script lang="ts">
  type Props = { size?: "sm" | "md" | "lg"; label?: string; class?: string };
  let { size = "md", label = "Loading", class: className = "" }: Props = $props();
</script>

<span class="spinner {size} {className}" role="status" aria-label={label}></span>

<style>
  .spinner {
    display: inline-block; flex-shrink: 0; border-radius: 50%;
    border: 2px solid currentColor; border-right-color: transparent; opacity: 0.85;
    animation: cc-spin 0.7s linear infinite;
  }
  .sm { width: 14px; height: 14px; }
  .md { width: 18px; height: 18px; }
  .lg { width: 28px; height: 28px; border-width: 2.5px; }
</style>
