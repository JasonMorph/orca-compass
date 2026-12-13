<script setup lang="ts">
import siteStats from '../../../site-stats.json'
import { formatDownloads } from '../../site-stats'

defineProps<{ screen?: boolean }>()

const downloads = formatDownloads(siteStats.downloads)
const downloadsLabel = downloads.endsWith('+') ? `Over ${downloads.slice(0, -1)} downloads` : `${downloads} downloads`
</script>

<template>
  <ul class="nav-stats" :class="{ 'nav-stats--screen': screen }" aria-label="OrcaCompass downloads and GitHub" role="list">
    <li>
      <span class="nav-stats__stat" :title="downloadsLabel" :aria-label="downloadsLabel">
        <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
          <path d="M10 2.5v9m-3.5-3.5 3.5 3.5L13.5 8M3.5 12.5v4h13v-4" />
        </svg>
        {{ downloads }}
      </span>
    </li>
    <li>
      <a href="https://github.com/manomilano/orca-compass" title="Star OrcaCompass on GitHub">
        <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
          <path d="m10 2.5 2.3 4.7 5.2.8-3.8 3.7.9 5.3-4.6-2.5-4.6 2.5.9-5.3L2.5 8l5.2-.8Z" />
        </svg>
        Star<span class="oc-sr-only"> OrcaCompass on GitHub</span>
      </a>
    </li>
  </ul>
</template>

<style scoped>
.nav-stats {
  display: none;
  align-items: center;
  flex: none;
  gap: var(--oc-space-1);
  margin-inline-start: var(--oc-space-3);
  padding-inline-start: var(--oc-space-2);
  border-inline-start: var(--oc-border-hair) solid var(--oc-color-rule);
  font-size: var(--oc-text-sm);
  line-height: 1.5;
  list-style: none;
}

.nav-stats__stat,
.nav-stats a {
  display: inline-flex;
  align-items: center;
  gap: var(--oc-space-1);
  min-height: 34px;
  padding-inline: var(--oc-space-2);
  border-radius: var(--oc-radius-md);
  color: var(--oc-color-text-muted);
  font-weight: 500;
  text-decoration: none;
  white-space: nowrap;
}

.nav-stats a {
  transition:
    background-color var(--oc-duration-fast) var(--oc-ease-out),
    color var(--oc-duration-fast) var(--oc-ease-out);
}

.nav-stats a:hover {
  background-color: var(--oc-color-bg-soft);
  color: var(--oc-color-text);
}

.nav-stats svg {
  flex: none;
  width: 16px;
  height: 16px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.nav-stats--screen {
  display: flex;
  justify-content: center;
  margin: var(--oc-space-5) 0 0;
  padding: var(--oc-space-3) 0 0;
  border-inline-start: 0;
  border-top: var(--oc-border-hair) solid var(--oc-color-rule);
}

.nav-stats--screen .nav-stats__stat,
.nav-stats--screen a {
  min-height: 44px;
}

@media (min-width: 768px) {
  .nav-stats:not(.nav-stats--screen) {
    display: flex;
  }

  .nav-stats--screen {
    display: none;
  }
}
</style>
