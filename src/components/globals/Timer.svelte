<script lang="ts">
  /**
   * Large clock readout. Pass `seconds` (formatted to H:MM:SS here) or a preformatted `value`.
   * The seconds group is rendered smaller and muted, so hours:minutes read first.
   */
  type Props = {
    seconds?: number;
    value?: string;
    caption?: string;
    captionPosition?: "above" | "below";
    captionTone?: "auto" | "muted";
    /** Third line, smaller (e.g. "Session paused at 3:42:17"). */
    meta?: string;
    tone?: "default" | "active" | "break" | "overtime" | "paused";
    size?: "md" | "lg" | "xl";
    align?: "center" | "start";
    class?: string;
  };
  let {
    seconds,
    value,
    caption,
    captionPosition = "below",
    captionTone = "auto",
    meta,
    tone = "default",
    size = "lg",
    align = "center",
    class: className = "",
  }: Props = $props();

  const parts = $derived.by(() => {
    if (value !== undefined) {
      const m = value.match(/^(.*?)(:\d{2})$/);
      return m
        ? { main: m[1], secs: m[2], sign: "" }
        : { main: value, secs: "", sign: "" };
    }
    const s = Math.abs(Math.trunc(seconds ?? 0));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return {
      main: `${h}:${String(m).padStart(2, "0")}`,
      secs: `:${String(sec).padStart(2, "0")}`,
      sign: (seconds ?? 0) < 0 ? "+" : "",
    };
  });
</script>

<div
  class="timer {tone} {size} {align} {className}"
  role="timer"
  aria-live="off"
>
  {#if caption && captionPosition === "above"}<div
      class="caption"
      class:muted={captionTone === "muted"}
    >
      {caption}
    </div>{/if}
  <div class="readout">
    {#if parts.sign}<span class="sign">{parts.sign}</span>{/if}<span
      class="main"
    >
      {parts.main}
    </span><span class="secs">{parts.secs}</span>
  </div>
  {#if caption && captionPosition === "below"}<div
      class="caption"
      class:muted={captionTone === "muted"}
    >
      {caption}
    </div>{/if}
  {#if meta}<div class="meta">{meta}</div>{/if}
</div>

<style>
  .timer {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
  }
  .center {
    align-items: center;
    text-align: center;
  }
  .start {
    align-items: flex-start;
  }
  .readout {
    display: flex;
    align-items: baseline;
    font-family: var(--font-heading);
    font-weight: var(--font-weight-light);
    font-variant-numeric: tabular-nums;
    letter-spacing: -0.02em;
    line-height: 1;
    color: var(--color-text);
  }
  .md .readout {
    font-size: var(--text-2xl);
    font-weight: var(--font-weight-regular);
  }
  .lg .readout {
    font-size: 3.25rem;
  }
  .xl .readout {
    font-size: 4.5rem;
  }
  .secs,
  .sign {
    font-size: 0.5em;
    color: var(--color-text-subtle);
    font-weight: var(--font-weight-regular);
    letter-spacing: 0;
    margin-left: 0.08em;
  }
  .sign {
    margin: 0 0.1em 0 0;
  }
  .caption {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    font-size: var(--text-2xs);
    font-weight: var(--font-weight-medium);
    color: var(--color-text-muted);
  }
  .meta {
    font-size: var(--text-3xs);
    color: var(--color-text-subtle);
    font-variant-numeric: tabular-nums;
  }

  .active .caption {
    color: var(--color-success-text);
  }
  .break .readout,
  .break .caption {
    color: var(--color-warning-text);
  }
  .break .secs {
    color: var(--color-warning-text);
    opacity: 0.6;
  }
  .overtime .readout,
  .overtime .caption {
    color: var(--color-danger-text);
  }
  .overtime .secs,
  .overtime .sign {
    color: var(--color-danger-text);
    opacity: 0.7;
  }
  .paused .readout {
    color: var(--color-text-subtle);
  }
  .caption.muted {
    color: var(--color-text-muted);
  }
</style>
