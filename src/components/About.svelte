<script lang="ts">
  import {
    APP_CREDITS,
    APP_LAST_UPDATED,
    APP_NAME,
    APP_VERSION,
  } from "../lib/app-meta";
  import {
    Card,
    MetaRow,
    PageHeader,
    PageShell,
  } from "./globals/index.ts";

  let { onback } = $props<{ onback?: () => void }>();

  const releaseItems = [
    { label: "Product", value: APP_NAME },
    { label: "Version", value: `v${APP_VERSION}` },
    { label: "Last updated", value: APP_LAST_UPDATED },
    { label: "Company", value: "Arcodify" },
  ];
</script>

<div class="about">
  <PageHeader title="About" tag={`v${APP_VERSION}`} {onback} constrained />
  <div class="page-body">
    <PageShell size="md" padding="md" gap="md">
      <!-- <section class="hero">
        <h2>{APP_NAME}</h2>
        <p>
          A focused desktop tool for attendance tracking, activity summaries,
          and reminder workflows for the Arcodify team.
        </p>
      </section> -->

      <Card title="Release" icon="info">
        {#each releaseItems as items}
          <MetaRow primary={items.label} secondary={items.value} />
        {/each}
      </Card>

      <Card title="Credits" icon="user">
        <div class="credits-list">
          {#each APP_CREDITS as credit}
            <MetaRow
              primary={credit.name}
              secondary={`${credit.role}${credit.detail ? ` · ${credit.detail}` : ""}`}
            />
          {/each}
        </div>
      </Card>

      <Card title="What It Records" icon="activity">
        <div class="notes-list">
          <p>Session timing and break duration for attendance logs.</p>
          <p>
            Counts of keystrokes, mouse clicks, and mouse movement for activity
            summaries.
          </p>
          <p>The active app and window title so reports can show context.</p>
          <p>
            Network connection metadata such as process name, host, IP, and port
            for review and visibility.
          </p>
          <p>It does not store the text you type or screenshots.</p>
        </div>
      </Card>

      <Card title="Idle And Meetings" icon="clock">
        <div class="notes-list">
          <p>
            If there is no input for a while, the app treats the session as idle
            and can show a warning before auto clock-out.
          </p>
          <p>
            When it detects a meeting app or a meeting window title, idle auto
            clock-out is paused so active calls are not interrupted.
          </p>
        </div>
      </Card>

      <Card title="What This App Records" icon="info">
        <div class="notes-list">
          <p>
            Session start and end times, plus break timing, so your work log
            stays accurate.
          </p>
          <p>
            Activity counts such as keystrokes, mouse clicks, and mouse movement
            totals. It records counts, not the text you type.
          </p>
          <p>
            The active app and window title, so reports can show where time was
            spent during a session.
          </p>
          <p>
            Network connection metadata such as process name, host, and port,
            used for activity visibility and review.
          </p>
          <p>
            Idle activity is tracked so the app can warn before an automatic
            clock-out if you go inactive for too long.
          </p>
          <p>
            If a meeting is detected in apps like Zoom, Teams, Slack, Webex, or
            Google Meet, idle auto-clock-out is paused so calls do not get
            interrupted.
          </p>
          <p>
            This is meant to help with attendance, reminders, and reporting, not
            to capture screenshots or private content.
          </p>
        </div>
      </Card>
    </PageShell>
  </div>
</div>

<style>
  .about {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 0;
  }
  .page-body {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
  }
  .credits-list {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }
  .notes-list {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    color: var(--color-text-muted);
    font-size: var(--text-xs);
    line-height: var(--leading-relaxed);
  }
  .notes-list p {
    margin: 0;
  }
</style>
