<script lang="ts">
  import {
    APP_CREDITS,
    APP_LAST_UPDATED,
    APP_NAME,
    APP_VERSION,
  } from "../lib/app-meta";
  import { Card, MetaRow, PageHeader, PageShell } from "./globals/index.ts";

  let { onback } = $props<{ onback?: () => void }>();

  const releaseItems = [
    { label: "Product", value: APP_NAME },
    { label: "Version", value: `v${APP_VERSION}` },
    { label: "Last updated", value: APP_LAST_UPDATED },
    { label: "Company", value: "Arcodify" },
  ];
</script>

<div class="about">
  <PageHeader title="About" {onback} constrained />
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

      <Card title="Idle And Meetings" icon="clock">
        <div class="notes-list">
          <p>
            When there is no input for a while, ClankerClocker treats the
            session as idle and can warn before automatic clock-out.
          </p>
          <p>
            When it detects a meeting app or meeting window, automatic clock-out
            pauses so active calls are not interrupted.
          </p>
        </div>
      </Card>

      <Card title="What This App Records" icon="info">
        <div class="notes-list">
          <p>
            ClankerClocker records only the activity needed for attendance,
            reminders, and work reports.
          </p>
          <p>
            It records session start and end times, break timing, and idle
            activity so your work log stays accurate and the app can warn before
            an automatic clock-out.
          </p>
          <p>
            It records counts of keystrokes, mouse clicks, and mouse movement,
            plus the active app and window title to provide work context. It
            records counts, not the text you type.
          </p>
          <p>
            It may record network metadata such as process name, host, IP, and
            port for activity visibility and review.
          </p>
          <p>
            Meeting apps and window titles can be detected so automatic
            clock-out pauses during calls.
          </p>
          <p>
            It does not capture screenshots, typed text, passwords, tokens, or
            other private content.
          </p>
        </div>
      </Card>

      <Card title="Usage Notice" icon="info">
        <div class="notes-list">
          <p>
            By using ClankerClocker and clocking in, you acknowledge and agree
            that Arcodify may read and store the activity data described here
            for internal attendance, operations, and reporting.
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
