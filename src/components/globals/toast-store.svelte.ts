/**
 * Global toast queue. Render <Toaster /> once near the app root, then call:
 *   toast("Saved")
 *   toast.danger("Couldn't reach PocketBase", { title: "Sync failed" })
 */
export type ToastTone = "neutral" | "success" | "warning" | "danger";
export type ToastItem = { id: number; tone: ToastTone; title?: string; message: string; duration: number };
type Options = { title?: string; duration?: number };

let nextId = 1;
const state = $state<{ items: ToastItem[] }>({ items: [] });

function push(tone: ToastTone, message: string, opts: Options = {}): number {
  const id = nextId++;
  const duration = opts.duration ?? (tone === "danger" ? 7000 : 4000);
  state.items = [...state.items.slice(-3), { id, tone, message, title: opts.title, duration }];
  if (duration > 0) setTimeout(() => dismiss(id), duration);
  return id;
}

export function dismiss(id: number) {
  state.items = state.items.filter((t) => t.id !== id);
}

export const toasts = {
  get items() {
    return state.items;
  },
  dismiss,
};

export const toast = Object.assign((message: string, opts?: Options) => push("neutral", message, opts), {
  success: (message: string, opts?: Options) => push("success", message, opts),
  warning: (message: string, opts?: Options) => push("warning", message, opts),
  danger: (message: string, opts?: Options) => push("danger", message, opts),
});
