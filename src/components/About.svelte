<script lang="ts">
  import {
    APP_CREDITS,
    APP_LAST_UPDATED,
    APP_NAME,
    APP_VERSION,
  } from "../lib/app-meta";
  import {
    Card,
    PageHeader,
    PageShell,
    PropertyList,
  } from "./globals/index.ts";

  let { onback } = $props<{ onback?: () => void }>();
  const releaseItems = [
    { label: "Version", value: `v${APP_VERSION}` },
    { label: "Last updated", value: APP_LAST_UPDATED },
    { label: "Company", value: "Arcodify" },
  ];
</script>

<div class="about">
  <PageHeader title="About" tag={`v${APP_VERSION}`} {onback} />
  <div class="page-body">
    <PageShell size="full" padding="md" gap="md">
      <section class="hero">
        <span class="eyebrow">Application Information</span>
        <h2>{APP_NAME}</h2>
        <p>
          A focused desktop tool for attendance tracking, activity summaries,
          and reminder workflows for the Arcodify team.
        </p>
      </section>

      <Card title="Release" icon="info">
        <PropertyList items={releaseItems} />
      </Card>

      <Card title="Credits" icon="user">
        <div class="credits">
          {#each APP_CREDITS as credit}
            <div class="credit-row">
              <span class="credit-role">{credit.role}</span>
              <strong>{credit.name}</strong>
              {#if credit.detail}<span class="credit-detail">
                  {credit.detail}
                </span>{/if}
            </div>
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

      <Card title="What This App Records" icon="info" variant="outline">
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
  .hero {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    padding: var(--space-4);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
    background: var(--color-primary-subtle);
  }
  .eyebrow {
    color: var(--color-primary-text);
    font-size: var(--text-3xs);
    font-weight: var(--font-weight-semibold);
    letter-spacing: var(--tracking-wide);
  }
  .hero h2 {
    font-size: var(--text-2xl);
  }
  .hero p {
    margin: 0;
    max-width: 62ch;
    color: var(--color-text-muted);
    font-size: var(--text-xs);
    line-height: var(--leading-relaxed);
  }
  .credits {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-3);
  }
  .credit-row {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    padding: var(--space-3);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    background: var(--color-surface-sunken);
  }
  .credit-role {
    color: var(--color-text-muted);
    font-size: var(--text-3xs);
    font-weight: var(--font-weight-semibold);
    letter-spacing: var(--tracking-wide);
  }
  .credit-row strong {
    color: var(--color-text);
    font-size: var(--text-xs);
  }
  .credit-detail {
    color: var(--color-text-muted);
    font-size: var(--text-2xs);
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
  @media (max-width: 24rem) {
    .credits {
      grid-template-columns: 1fr;
    }
  }
</style>
