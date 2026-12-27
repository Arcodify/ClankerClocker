<script lang="ts">
  import Select from "./Select.svelte";
  import TextField from "./TextField.svelte";
  import { RANGE_PRESETS, presetRange, type RangePreset } from "./date-range";

  type Props = {
    preset: RangePreset;
    from: string;
    to: string;
    today: string;
    /** Latest selectable date; preset ranges are cut off there. */
    max?: string;
    /** Offers "All time" (no date bound). */
    allowAll?: boolean;
    /** A preset other than Custom was picked and `from`/`to` are set. */
    onpick?: () => void;
  };
  let { preset = $bindable(), from = $bindable(), to = $bindable(), today, max, allowAll = false, onpick }: Props = $props();

  const options = $derived<{ value: RangePreset; label: string }[]>([
    ...(allowAll ? [{ value: "all" as const, label: "All time" }] : []),
    ...RANGE_PRESETS,
  ]);
  const clamp = (date: string) => (max && date > max ? max : date);

  // Custom keeps the dates already in force, as a starting point to edit.
  function pick(value: RangePreset) {
    preset = value;
    if (value === "custom") return;
    if (value === "all") from = to = "";
    else {
      const range = presetRange(value, today);
      from = clamp(range.from);
      to = clamp(range.to);
    }
    onpick?.();
  }
</script>

<Select size="sm" label="Date range" {options} value={preset} onchange={(e) => pick(e.currentTarget.value as RangePreset)} />
{#if preset === "custom"}
  <TextField type="date" size="sm" label="Start date" bind:value={from} {max} />
  <TextField type="date" size="sm" label="End date" bind:value={to} {max} />
{/if}
