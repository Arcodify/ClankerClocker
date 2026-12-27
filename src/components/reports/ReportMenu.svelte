<script lang="ts" generics="V extends string">
  import { Button, Menu, type MenuItem } from "../globals/index.ts";

  type Props = { options: { id: V; label: string }[]; value: V; onchange: (id: V) => void };
  let { options, value, onchange }: Props = $props();

  const items = $derived<MenuItem[]>(
    options.map((o) => ({ label: o.label, icon: o.id === value ? "check" : undefined, onselect: () => onchange(o.id) })),
  );
</script>

<Menu {items} align="end">
  {#snippet trigger(props)}
    <Button {...props} size="sm" variant="secondary" iconEnd="chevron-down">
      {options.find((o) => o.id === value)?.label}
    </Button>
  {/snippet}
</Menu>
