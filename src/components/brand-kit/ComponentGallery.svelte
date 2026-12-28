<script lang="ts">
  /**
   * Gallery of the real design-system components in src/components/globals/.
   * Each entry: live demo + spec (file, key props, which legacy markup it replaces).
   * "Compositions" at the bottom shows refreshed screens assembled only from these parts.
   */
  import {
    Avatar, AvatarStack, Badge, Banner, BarList, Button, Card, Checkbox, Chip, Count, DataTable, Dialog,
    EmptyState, GroupHeader, Icon, IconButton, Kbd, LinkButton, ListRow, MemberCard, MetaRow, Menu, Calendar, DateRangeFields, FilterPopover, presetLabel, type RangePreset,
    Page, PageFooter, PageHeader, PageShell, Pagination, PriorityIcon, ProgressBar, PropertyList, QuickAdd, SearchInput, SegmentedControl,
    Select, SettingRow, ShortcutHints, Spinner, Stat, StatGroup, StatusDot, Switch, Tabs, TaskBar, TextField,
    Textarea, Timer, Toast, Toaster, TreeItem, TreeSection, toast, ICONS, type IconName, type MenuItem,
  } from "../globals";

  type Spec = { name: string; file: string; props: string; replaces: string };
  const S: Record<string, Spec> = {
    Button: { name: "Button", file: "Button.svelte", props: "variant: primary | secondary | soft | success-outline | ghost | danger | warning · size: sm | md | lg · icon · iconEnd · loading · block · + all <button> attrs", replaces: ".btn-in .btn-out .btn-break .btn-resume .btn-save .btn-end .btn-tasks .btn-integrations .csv-btn .dlg-btn .add .clear" },
    IconButton: { name: "IconButton", file: "IconButton.svelte", props: "icon · label (required: aria-label + tooltip) · size: sm | md | lg · variant: ghost | secondary | success-outline | danger · active · indicator", replaces: ".icon-btn .icon .ext .close .update-btn" },
    LinkButton: { name: "LinkButton", file: "LinkButton.svelte", props: "tone: primary | muted | inherit · strong · icon · iconEnd", replaces: ".warn-link .link .back-btn" },
    TextField: { name: "TextField + Field", file: "TextField.svelte · Field.svelte", props: "bind:value · label · hint · error · type · size · icon · trailing · aside · bind:element", replaces: "label > span + input, .date-in" },
    SearchInput: { name: "SearchInput", file: "SearchInput.svelte", props: "bind:value · shortcut: string[] · size · Esc clears then blurs · clear button", replaces: ".search .filter .nfilter" },
    Select: { name: "Select", file: "Select.svelte", props: "bind:value · options or <option> children · label · hint · error · size · active (non-default filter) · inline", replaces: "select .user-sel .add-sel .quick-proj select.on" },
    Textarea: { name: "Textarea", file: "Textarea.svelte", props: "bind:value · label · hint · error · rows · counter (+maxlength)", replaces: ".dialog-input" },
    Switch: { name: "Switch + Checkbox", file: "Switch.svelte · Checkbox.svelte", props: "bind:checked · label · description · layout: row | inline · showState · size; Checkbox adds indeterminate and round", replaces: ".switch-row .diagnostics-switch .expand-toggle input[type=checkbox]" },
    SegmentedControl: { name: "SegmentedControl", file: "SegmentedControl.svelte", props: "options {value,label,icon?} · bind:value · label (a11y) · size · block · arrow-key nav", replaces: ".preset-btns .preset-btn" },
    PageHeader: { name: "PageHeader", file: "PageHeader.svelte", props: "title · subtitle · tag · onback · actions snippet · sticky", replaces: "header .back-btn .title-wrap .title .subtitle .version" },
    PageShell: { name: "PageShell", file: "PageShell.svelte", props: "size: sm | md | lg | full · padding: none | sm | md | lg · gap · align · justify", replaces: "screen-level page container, width and padding" },
    Tabs: { name: "Tabs", file: "Tabs.svelte", props: "tabs {id,label,count?,icon?} · bind:value · variant: line | pill · arrow-key nav", replaces: ".main-tabs .mtab .tabs .tab .tab-count" },
    Card: { name: "Card + SettingRow", file: "Card.svelte · SettingRow.svelte", props: "title · subtitle · icon · live · actions · footer · variant: default | sunken | outline · padding · interactive", replaces: ".card .card-title .card-sub .schedule-card .integration-card .diagnostics-card" },
    Tree: { name: "TreeSection + TreeItem", file: "TreeSection.svelte · TreeItem.svelte", props: "label · icon · prefix · active · muted · depth · density · expandable · bind:expanded · trailing · meta · nested children", replaces: ".sidebar .nav .section .tree .row .caret .label .ident .ext .group .child .dim" },
    Timer: { name: "Timer", file: "Timer.svelte", props: "seconds (number) or value · caption · meta · tone: default | active | break | overtime | paused · size: md | lg | xl", replaces: ".timer-block .timer .timer-sub .break-sub .overtime .task-timer" },
    Stat: { name: "Stat + StatGroup", file: "Stat.svelte · StatGroup.svelte", props: "value · label · tone · icon · trend + trendDirection + upIsGood · size; group layout: row | grid | tiles", replaces: ".stat-row .stat .sv .sl .stat-divider .today-grid .ts-val .ts-lbl .mstats .sum-card" },
    StatusDot: { name: "StatusDot", file: "StatusDot.svelte", props: "status: active | break | danger | call | idle | offline · pulse · size · label", replaces: ".status-dot .dot .live-dot" },
    Badge: { name: "Badge + Count", file: "Badge.svelte · Count.svelte", props: "tone · variant: soft | outline | solid · size · dot · icon; Count: value · tone · max", replaces: ".badge .badge-* .status-badge .count .tab-count" },
    Chip: { name: "Chip", file: "Chip.svelte", props: "icon · selected · disabled · onclick (→ button) · onremove (→ × button)", replaces: ".chip .chips" },
    Progress: { name: "ProgressBar + BarList", file: "ProgressBar.svelte · BarList.svelte", props: "value · max · tone · size · label · indeterminate; BarList: items {label,value,display?,sublabel?} · limit · tone", replaces: ".progress-bar .progress-fill .bwrap .bfill .arow .aname .adur" },
    MetaRow: { name: "MetaRow", file: "MetaRow.svelte", props: "icon · primary · secondary · mono · trailing", replaces: ".active-app-row .app-name .win-title .net-row .net-proc .net-host" },
    DataTable: { name: "DataTable + Pagination", file: "DataTable.svelte · Pagination.svelte", props: "columns {key,label,align,mono,width,sortable} · rows · cell snippet · bind:sort · onrowclick · loading · empty · dense · maxHeight; Pagination: bind:page · pages · total + pageSize", replaces: ".data-table .scroll-x .td-* .pagination .pg-btn .pg-info" },
    PropertyList: { name: "PropertyList", file: "PropertyList.svelte", props: "items {label, value? | content? snippet} · labelWidth", replaces: "dl.props .meta-label .meta-value" },
    Avatar: { name: "Avatar + AvatarStack + PriorityIcon", file: "Avatar.svelte · AvatarStack.svelte · PriorityIcon.svelte", props: "name · src · size · status; stack: people · max; priority: urgent | high | medium | low | none · showLabel", replaces: ".av .av.more .prio PRIORITY_GLYPH" },
    Kbd: { name: "Kbd + ShortcutHints", file: "Kbd.svelte · ShortcutHints.svelte", props: "children; hints: items {keys[], label} · layout: row | column", replaces: "kbd .keys" },
    Banner: { name: "Banner", file: "Banner.svelte", props: "tone: info | success | warning | danger | neutral · title · icon (null hides) · progress · action snippet · ondismiss", replaces: ".warn-banner .update-banner .note" },
    Toast: { name: "Toast + Toaster", file: "Toast.svelte · Toaster.svelte · toast-store.svelte.ts", props: "Mount <Toaster /> once; call toast(msg) · toast.success / .warning / .danger(msg, { title, duration })", replaces: ".error-toast NotificationBanner.svelte" },
    EmptyState: { name: "EmptyState + Spinner", file: "EmptyState.svelte · Spinner.svelte", props: "title · description · icon · loading · action · size: sm | md · bordered", replaces: ".placeholder .nodata .empty .idle-hint .hint" },
    Dialog: { name: "Dialog", file: "Dialog.svelte", props: "bind:open · title · description · children · footer · confirmLabel · cancelLabel · secondaryLabel · danger · loading · size · dismissible · onconfirm / onsecondary / oncancel", replaces: "components/Dialog.svelte" },
    Calendar: { name: "Calendar", file: "Calendar.svelte · calendar.ts", props: "events ({id,title,start,end,allDay?,fullWidth?,tone?}) · bind:view day | week · bind:date · bands · startHour · endHour · redDays · utcOffsetMinutes · onrange(from, to) · onselect(event)", replaces: "new" },
    FilterPopover: { name: "FilterPopover · DateRangeFields", file: "FilterPopover.svelte · DateRangeFields.svelte", props: "FilterPopover: bind:open · summary · active · children — DateRangeFields: bind:preset · bind:from · bind:to · today · max · allowAll · onpick", replaces: "inline date and select filters" },
    Menu: { name: "Menu", file: "Menu.svelte", props: "items: MenuItem[] ({label,icon,hint,danger,disabled,onselect} | 'separator') · bind:open · align · heading · trigger snippet · optional children snippet", replaces: ".break-wrap .break-menu .overlay" },
    List: { name: "ListRow + GroupHeader", file: "ListRow.svelte · GroupHeader.svelte", props: "selected · tracking · density · indent · keyLabel · secondary · leading · trailing · onclick/ondblclick; header: label · count · density · bind:collapsed · state", replaces: ".row .row.child .row.selected .row.tracking .group-head" },
    Composites: { name: "MemberCard · TaskBar · QuickAdd", file: "MemberCard.svelte · TaskBar.svelte · QuickAdd.svelte", props: "MemberCard: name · email · status · badges · activity · stats · actions · onclick · TaskBar: name · keyLabel · timer · paused · actions · QuickAdd: bind:value · placeholder · prefix · suffix · busy · onsubmit", replaces: "AdminView member rows · .task-bar · footer.quick .quick-row" },
  };

  const statusMap: { state: string; status: "active" | "break" | "danger" | "call" | "idle" | "offline"; tone: "success" | "warning" | "danger" | "info" | "neutral"; note: string }[] = [
    { state: "Active / clocked in", status: "active", tone: "success", note: "Green dot, pulsing while live" },
    { state: "On break", status: "break", tone: "warning", note: "Break timer and badge use amber" },
    { state: "Overtime / time loss", status: "danger", tone: "danger", note: "Break overtime, deficits, failed sync" },
    { state: "In call", status: "call", tone: "info", note: "Replaces the idle counter" },
    { state: "Idle", status: "idle", tone: "neutral", note: "Muted, no emphasis" },
    { state: "Offline / unsynced", status: "offline", tone: "neutral", note: "Hollow dot + warning Banner" },
  ];

  // ── Demo state ──────────────────────────────────────────────────────
  let email = $state("");
  let search = $state("");
  let stateFilter = $state("open");
  let assignee = $state("me");
  let range = $state<"today" | "week" | "month" | "custom">("today");
  let view = $state<"table" | "stats">("table");
  let mainTab = $state<"live" | "attendance" | "activity" | "network">("live");
  let subTab = $state<"activity" | "network" | "sessions">("activity");
  let autoOut = $state(true);
  let plane = $state(false);
  let diag = $state(false);
  let agree = $state(true);
  let reason = $state("");
  let rangePreset = $state<RangePreset>("today");
  let rangeFrom = $state("2026-12-27");
  let rangeTo = $state("2026-12-27");
  let page = $state(0);
  let dialogOpen = $state(false);
  let dangerOpen = $state(false);
  let menuOpen = $state(false);
  let treeOpen = $state(true);
  let groupCollapsed = $state(false);
  let quick = $state("");
  let selectedChip = $state(false);
  let sort = $state<{ key: string; dir: "asc" | "desc" } | null>(null);
  let tableLoading = $state(false);

  const breakItems: MenuItem[] = [
    { label: "Short break", icon: "coffee", hint: "15m", onselect: () => toast("Short break started") },
    { label: "Lunch", icon: "coffee", hint: "45m", onselect: () => toast("Lunch started") },
    { label: "Personal", icon: "user", hint: "no limit", onselect: () => toast("Personal break started") },
    "separator",
    { label: "Clock out", icon: "log-out", danger: true, onselect: () => (dangerOpen = true) },
  ];

  const people = [
    { user: "Aarav Sharma", email: "aarav@example.com", date: "2026-12-10", firstIn: "09:02", net: 468, netLabel: "7h 48m", loss: "—", status: "active" },
    { user: "Mira Karki", email: "mira@example.com", date: "2026-12-10", firstIn: "09:31", net: 370, netLabel: "6h 10m", loss: "1h 20m", status: "completed" },
    { user: "Jon Park", email: "jon@example.com", date: "2026-12-09", firstIn: "10:05", net: 482, netLabel: "8h 02m", loss: "—", status: "completed" },
    { user: "Sita Rai", email: "sita@example.com", date: "2026-12-09", firstIn: "08:55", net: 455, netLabel: "7h 35m", loss: "—", status: "break" },
  ];
  type Person = (typeof people)[number];
  const columns = [
    { key: "user", label: "User", sortable: true },
    { key: "date", label: "Date", mono: true, sortable: true },
    { key: "firstIn", label: "First in", align: "right", mono: true },
    { key: "net", label: "Net work", align: "right", sortable: true },
    { key: "loss", label: "Time loss", align: "right", mono: true },
    { key: "status", label: "Status" },
  ] satisfies { key: keyof Person & string; label: string; align?: "left" | "right"; mono?: boolean; sortable?: boolean }[];

  const apps = [
    { label: "Visual Studio Code", value: 182, display: "3h 02m" },
    { label: "Google Chrome", value: 96, display: "1h 36m", sublabel: "github.com" },
    { label: "Slack", value: 41, display: "41m" },
    { label: "Figma", value: 18, display: "18m" },
  ];

  const iconNames = Object.keys(ICONS) as IconName[];
</script>

{#snippet spec(key: string)}
  {@const s = S[key]}
  <header class="spec-head">
    <div class="spec-title">
      <h4>{s.name}</h4>
      <code class="file">src/components/globals/{s.file}</code>
    </div>
    <details class="spec-details">
      <summary>Props & migration</summary>
      <dl class="spec-body">
        <dt>Props</dt><dd><code>{s.props}</code></dd>
        <dt>Replaces</dt><dd><code class="replaces">{s.replaces}</code></dd>
      </dl>
    </details>
  </header>
{/snippet}

{#snippet stateSel()}<Select size="sm" inline value="started" options={[{ value: "started", label: "In progress" }, { value: "done", label: "Done" }]} />{/snippet}
{#snippet prio()}<PriorityIcon priority="high" showLabel />{/snippet}
{#snippet assignees()}<AvatarStack people={[{ name: "Aarav Sharma" }, { name: "Mira Karki" }]} />{/snippet}

<div class="gallery">
  <!-- Direction -->
  <div class="direction">
    <div>
      <span class="overline">Visual direction</span>
      <h3>Quiet, legible, one accent</h3>
    </div>
    <ul>
      <li><strong>Calm surfaces.</strong> White cards on a soft off-white page, thin borders, almost no shadow. Depth comes from layering, not decoration.</li>
      <li><strong>Green means "go / now".</strong> The brand green marks the primary action, live state and current selection, and nothing else.</li>
      <li><strong>Time is the hero.</strong> Timers use light-weight Jost numerals with smaller seconds, so the important digits read first.</li>
      <li><strong>Real icons, no glyphs.</strong> One stroke icon set (<code>Icon</code>) replaces ⚙ ↗ ⇄ ▶ and emoji.</li>
      <li><strong>Comfortable targets.</strong> 40px controls by default, 32px in dense toolbars, a visible focus ring everywhere.</li>
      <li><strong>Status is consistent.</strong> The same colour means the same thing in every dot, badge, banner and timer (table below).</li>
    </ul>
  </div>

  <!-- Status mapping -->
  <article class="spec">
    <header class="spec-head"><div class="spec-title"><h4>Status mapping</h4><code class="file">StatusDot · Badge · Banner · Timer · Avatar status</code></div></header>
    <div class="demo flush">
      <table class="map">
        <thead><tr><th>App state</th><th>Dot</th><th>Badge</th><th>Notes</th></tr></thead>
        <tbody>
          {#each statusMap as m}
            <tr>
              <td>{m.state}</td>
              <td><StatusDot status={m.status} pulse={m.status === "active"} /></td>
              <td><Badge tone={m.tone} dot>{m.state.split(" /")[0]}</Badge></td>
              <td class="muted">{m.note}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </article>

  <!-- ═════════ Actions ═════════ -->
  <h3 class="group-title">Actions</h3>

  <article class="spec">
    {@render spec("Button")}
    <div class="demo stack">
      <div class="row">
        <Button variant="primary" icon="play">Clock in</Button>
        <Button>Secondary</Button>
        <Button variant="soft" icon="play">Start tracking</Button>
        <Button variant="success-outline" icon="check">Done</Button>
        <Button variant="ghost">Ghost</Button>
        <Button variant="warning" icon="coffee" iconEnd="chevron-down">Break</Button>
        <Button variant="danger" icon="log-out">Clock out</Button>
      </div>
      <div class="row">
        <Button variant="primary" size="sm">Small</Button>
        <Button variant="primary">Medium</Button>
        <Button variant="primary" size="lg">Large</Button>
        <Button variant="primary" loading>Saving</Button>
        <Button variant="primary" disabled>Disabled</Button>
        <Button size="sm" icon="download">CSV</Button>
      </div>
      <div class="narrow"><Button variant="primary" size="lg" icon="play" block>Clock in</Button></div>
    </div>
  </article>

  <article class="spec">
    {@render spec("IconButton")}
    <div class="demo row">
      <IconButton icon="users" label="Team status" />
      <IconButton icon="sliders" label="Settings" />
      <IconButton icon="arrow-up" label="Update available" indicator />
      <IconButton icon="external" label="Open in Plane" />
      <IconButton icon="refresh" label="Refresh" />
      <IconButton icon="swap" label="Switch task" active />
      <IconButton icon="more" label="More" variant="secondary" />
      <IconButton icon="x" label="Dismiss" size="sm" />
      <IconButton icon="sliders" label="Settings" size="lg" />
      <IconButton icon="refresh" label="Refresh" disabled />
    </div>
  </article>

  <article class="spec">
    {@render spec("LinkButton")}
    <div class="demo row">
      <LinkButton icon="copy">Copy link</LinkButton>
      <LinkButton strong iconEnd="external">Open in Plane</LinkButton>
      <LinkButton tone="muted" icon="arrow-left">Back</LinkButton>
      <span class="small">Inline: <LinkButton>Log in</LinkButton> to sync.</span>
    </div>
  </article>

  <article class="spec">
    {@render spec("Calendar")}
    <div class="demo">
      <Calendar
        view="week"
        date="2026-12-27"
        utcOffsetMinutes={0}
        events={[
          { id: "1", title: "Holiday", start: "2026-12-29", end: "2026-12-29", allDay: true, tone: "info" },
          { id: "2", title: "Working", start: "2026-12-28T09:00:00Z", end: "2026-12-28T12:30:00Z" },
          { id: "3", title: "Lunch break", start: "2026-12-28T12:30:00Z", end: "2026-12-28T13:15:00Z", tone: "warning", fullWidth: true },
          { id: "4", title: "Design review", start: "2026-12-28T11:00:00Z", end: "2026-12-28T12:00:00Z", tone: "info" },
        ]}
      />
    </div>
  </article>

  <article class="spec">
    {@render spec("FilterPopover")}
    <div class="demo narrow">
      <FilterPopover summary={presetLabel(rangePreset, { from: rangeFrom, to: rangeTo })} active={rangePreset !== "today"}>
        <DateRangeFields bind:preset={rangePreset} bind:from={rangeFrom} bind:to={rangeTo} today="2026-12-27" allowAll />
      </FilterPopover>
    </div>
  </article>

  <!-- ═════════ Inputs ═════════ -->
  <h3 class="group-title">Inputs & forms</h3>

  <article class="spec">
    {@render spec("TextField")}
    <div class="demo grid-2">
      <TextField label="PocketBase URL" type="url" placeholder="https://your-pb.example.com" icon="globe" />
      <TextField label="Email" type="email" bind:value={email} placeholder="you@example.com" hint="Used to sign in. Not shown to teammates." required />
      <TextField label="Password" type="password" value="hunter2" error="Wrong email or password." />
      <div class="grid-2 tight">
        <TextField label="Clock in" type="time" value="09:00" />
        <TextField label="Clock out" type="time" value="18:00" />
      </div>
      <TextField label="API key" type="password" placeholder="Paste API key">
        {#snippet aside()}<LinkButton>Where do I find this?</LinkButton>{/snippet}
      </TextField>
      <TextField label="Disabled" disabled value="Managed by your admin" />
    </div>
  </article>

  <article class="spec">
    {@render spec("SearchInput")}
    <div class="demo grid-2">
      <SearchInput bind:value={search} placeholder="Search issues" shortcut={["Ctrl", "K"]} />
      <SearchInput size="sm" placeholder="Filter host or process" />
    </div>
  </article>

  <article class="spec">
    {@render spec("Select")}
    <div class="demo stack">
      <div class="row">
        <Select inline bind:value={stateFilter} options={[{ value: "open", label: "Open" }, { value: "done", label: "Done" }, { value: "all", label: "All states" }]} active={stateFilter !== "open"} />
        <Select inline bind:value={assignee} options={[{ value: "any", label: "Anyone" }, { value: "me", label: "Me" }, { value: "none", label: "Unassigned" }]} active={assignee !== "any"} />
        <Select inline size="sm" value="CORE" options={[{ value: "CORE", label: "CORE" }, { value: "WEB", label: "WEB" }]} />
      </div>
      <div class="grid-2"><Select label="Provider" value="plane" options={[{ value: "plane", label: "Plane" }, { value: "jira", label: "Jira" }, { value: "trello", label: "Trello" }]} hint="Keys are stored encrypted on your PocketBase." /></div>
    </div>
  </article>

  <article class="spec">
    {@render spec("Textarea")}
    <div class="demo narrow"><Textarea label="Reason" bind:value={reason} placeholder="Optional. Visible to your admin." rows={2} maxlength={200} counter /></div>
  </article>

  <article class="spec">
    {@render spec("Switch")}
    <div class="demo grid-2">
      <div class="stack">
        <Switch label="Auto clock out after clock-out time" bind:checked={autoOut} />
        <Switch label="Diagnostics" description="Writes a detailed log for this run only. Turns off on restart." bind:checked={diag} showState />
        <Switch label="Disabled" disabled />
      </div>
      <div class="stack">
        <Switch label="Expand sessions" layout="inline" size="sm" bind:checked={plane} />
        <Checkbox label="Include breaks in export" bind:checked={agree} />
        <Checkbox label="Partially selected" indeterminate />
        <Checkbox round label="Merged" />
        <Checkbox label="Notify me before auto clock-out" description="A banner appears 10 minutes before." />
      </div>
    </div>
  </article>

  <article class="spec">
    {@render spec("SegmentedControl")}
    <div class="demo row">
      <SegmentedControl label="Date range" bind:value={range} options={[{ value: "today", label: "Today" }, { value: "week", label: "This week" }, { value: "month", label: "This month" }, { value: "custom", label: "Custom", icon: "calendar" }]} />
      <SegmentedControl label="View" size="sm" bind:value={view} options={[{ value: "table", label: "Table" }, { value: "stats", label: "Stats" }]} />
    </div>
  </article>

  <!-- ═════════ Navigation & layout ═════════ -->
  <h3 class="group-title">Navigation & layout</h3>

  <article class="spec">
    {@render spec("PageHeader")}
    <div class="demo stack">
      <div class="frame"><PageHeader title="Settings" onback={() => toast("Back")}>{#snippet actions()}<Button variant="ghost" size="sm">About</Button>{/snippet}</PageHeader></div>
      <div class="frame"><PageHeader title="API keys" subtitle="Connect project management tools" onback={() => toast("Back")} /></div>
    </div>
  </article>

  <article class="spec">
    {@render spec("PageShell")}
    <div class="demo grid-2">
      <div class="frame shell-demo"><PageShell size="sm" padding="md" align="center"><h4>Focused form</h4><p class="muted">A constrained page container with consistent padding.</p></PageShell></div>
      <div class="frame shell-demo"><PageShell size="md" padding="lg"><h4>Scrollable content</h4><p class="muted">The shell owns width, padding and overflow so screens share the same layout rhythm.</p></PageShell></div>
    </div>
  </article>

  <article class="spec">
    {@render spec("Tabs")}
    <div class="demo stack">
      <Tabs label="Admin" bind:value={mainTab} tabs={[{ id: "live", label: "Live", count: 6, icon: "activity" }, { id: "attendance", label: "Attendance", icon: "calendar" }, { id: "activity", label: "Activity" }, { id: "network", label: "Network", icon: "globe" }]} />
      <Tabs label="Detail" variant="pill" bind:value={subTab} tabs={[{ id: "activity", label: "Activity" }, { id: "network", label: "Network" }, { id: "sessions", label: "Sessions", count: 3 }]} />
    </div>
  </article>

  <article class="spec">
    {@render spec("Card")}
    <div class="demo grid-2">
      <Card title="Activity" subtitle="live" live icon="activity">
        <StatGroup>
          <Stat value="4,812" label="Keys" size="sm" />
          <Stat value="1,203" label="Clicks" size="sm" />
          <Stat value="12s" label="Idle" size="sm" />
        </StatGroup>
      </Card>
      <Card title="Company schedule" icon="clock">
        {#snippet actions()}<LinkButton>Edit</LinkButton>{/snippet}
        <p class="small muted">09:00 – 18:00 · auto clock-out on</p>
        {#snippet footer()}<span class="small muted">Applies to everyone in your workspace.</span>{/snippet}
      </Card>
      <Card padding="none">
        <SettingRow title="Project integrations" description="Save API keys for Plane, Jira, Trello, ClickUp, or another provider." icon="key">
          {#snippet control()}<Button size="sm" iconEnd="chevron-right">Manage</Button>{/snippet}
        </SettingRow>
        <SettingRow title="Diagnostics" description="Detailed log for this run. Typed text and passwords are never recorded." icon="activity">
          {#snippet control()}<Switch label="Diagnostics" bind:checked={diag} class="sr-label" />{/snippet}
        </SettingRow>
      </Card>
      <Card variant="sunken" title="Sunken variant"><p class="small muted">Nested groups inside a pane.</p></Card>
    </div>
  </article>

  <article class="spec">
    {@render spec("Tree")}
    <div class="demo">
      <div class="frame sidebar">
        <TreeSection>
          <TreeItem label="My issues" icon="star" active>{#snippet meta()}<Count value={12} tone="primary" />{/snippet}</TreeItem>
          <TreeItem label="Inbox" icon="inbox">{#snippet meta()}<Count value={3} />{/snippet}</TreeItem>
        </TreeSection>
        <TreeSection label="Projects">
          {#snippet action()}<IconButton icon="plus" label="New project" size="sm" />{/snippet}
          <TreeItem label="ClankerClocker" prefix="CORE" expandable bind:expanded={treeOpen}>
            {#snippet trailing()}<IconButton icon="external" label="Open in Plane" size="sm" />{/snippet}
            <TreeItem label="Desktop app" icon="layers" depth={1} />
            <TreeItem label="Sprint 24" icon="cycle" depth={1} />
            <TreeItem label="Sprint 23" icon="cycle" depth={1} muted />
          </TreeItem>
          <TreeItem label="Website" prefix="WEB" expandable />
        </TreeSection>
      </div>
    </div>
  </article>

  <!-- ═════════ Data display ═════════ -->
  <h3 class="group-title">Data display</h3>

  <article class="spec">
    {@render spec("Timer")}
    <div class="demo grid-3">
      <div class="tile"><Timer seconds={13337} caption="This session" tone="active" /></div>
      <div class="tile"><Timer seconds={521} caption="Lunch · remaining" meta="Session paused at 3:42:17" tone="break" /></div>
      <div class="tile"><Timer seconds={-252} caption="Lunch · over time" tone="overtime" /></div>
      <div class="tile"><Timer seconds={0} caption="Ready to clock in" tone="paused" /></div>
      <div class="tile"><Timer value="1:14:09" size="md" caption="Task timer" /></div>
      <div class="tile"><Timer seconds={24117} size="xl" /></div>
    </div>
  </article>

  <article class="spec">
    {@render spec("Stat")}
    <div class="demo stack">
      <Card>
        <StatGroup>
          <Stat value="2" label="Sessions" />
          <Stat value="6h 42m" label="Worked" trend="18m" trendDirection="up" />
          <Stat value="45m" label="Break time" />
          <Stat value="1h 12m" label="Time loss" tone="danger" trend="20m" trendDirection="up" upIsGood={false} />
        </StatGroup>
      </Card>
      <StatGroup layout="tiles">
        <Stat value="3h 42m" label="Since in" size="sm" icon="clock" />
        <Stat value="3h 12m" label="Work" size="sm" />
        <Stat value="30m" label="Break" size="sm" icon="coffee" />
        <Stat value="In call" label="Status" size="sm" tone="info" icon="headphones" />
      </StatGroup>
      <Stat value="38h 20m" label="This week" size="lg" />
    </div>
  </article>

  <article class="spec">
    {@render spec("StatusDot")}
    <div class="demo row">
      {#each ["active", "break", "danger", "call", "idle", "offline"] as const as s}
        <span class="dot-demo"><StatusDot status={s} />{s}</span>
      {/each}
      <span class="dot-demo"><StatusDot status="active" pulse size="lg" />live</span>
    </div>
  </article>

  <article class="spec">
    {@render spec("Badge")}
    <div class="demo stack">
      <div class="row">
        <Badge tone="success" dot>Active</Badge>
        <Badge tone="warning" dot>On break</Badge>
        <Badge tone="info" icon="headphones">In call</Badge>
        <Badge tone="danger">Overtime</Badge>
        <Badge>Completed</Badge>
        <Badge tone="primary">Tracking</Badge>
        <Badge variant="outline" icon="wifi-off">Offline</Badge>
        <Badge variant="outline">External</Badge>
      </div>
      <div class="row">
        <Badge tone="primary" variant="solid">New</Badge>
        <Badge tone="danger" variant="solid">3 failed</Badge>
        <Badge tone="success" size="sm">sm</Badge>
        <span class="dot-demo">My issues <Count value={12} /></span>
        <span class="dot-demo">Selected <Count value={3} tone="primary" /></span>
        <span class="dot-demo">Errors <Count value={140} tone="danger" /></span>
      </div>
    </div>
  </article>

  <article class="spec">
    {@render spec("Chip")}
    <div class="demo row">
      <Chip icon="play" onclick={() => toast.success("Started: Fix PB pagination")}>Fix PB pagination</Chip>
      <Chip icon="play" onclick={() => {}}>macOS input permission flow and onboarding copy</Chip>
      <Chip selected={selectedChip} onclick={() => (selectedChip = !selectedChip)}>bug</Chip>
      <Chip onremove={() => toast("Removed label")}>frontend</Chip>
      <Chip icon="play" onclick={() => {}} disabled>Disabled</Chip>
    </div>
  </article>

  <article class="spec">
    {@render spec("Progress")}
    <div class="demo grid-2">
      <div class="stack">
        <ProgressBar value={64} label="Download" size="md" />
        <ProgressBar value={82} tone="warning" label="Break used" />
        <ProgressBar value={100} tone="danger" size="xs" label="Over" />
        <ProgressBar indeterminate label="Syncing" size="xs" />
      </div>
      <BarList items={apps} />
    </div>
  </article>

  <article class="spec">
    {@render spec("MetaRow")}
    <div class="demo stack narrow">
      <MetaRow icon="play" primary="Code.exe" secondary="BrandKit.svelte · ClankerClocker" />
      <MetaRow icon="globe" mono primary="chrome" secondary="→ api.github.com:443">{#snippet trailing()}12s{/snippet}</MetaRow>
      <MetaRow icon="globe" mono primary="slack" secondary="→ wss-primary.slack.com:443">{#snippet trailing()}1m{/snippet}</MetaRow>
    </div>
  </article>

  <article class="spec">
    {@render spec("DataTable")}
    <div class="demo stack">
      <div class="row between">
        <SegmentedControl label="Range" size="sm" bind:value={range} options={[{ value: "today", label: "Today" }, { value: "week", label: "Week" }, { value: "month", label: "Month" }]} />
        <div class="row">
          <Switch label="Loading" layout="inline" size="sm" bind:checked={tableLoading} />
          <Button size="sm" icon="download">CSV</Button>
        </div>
      </div>
      <DataTable {columns} rows={people} bind:sort loading={tableLoading} rowKey={(r) => r.user + r.date} onrowclick={(r) => toast(`Open ${r.user}`)}>
        {#snippet cell(r, c)}
          {#if c.key === "user"}
            <span class="cell-user"><Avatar name={r.user} size="xs" /><span><strong>{r.user}</strong><small>{r.email}</small></span></span>
          {:else if c.key === "status"}
            <Badge tone={r.status === "active" ? "success" : r.status === "break" ? "warning" : "neutral"} dot={r.status !== "completed"} size="sm">{r.status === "break" ? "on break" : r.status}</Badge>
          {:else if c.key === "net"}
            <span class="num">{r.netLabel}</span>
          {:else if c.key === "loss"}
            <span class:danger-text={r.loss !== "—"}>{r.loss}</span>
          {:else}
            {r[c.key]}
          {/if}
        {/snippet}
      </DataTable>
      <div class="row end"><Pagination bind:page pages={6} total={132} pageSize={25} /></div>
    </div>
  </article>

  <article class="spec">
    {@render spec("PropertyList")}
    <div class="demo narrow">
      <PropertyList density="compact" items={[{ label: "PAN", value: "123456789", secret: true }]} />
      <div class="frame"><Page title="Page"><p>Body</p></Page></div>
      <div class="frame"><PageFooter><Button>Secondary</Button><Button variant="primary">Primary</Button></PageFooter></div>
      <PropertyList
        items={[
          { label: "State", content: stateSel },
          { label: "Priority", content: prio },
          { label: "Assignees", content: assignees },
          { label: "Cycle", value: "Sprint 24" },
          { label: "Due", value: null },
        ]}
      />
    </div>
  </article>

  <article class="spec">
    {@render spec("Avatar")}
    <div class="demo stack">
      <div class="row">
        <Avatar name="Aarav Sharma" size="xs" />
        <Avatar name="Mira Karki" />
        <Avatar name="Jon Park" size="md" status="active" />
        <Avatar name="sita.rai@example.com" size="lg" status="break" />
        <AvatarStack people={[{ name: "Aarav Sharma" }, { name: "Mira Karki" }, { name: "Jon Park" }, { name: "Sita Rai" }, { name: "Dev" }]} />
      </div>
      <div class="row">
        {#each ["urgent", "high", "medium", "low", "none"] as const as p}<PriorityIcon priority={p} showLabel />{/each}
      </div>
    </div>
  </article>

  <article class="spec">
    {@render spec("Kbd")}
    <div class="demo stack">
      <ShortcutHints items={[{ keys: ["↑", "↓"], label: "Move" }, { keys: ["Enter"], label: "Track" }, { keys: ["O"], label: "Open in Plane" }, { keys: ["N"], label: "New issue" }, { keys: ["Ctrl", "K"], label: "Search" }]} />
      <span class="small muted">Inline: press <Kbd>Esc</Kbd> to close.</span>
    </div>
  </article>

  <article class="spec">
    <header class="spec-head"><div class="spec-title"><h4>Icon</h4><code class="file">src/components/globals/Icon.svelte · icons.ts</code></div></header>
    <div class="demo icons">
      {#each iconNames as n}
        <button class="icon-cell" title="Copy name" onclick={() => { navigator.clipboard?.writeText(n); toast(`Copied "${n}"`); }}>
          <Icon name={n} size={20} /><span>{n}</span>
        </button>
      {/each}
    </div>
  </article>

  <!-- ═════════ Feedback & overlays ═════════ -->
  <h3 class="group-title">Feedback & overlays</h3>

  <article class="spec">
    {@render spec("Banner")}
    <div class="demo stack">
      <Banner tone="warning" title="Clocked in on this device only">
        Your admin can't see this session yet. Your time is kept.
        {#snippet action()}<Button size="sm" variant="secondary" icon="log-in">Log in to sync</Button>{/snippet}
      </Banner>
      <Banner tone="info" title="Downloading v1.3.0" icon="download" progress={64} />
      <Banner tone="success" ondismiss={() => toast("Dismissed")}>Update installed. Restart the app to apply.</Banner>
      <Banner tone="danger" title="Sync failed">We'll retry in 30s. <LinkButton tone="inherit">Retry now</LinkButton></Banner>
      <Banner tone="neutral">Clock in from the main window to track time.</Banner>
    </div>
  </article>

  <article class="spec">
    {@render spec("Toast")}
    <div class="demo stack">
      <div class="row">
        <Button size="sm" onclick={() => toast("Short break started", { title: "Break" })}>Neutral</Button>
        <Button size="sm" onclick={() => toast.success("Settings saved")}>Success</Button>
        <Button size="sm" onclick={() => toast.warning("Break ends in 2 minutes")}>Warning</Button>
        <Button size="sm" onclick={() => toast.danger("Couldn't reach PocketBase", { title: "Sync failed" })}>Danger</Button>
      </div>
      <div class="row"><Toast title="Break over" message="Lunch ended 2 minutes ago." tone="success" ondismiss={() => {}} /></div>
    </div>
  </article>

  <article class="spec">
    {@render spec("EmptyState")}
    <div class="demo grid-3">
      <EmptyState loading title="Loading issues…" bordered size="sm" />
      <EmptyState icon="users" title="No one is clocked in" description="Live sessions appear here as soon as someone clocks in." bordered />
      <EmptyState icon="filter" title="Nothing matches" description="Try a different state or assignee." bordered>
        {#snippet action()}<Button size="sm">Clear filters</Button>{/snippet}
      </EmptyState>
    </div>
    <div class="demo row" style="padding-top:0"><Spinner size="sm" /><Spinner /><Spinner size="lg" /></div>
  </article>

  <article class="spec">
    {@render spec("Dialog")}
    <div class="demo row">
      <Button onclick={() => (dialogOpen = true)}>End task…</Button>
      <Button variant="danger" onclick={() => (dangerOpen = true)}>Clock out early…</Button>
    </div>
  </article>

  <article class="spec">
    {@render spec("Menu")}
    <div class="demo menu-demo row">
      <Menu items={breakItems} bind:open={menuOpen} heading="Take a break">
        {#snippet trigger(props)}<Button {...props} variant="warning" icon="coffee" iconEnd="chevron-down">Break</Button>{/snippet}
      </Menu>
      <Menu align="start" items={[{ label: "Copy link", icon: "copy", onselect: () => toast("Copied") }, { label: "Open in Plane", icon: "external", hint: "O", onselect: () => {} }, "separator", { label: "Mark done", icon: "check", onselect: () => {} }]}>
        {#snippet trigger(props)}<IconButton {...props} icon="more" label="More actions" variant="secondary" />{/snippet}
      </Menu>
    </div>
  </article>

  <!-- ═════════ Lists & composites ═════════ -->
  <h3 class="group-title">Lists & composites</h3>

  <article class="spec">
    {@render spec("List")}
    <div class="demo">
      <div class="frame list" role="listbox" aria-label="Issues">
        <GroupHeader label="In progress" count={3} state="started" bind:collapsed={groupCollapsed} />
        {#if !groupCollapsed}
          <ListRow keyLabel="CORE-142" tracking selected>
            {#snippet leading()}<PriorityIcon priority="high" />{/snippet}
            Brand kit route
            {#snippet trailing()}<Badge tone="primary" size="sm">Tracking</Badge><Avatar name="Aarav Sharma" size="xs" />{/snippet}
          </ListRow>
          <ListRow keyLabel="CORE-139">
            {#snippet leading()}<PriorityIcon priority="urgent" />{/snippet}
            Retry break end sync
            {#snippet trailing()}<Avatar name="Mira Karki" size="xs" />{/snippet}
          </ListRow>
          <ListRow keyLabel="CORE-140" indent={1} secondary="sub-issue">
            {#snippet leading()}<PriorityIcon priority="none" />{/snippet}
            Add exponential backoff
          </ListRow>
        {/if}
        <GroupHeader label="Todo" count={8} state="unstarted" collapsed />
        <GroupHeader label="Backlog" count={21} state="backlog" collapsed />
        <GroupHeader label="Done" count={40} state="completed" collapsed />
        <GroupHeader label="Cancelled" count={2} state="cancelled" collapsed />
      </div>
    </div>
  </article>

  <article class="spec">
    {@render spec("Composites")}
    <div class="demo stack">
      <div class="grid-2">
        <MemberCard name="Aarav Sharma" email="aarav@example.com" status="active" activity="Code.exe · BrandKit.svelte" onclick={() => toast("Open member")} stats={[{ label: "Since in", value: "3h 42m" }, { label: "Work", value: "3h 12m" }, { label: "Break", value: "30m" }, { label: "Loss", value: "—" }]}>
          {#snippet badges()}<Badge tone="info" size="sm" icon="headphones">In call</Badge>{/snippet}
        </MemberCard>
        <MemberCard name="Mira Karki" email="mira@example.com" status="break" onclick={() => {}} stats={[{ label: "Since in", value: "5h 02m" }, { label: "Work", value: "4h 10m" }, { label: "Break", value: "52m" }, { label: "Loss", value: "12m", tone: "danger" }]}>
          {#snippet badges()}<Badge variant="outline" size="sm">External</Badge>{/snippet}
        </MemberCard>
        <MemberCard showAvatar={false} name="Nima Shrestha" status="active" activity="Chrome · Dashboard" stats={[{ label: "Worked", value: "3h 12m" }, { label: "Break", value: "30m" }, { label: "Time Left", value: "48m" }]}>
          {#snippet actions()}<Button size="sm" variant="ghost" iconEnd="chevron-right">View</Button>{/snippet}
        </MemberCard>
      </div>
      <div class="narrow stack">
        <TaskBar keyLabel="CORE-142" name="Brand kit route" timer="1:14:09">
          {#snippet actions()}
            <IconButton icon="external" label="Open in Plane" size="sm" />
            <IconButton icon="swap" label="Switch task" size="sm" />
            <Button size="sm" icon="stop">End</Button>
          {/snippet}
        </TaskBar>
        <TaskBar name="Lunch" label="Paused · on break" timer="0:08:41" paused />
        <QuickAdd bind:value={quick} placeholder="New issue…" onsubmit={(v) => { toast.success(`Created "${v}"`); quick = ""; }}>
          {#snippet prefix()}<Select size="sm" inline value="CORE" options={[{ value: "CORE", label: "CORE" }, { value: "WEB", label: "WEB" }]} />{/snippet}
        </QuickAdd>
        <QuickAdd placeholder="What are you working on?" icon="play" submitLabel="Start" onsubmit={(v) => toast.success(`Tracking "${v}"`)}>
          {#snippet suffix()}<Button size="sm" variant="ghost" icon="folder">Browse</Button>{/snippet}
        </QuickAdd>
      </div>
    </div>
  </article>

  <!-- ═════════ Compositions ═════════ -->
  <h3 class="group-title">Compositions <small class="muted">refreshed screens built only from the kit</small></h3>

  <div class="screens">
    <!-- Dashboard -->
    <figure class="screen">
      <figcaption>Dashboard · clocked in</figcaption>
      <div class="window">
        <header class="win-head">
          <Avatar name="Aarav Sharma" size="sm" status="active" />
          <div class="win-who"><strong>Aarav Sharma</strong><small>Clocked in since 9:02</small></div>
          <IconButton icon="users" label="Team" />
          <IconButton icon="arrow-up" label="Update available" indicator />
          <IconButton icon="sliders" label="Settings" />
        </header>
        <div class="win-body">
          <div class="hero-timer">
            <Timer seconds={13337} caption="This session" tone="active" size="xl" />
          </div>
          <div class="actions-row">
            <Menu items={breakItems}>
              {#snippet trigger(props)}<Button {...props} variant="warning" icon="coffee" iconEnd="chevron-down" block>Break</Button>{/snippet}
            </Menu>
            <Button icon="log-out" block>Clock out</Button>
          </div>
          <TaskBar name="Brand kit route" timer="1:14:09">
            {#snippet actions()}<IconButton icon="swap" label="Switch task" size="sm" /><Button size="sm" icon="stop">End</Button>{/snippet}
          </TaskBar>
          <Card title="Today" icon="calendar" padding="sm">
            <StatGroup>
              <Stat value="6h 42m" label="Worked" size="sm" />
              <Stat value="45m" label="Breaks" size="sm" />
              <Stat value="—" label="Time loss" size="sm" tone="muted" />
            </StatGroup>
          </Card>
          <Card title="Activity" subtitle="live" live padding="sm">
            <MetaRow icon="play" primary="Code.exe" secondary="BrandKit.svelte · ClankerClocker" />
            <ProgressBar value={78} size="xs" label="Active vs idle" />
          </Card>
        </div>
      </div>
    </figure>

    <!-- Settings -->
    <figure class="screen">
      <figcaption>Settings</figcaption>
      <div class="window">
        <PageHeader title="Settings" onback={() => {}}>{#snippet actions()}<Button variant="ghost" size="sm">About</Button>{/snippet}</PageHeader>
        <div class="win-body">
          <Banner tone="warning" title="Not signed in">Sessions stay on this device until you sign in.</Banner>
          <Card title="Account" icon="user">
            <div class="stack">
              <TextField label="PocketBase URL" type="url" placeholder="https://your-pb.example.com" />
              <TextField label="Email" type="email" placeholder="you@example.com" />
              <TextField label="Password" type="password" placeholder="••••••••" />
              <Button variant="primary" icon="log-in" block>Sign in</Button>
            </div>
          </Card>
          <Card padding="none">
            <SettingRow title="Auto clock-out" description="After 18:00 on workdays." icon="clock">
              {#snippet control()}<Switch label="Auto clock-out" bind:checked={autoOut} class="sr-label" />{/snippet}
            </SettingRow>
            <SettingRow title="Integrations" description="Plane, Jira, Trello, ClickUp" icon="key">
              {#snippet control()}<IconButton icon="chevron-right" label="Manage integrations" />{/snippet}
            </SettingRow>
          </Card>
        </div>
      </div>
    </figure>

    <!-- Tasks -->
    <figure class="screen wide">
      <figcaption>Tasks window</figcaption>
      <div class="window tasks">
        <aside class="tasks-side">
          <TreeSection>
            <TreeItem label="My issues" icon="star" active>{#snippet meta()}<Count value={12} tone="primary" />{/snippet}</TreeItem>
          </TreeSection>
          <TreeSection label="Projects">
            <TreeItem label="ClankerClocker" prefix="CORE" expandable expanded>
              <TreeItem label="Sprint 24" icon="cycle" depth={1} />
              <TreeItem label="Desktop app" icon="layers" depth={1} />
            </TreeItem>
            <TreeItem label="Website" prefix="WEB" expandable />
          </TreeSection>
        </aside>
        <section class="tasks-main">
          <div class="tasks-head">
            <h4>My issues <Count value={12} /></h4>
            <IconButton icon="refresh" label="Refresh" />
          </div>
          <div class="row tasks-filters">
            <SearchInput size="sm" placeholder="Search issues" />
            <Select size="sm" inline value="open" options={[{ value: "open", label: "Open" }]} />
            <Select size="sm" inline value="any" options={[{ value: "any", label: "Any priority" }]} />
          </div>
          <div class="tasks-list">
            <GroupHeader label="In progress" count={2} state="started" />
            <ListRow keyLabel="CORE-142" tracking selected>{#snippet leading()}<PriorityIcon priority="high" />{/snippet}Brand kit route{#snippet trailing()}<Avatar name="Aarav Sharma" size="xs" />{/snippet}</ListRow>
            <ListRow keyLabel="CORE-139">{#snippet leading()}<PriorityIcon priority="urgent" />{/snippet}Retry break end sync{#snippet trailing()}<Avatar name="Mira Karki" size="xs" />{/snippet}</ListRow>
            <GroupHeader label="Todo" count={5} state="unstarted" />
            <ListRow keyLabel="CORE-151">{#snippet leading()}<PriorityIcon priority="medium" />{/snippet}Onboarding: permission explainer</ListRow>
            <ListRow keyLabel="CORE-153">{#snippet leading()}<PriorityIcon priority="low" />{/snippet}Export attendance as XLSX</ListRow>
          </div>
          <div class="tasks-foot"><QuickAdd placeholder="New issue…  (N)" onsubmit={() => {}} /></div>
        </section>
        <aside class="tasks-detail">
          <span class="mono-key">CORE-142</span>
          <h4>Brand kit route</h4>
          <div class="row"><Button variant="primary" size="sm" icon="play">Start tracking</Button><Button size="sm" icon="check">Done</Button></div>
          <PropertyList labelWidth="88px" items={[{ label: "State", value: "In progress" }, { label: "Priority", content: prio }, { label: "Cycle", value: "Sprint 24" }]} />
          <ShortcutHints layout="column" items={[{ keys: ["Enter"], label: "Track" }, { keys: ["O"], label: "Open in Plane" }]} />
        </aside>
      </div>
    </figure>
  </div>
</div>

<Dialog bind:open={dialogOpen} title="End task" description={'End "Brand kit route"? Time stops either way.'} confirmLabel="Complete" secondaryLabel="Stop" cancelLabel="Keep working" onconfirm={() => { dialogOpen = false; toast.success("Task completed"); }} onsecondary={() => { dialogOpen = false; toast("Task stopped"); }} />
<Dialog bind:open={dangerOpen} title="Clock out early?" description="You still have 1h 12m of time loss today. It will be recorded and visible to your admin." confirmLabel="Clock out" cancelLabel="Stay clocked in" danger onconfirm={() => { dangerOpen = false; toast("Clocked out"); }}>
  <Textarea label="Reason" placeholder="Optional" rows={2} bind:value={reason} />
</Dialog>
<Toaster />

<style>
  /* ── Gallery chrome only. Component styles live in src/components/globals. ── */
  .gallery { display: flex; flex-direction: column; gap: var(--space-4); }
  .overline { font-size: var(--text-3xs); font-weight: var(--font-weight-semibold); letter-spacing: var(--tracking-wide); text-transform: uppercase; color: var(--color-text-muted); }
  .muted { color: var(--color-text-muted); }
  .small { font-size: var(--text-xs); }
  .direction {
    display: grid; grid-template-columns: 220px 1fr; gap: var(--space-6);
    padding: var(--space-6); border-radius: var(--radius-xl);
    background: var(--color-primary-subtle); border: 1px solid var(--green-200);
  }
  :global([data-theme="dark"]) .direction { border-color: var(--green-900); }
  .direction h3 { margin-top: var(--space-1); font-size: var(--text-lg); }
  .direction ul { margin: 0; padding: 0; list-style: none; display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-3) var(--space-6); font-size: var(--text-2xs); color: var(--color-text-muted); line-height: var(--leading-normal); }
  .direction strong { color: var(--color-text); font-weight: var(--font-weight-semibold); }
  .group-title { margin-top: var(--space-8); padding-bottom: var(--space-2); border-bottom: 1px solid var(--color-border); display: flex; align-items: baseline; gap: var(--space-3); }
  .group-title small { font-family: var(--font-body); font-size: var(--text-2xs); font-weight: var(--font-weight-regular); }

  .spec { background: var(--color-surface); border: 1px solid var(--color-border); border-radius: var(--radius-lg); overflow: hidden; }
  .spec-head { display: flex; flex-direction: column; gap: var(--space-1); padding: var(--space-3) var(--space-5); border-bottom: 1px solid var(--color-border); }
  .spec-title { display: flex; align-items: baseline; flex-wrap: wrap; gap: var(--space-3); }
  .spec-title h4 { font-size: var(--text-md); }
  .file { font-family: var(--font-mono); font-size: var(--text-3xs); color: var(--color-text-subtle); }
  summary { cursor: pointer; width: fit-content; font-size: var(--text-2xs); font-weight: var(--font-weight-medium); color: var(--color-primary-text); }
  .spec-body { display: grid; grid-template-columns: 80px 1fr; gap: var(--space-2) var(--space-4); margin: var(--space-2) 0 var(--space-1); font-size: var(--text-2xs); }
  .spec-body dt { color: var(--color-text-muted); }
  .spec-body dd { margin: 0; }
  .spec-body code { font-family: var(--font-mono); font-size: var(--text-3xs); line-height: var(--leading-relaxed); }
  .replaces { color: var(--color-danger-text); }
  .demo { padding: var(--space-6); background: var(--color-bg); }
  .demo.flush { padding: 0; }
  .stack { display: flex; flex-direction: column; gap: var(--space-4); }
  .row { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-3); }
  .row.between { justify-content: space-between; }
  .row.end { justify-content: flex-end; }
  .narrow { max-width: 440px; }
  .grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-5); }
  .grid-2.tight { gap: var(--space-3); }
  .grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--space-4); }
  .frame { max-width: 480px; background: var(--color-surface); border: 1px solid var(--color-border); border-radius: var(--radius-lg); overflow: hidden; }
  .frame.sidebar { max-width: 260px; padding: var(--space-2); display: flex; flex-direction: column; gap: var(--space-2); }
  .frame.list { max-width: 640px; }
  .tile { display: grid; place-items: center; padding: var(--space-6) var(--space-4); background: var(--color-surface); border: 1px solid var(--color-border); border-radius: var(--radius-lg); }
  .dot-demo { display: inline-flex; align-items: center; gap: var(--space-2); font-size: var(--text-xs); color: var(--color-text-muted); }
  .menu-demo { min-height: 260px; align-items: flex-start; }

  .map { width: 100%; border-collapse: collapse; font-size: var(--text-2xs); }
  .map th { text-align: left; font-size: var(--text-3xs); font-weight: var(--font-weight-semibold); text-transform: uppercase; letter-spacing: var(--tracking-wide); color: var(--color-text-muted); background: var(--color-surface-sunken); }
  .map th, .map td { padding: var(--space-2) var(--space-5); border-bottom: 1px solid var(--color-border); }
  .map tr:last-child td { border-bottom: 0; }

  .cell-user { display: inline-flex; align-items: center; gap: var(--space-2); }
  .cell-user > span { display: flex; flex-direction: column; }
  .cell-user strong { font-weight: var(--font-weight-medium); }
  .cell-user small { font-size: var(--text-3xs); color: var(--color-text-subtle); }
  .num { font-variant-numeric: tabular-nums; font-weight: var(--font-weight-medium); }
  .danger-text { color: var(--color-danger-text); }

  .icons { display: grid; grid-template-columns: repeat(auto-fill, minmax(104px, 1fr)); gap: var(--space-2); }
  .icon-cell {
    display: flex; flex-direction: column; align-items: center; gap: var(--space-2); padding: var(--space-3) var(--space-1);
    background: var(--color-surface); border: 1px solid var(--color-border); border-radius: var(--radius-md); cursor: copy;
    color: var(--color-text); font: inherit;
  }
  .icon-cell:hover { border-color: var(--color-primary); color: var(--color-primary-text); }
  .icon-cell span { font-family: var(--font-mono); font-size: 0.65rem; color: var(--color-text-subtle); }

  /* Hide a Switch's own label when the row already shows one (SettingRow). */
  :global(.sr-label .text) { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }

  /* ── Compositions ── */
  .screens { display: grid; grid-template-columns: repeat(2, minmax(0, 400px)); gap: var(--space-8); align-items: start; }
  .screen { margin: 0; display: flex; flex-direction: column; gap: var(--space-2); }
  .screen.wide { grid-column: 1 / -1; }
  figcaption { font-size: var(--text-2xs); color: var(--color-text-muted); font-weight: var(--font-weight-medium); }
  .window { background: var(--color-bg); border: 1px solid var(--color-border-strong); border-radius: var(--radius-xl); box-shadow: var(--shadow-lg); overflow: hidden; }
  .win-head { display: flex; align-items: center; gap: var(--space-2); padding: var(--space-3) var(--space-3) var(--space-3) var(--space-4); border-bottom: 1px solid var(--color-border); background: var(--color-surface); }
  .win-who { flex: 1; display: flex; flex-direction: column; line-height: var(--leading-snug); min-width: 0; }
  .win-who strong { font-size: var(--text-xs); font-weight: var(--font-weight-semibold); }
  .win-who small { font-size: var(--text-3xs); color: var(--color-text-subtle); }
  .win-body { display: flex; flex-direction: column; gap: var(--space-3); padding: var(--space-4); }
  .hero-timer { padding: var(--space-6) 0 var(--space-4); }
  .actions-row { display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-2); }
  .actions-row > :global(.menu-root) { display: flex; }
  .tasks { display: grid; grid-template-columns: 220px minmax(0, 1fr) 260px; min-height: 420px; }
  .tasks-side { padding: var(--space-2); border-right: 1px solid var(--color-border); background: var(--color-surface); display: flex; flex-direction: column; gap: var(--space-2); }
  .tasks-main { display: flex; flex-direction: column; min-width: 0; background: var(--color-surface); }
  .tasks-head { display: flex; align-items: center; justify-content: space-between; padding: var(--space-3) var(--space-4) 0; }
  .tasks-head h4 { display: flex; align-items: center; gap: var(--space-2); font-size: var(--text-md); }
  .tasks-filters { padding: var(--space-3) var(--space-4); gap: var(--space-2); }
  .tasks-filters > :global(:first-child) { flex: 1; }
  .tasks-list { flex: 1; border-top: 1px solid var(--color-border); }
  .tasks-foot { padding: var(--space-3); border-top: 1px solid var(--color-border); }
  .tasks-detail { padding: var(--space-5); border-left: 1px solid var(--color-border); display: flex; flex-direction: column; gap: var(--space-3); }
  .tasks-detail h4 { font-size: var(--text-lg); }
  .mono-key { font-family: var(--font-mono); font-size: var(--text-3xs); color: var(--color-text-subtle); }

  @media (max-width: 1100px) {
    .screens { grid-template-columns: 1fr; }
    .tasks { grid-template-columns: 1fr; }
    .direction, .direction ul { grid-template-columns: 1fr; }
  }
  @media (max-width: 960px) {
    .grid-2, .grid-3 { grid-template-columns: 1fr; }
  }
</style>
