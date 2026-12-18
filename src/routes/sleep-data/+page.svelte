<script lang="ts">
  import { Tabs, TabItem } from "flowbite-svelte";
  import { onMount, tick } from "svelte";

  import { enhance } from "$app/forms";
  import type { PageProps } from "./$types";
  import Button from "#lib/components/Button.svelte";
  import SegmentedToggle from "#lib/components/SegmentedToggle.svelte";
  import Select from "#lib/components/Select.svelte";
  import { LONG_RANGE_THRESHOLD } from "#lib/constants.js";
  import { presetRange } from "#lib/date-range.js";
  import { formatValue } from "#lib/format.js";
  import { movingAverage } from "#lib/moving-average.js";
  import { getChartControls, saveChartControls } from "#lib/storage.js";
  import type { ChartControls, ChartData, ChartSeries, DataSource, TabNames } from "#lib/types.js";
  import { ticksEvery } from "#lib/ticks.js";

  import BreakdownChart from "./breakdown-chart.svelte";
  import MyChart from "./my-chart.svelte";
  import MyTabItemTitle from "./my-tab-item-title.svelte";

  let { data: pageData }: PageProps = $props();

  // A user with no records gets empty series, and the page shows an empty state instead of the charts.
  const noSeries: ChartSeries = {
    oldestDate: "",
    newestDate: "",
    events: [],
    hours: [],
    leak: [],
    mask: [],
    score: [],
    scoreBreakdown: { usage: [], ahi: [], mask: [], leak: [] },
  };
  const data = $derived(pageData.series ?? noSeries);

  // Date range and tab controls, persisted to local storage as one object.
  // The dates stay empty until onMount, which runs only in the browser.
  let chartControls: ChartControls = $state({
    startDate: "",
    endDate: "",
    selectedPreset: "last90",
    currentTab: "score",
  });
  let controlsRestored = $state(false);

  // Columns or areas, as in the Next app: columns below LONG_RANGE_THRESHOLD days, areas at or above it. Changing
  // the range resets it, and the Area/Columns toggle overrides it until then. It isn't saved.
  let useColumns = $state(true);

  // Whole days from one YYYY-MM-DD date to another.
  const daysBetween = (start: string, end: string) =>
    Math.round((new Date(end).getTime() - new Date(start).getTime()) / (24 * 60 * 60 * 1000));
  const isLongRange = $derived(daysBetween(chartControls.startDate, chartControls.endDate) >= LONG_RANGE_THRESHOLD);

  function resetChartTypeForRange() {
    useColumns = !isLongRange;
  }

  onMount(() => {
    const stored = getChartControls();
    if (stored) chartControls = stored;
    // Recompute preset ranges so they move forward when newer data arrives.
    applyPreset();
    resetChartTypeForRange();
    controlsRestored = true;
  });

  // Save on every change, but not before the stored controls are restored.
  $effect(() => {
    if (!controlsRestored) return;
    saveChartControls($state.snapshot(chartControls));
  });

  function applyPreset() {
    if (!pageData.series) return;
    const range = presetRange(chartControls.selectedPreset, data.oldestDate, data.newestDate);
    if (range) {
      chartControls.startDate = range.startDate;
      chartControls.endDate = range.endDate;
    }
  }

  // The date inputs: a shadow at rest and, on focus, the accent ring SegmentedToggle uses, as in the Next app. It's
  // focus:, not focus-visible:, because Safari focuses the month/day/year fields inside a date input and then doesn't
  // match :focus-visible on the input.
  const dateInputClass =
    "rounded border-gray-300 text-sm shadow-sm focus:shadow-none focus:ring-2 focus:ring-accent-600 focus:ring-offset-2 focus:outline-none";

  // Keeps a YYYY-MM-DD date within [min, max]. ISO dates compare correctly as strings.
  const clampDate = (date: string, min: string, max: string) => (date < min ? min : date > max ? max : date);

  // The data-source form. The toggle shows the new choice at once (`pendingSource`) and is disabled until
  // the action has run and `load` has returned the new data. The counterpart of Next's useOptimistic and
  // useTransition in data-source-toggle.tsx.
  let sourceForm: HTMLFormElement | undefined = $state();
  let pendingSource: DataSource | null = $state(null);
  const shownSource = $derived(pendingSource ?? pageData.dataSource);

  async function handleSourceChange(value: string) {
    pendingSource = value === "json" ? "json" : "supabase";
    // Submit once Svelte has updated the hidden input's value.
    await tick();
    sourceForm?.requestSubmit();
  }

  function handlePresetChange() {
    applyPreset();
    resetChartTypeForRange();
  }

  function handleTabClick(tabName: TabNames) {
    chartControls.currentTab = tabName;
    // As in the Next app, a long range goes back to areas when the tab changes.
    if (isLongRange) useColumns = false;
  }

  function handleCustomDateChange() {
    chartControls.selectedPreset = "custom";
    resetChartTypeForRange();
  }

  // Filter data based on selected date range
  const startTs = $derived(new Date(chartControls.startDate).getTime());
  const endTs = $derived(new Date(chartControls.endDate).getTime());
  const dateFilter = (point: ChartData): boolean => {
    const ts = point.date.getTime();
    return ts >= startTs && ts <= endTs;
  };
  const filteredData = $derived({
    events: data.events.filter(dateFilter),
    hours: data.hours.filter(dateFilter),
    leak: data.leak.filter(dateFilter),
    mask: data.mask.filter(dateFilter),
    score: data.score.filter(dateFilter),
    scoreBreakdown: {
      usage: data.scoreBreakdown.usage.filter(dateFilter),
      ahi: data.scoreBreakdown.ahi.filter(dateFilter),
      mask: data.scoreBreakdown.mask.filter(dateFilter),
      leak: data.scoreBreakdown.leak.filter(dateFilter),
    },
  });

  const minDate = $derived(data.oldestDate);
  const maxDate = $derived(data.newestDate);

  // Trailing 7-night mean, the same as the Next app's.
  const weeklyMovingAverageData = $derived({
    events: movingAverage(filteredData.events, 7),
    hours: movingAverage(filteredData.hours, 7),
    leak: movingAverage(filteredData.leak, 7),
    mask: movingAverage(filteredData.mask, 7),
    score: movingAverage(filteredData.score, 7),
  });

  function last(data: ChartData[]) {
    if (!data || data.length === 0) return 0;
    return data[data.length - 1].value;
  }

  const lastMovingAverageDataPoint = $derived({
    events: last(weeklyMovingAverageData.events),
    hours: last(weeklyMovingAverageData.hours),
    leak: last(weeklyMovingAverageData.leak),
    mask: last(weeklyMovingAverageData.mask),
    score: last(weeklyMovingAverageData.score),
  });
</script>

{#snippet sourceToggle()}
  {#if pageData.canSwitchSource}
    <form
      bind:this={sourceForm}
      method="POST"
      action="?/setDataSource"
      use:enhance={() => {
        return async ({ update }) => {
          // update() re-runs `load` (invalidateAll), so the page now has the new source's data.
          await update();
          pendingSource = null;
          // The new source can cover different dates, so keep the controls but clamp the range to it.
          chartControls.startDate = clampDate(chartControls.startDate, minDate, maxDate);
          chartControls.endDate = clampDate(chartControls.endDate, minDate, maxDate);
        };
      }}
    >
      <input type="hidden" name="dataSource" value={shownSource} />
      <SegmentedToggle
        label="Data Source"
        options={[
          { label: "Supabase", value: "supabase" },
          { label: "JSON", value: "json" },
        ]}
        value={shownSource}
        onChange={handleSourceChange}
        disabled={pendingSource !== null}
      />
    </form>
  {/if}
{/snippet}

{#snippet signOutForm()}
  <form method="POST" action="/login?/signOut" use:enhance>
    <Button type="submit" variant="secondary">Sign out</Button>
  </form>
{/snippet}

{#if !pageData.series}
  <div class="flex min-h-[60vh] flex-col items-center justify-center gap-4">
    <p class="text-gray-700">No sleep data yet.</p>
    {@render sourceToggle()}
    {@render signOutForm()}
  </div>
{:else}
  <div>
    <!-- Date Range Controls -->
    <div class="mb-6 rounded-lg p-4">
      <h1 class="mb-4 text-xl font-bold text-accent-500">
        {pageData.showOwnerName ? "Kevin’s " : ""}<span class="text-accent-600">
          Resmed <span class="font-normal">my</span>Air
        </span>
        Sleep Data
        {#if pageData.dataSource === "json"}
          <span class="ml-2 rounded bg-accent-100 px-1.5 py-0.5 align-middle text-xs font-semibold text-accent-700">
            JSON
          </span>
        {/if}
      </h1>
      <div class="flex flex-row items-start gap-4">
        <Select
          id="preset-range"
          name="Date Range"
          autocomplete="off"
          bind:value={chartControls.selectedPreset}
          onchange={handlePresetChange}
          selectClass="min-w-[180px]"
        >
          <option value="last30">Last 30 Days</option>
          <option value="last60">Last 60 Days</option>
          <option value="last90">Last 90 Days</option>
          <option value="last180">Last 180 Days</option>
          <option value="last365">Last 365 Days</option>
          <option value="lastMonth">Last Calendar Month</option>
          <option value="lastYear">Last Calendar Year</option>
          <option value="thisMonth">This Calendar Month</option>
          <option value="thisYear">This Calendar Year</option>
          <option value="allTime">All Days</option>
          <option value="custom">Custom Range →</option>
        </Select>
        <div class="flex items-center gap-3">
          <label for="start-date" class="text-sm font-medium whitespace-nowrap text-gray-700">Start Date</label>
          <input
            type="date"
            id="start-date"
            class={dateInputClass}
            bind:value={chartControls.startDate}
            onchange={handleCustomDateChange}
            min={minDate}
            max={maxDate}
          />
        </div>
        <div class="flex items-center gap-3">
          <label for="end-date" class="text-sm font-medium whitespace-nowrap text-gray-700">End Date</label>
          <input
            type="date"
            id="end-date"
            class={dateInputClass}
            bind:value={chartControls.endDate}
            onchange={handleCustomDateChange}
            min={minDate}
            max={maxDate}
          />
        </div>
        <SegmentedToggle
          label="Chart Type"
          options={[
            { label: "Area", value: "area" },
            { label: "Columns", value: "columns" },
          ]}
          value={useColumns ? "columns" : "area"}
          onChange={() => (useColumns = !useColumns)}
        />
        <!-- The data source toggle and sign out sit together at the right end of the row. -->
        <div class="ml-auto flex items-center gap-4">
          {@render sourceToggle()}
          {@render signOutForm()}
        </div>
      </div>
    </div>

    <div class="flex flex-col">
      <!-- Keyboard focus on a tab: a 2px outline just inside the edge, in the tab's color, as in the Next app. -->
      <Tabs tabStyle="underline" class="flex-nowrap pl-10" classes={{ content: "rounded-b-lg bg-gray-50 p-4 pt-6" }}>
        <TabItem
          open={chartControls.currentTab === "hours"}
          class="pr-4"
          activeClass="p-4 border-b-4 border-hours/80 rounded-t-2xl"
          inactiveClass="border-b-4 border-transparent p-4 rounded-t-2xl hover:border-gray-300"
          classes={{ button: "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-hours" }}
          onclick={() => handleTabClick("hours")}
        >
          {#snippet titleSlot()}
            <MyTabItemTitle name="hours" title="Usage Hours" />
          {/snippet}

          <!-- 1. USAGE HOURS Chart // totalUsage is USAGE HOURS -->
          <div class="m-4">
            <div class="h-[60vh]">
              <MyChart
                chartType={useColumns ? "columns" : "area"}
                axisFormatFn={(d) => `${Math.floor(d / 60)}`}
                classes={{
                  bars: "fill-hours/70",
                  spline: "stroke-hours invert",
                  text: "fill-hours stroke-hours/60 text-xs invert",
                }}
                data={filteredData.hours}
                leftAxisLabel="Hours"
                lastMovingAverageDataPoint={lastMovingAverageDataPoint.hours}
                splineData={weeklyMovingAverageData.hours}
                valueFormatFn={formatValue.hours}
                yTicks={ticksEvery(120)}
              />
            </div>
          </div>
        </TabItem>
        <TabItem
          open={chartControls.currentTab === "leak"}
          class="px-4"
          activeClass="p-4 border-b-4 border-leak/80 rounded-t-2xl"
          inactiveClass="border-b-4 border-transparent p-4 rounded-t-2xl hover:border-gray-300"
          classes={{ button: "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-leak" }}
          onclick={() => handleTabClick("leak")}
        >
          {#snippet titleSlot()}
            <MyTabItemTitle name="leak" title="Mask Seal" />
          {/snippet}

          <!-- 2. MASK SEAL Chart // leakPercentile is MASK SEAL // -->
          <div class="m-4">
            <div class="h-[60vh]">
              <MyChart
                chartType={useColumns ? "columns" : "area"}
                classes={{
                  bars: "fill-leak/70",
                  spline: "stroke-leak invert-60",
                  text: "stroke-leak/70 fill-leak text-xs invert-60",
                }}
                data={filteredData.leak}
                lastMovingAverageDataPoint={lastMovingAverageDataPoint.leak}
                axisFormatFn={(d) => d.toFixed(0)}
                leftAxisLabel="Leak (L/min)"
                splineData={weeklyMovingAverageData.leak}
                threshold={{ value: 24, label: "Threshold 24 L/min" }}
                valueFormatFn={formatValue.leak}
                yTicks={ticksEvery(10)}
              />
            </div>
          </div>
        </TabItem>

        <!-- EVENTS -->
        <TabItem
          open={chartControls.currentTab === "events"}
          class="px-4"
          activeClass="p-4 border-b-4 border-events/80 rounded-t-2xl"
          inactiveClass="border-b-4 border-transparent p-4 rounded-t-2xl hover:border-gray-300"
          classes={{ button: "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-events" }}
          onclick={() => handleTabClick("events")}
        >
          {#snippet titleSlot()}
            <MyTabItemTitle name="events" title="Events" />
          {/snippet}

          <!-- 3. EVENTS Chart // events is EVENTS //   -->
          <div class="m-4">
            <div class="h-[60vh]">
              <MyChart
                chartType={useColumns ? "columns" : "area"}
                classes={{
                  bars: "fill-events/70",
                  spline: "stroke-events invert-60",
                  text: "fill-events stroke-events/70 text-xs invert-60",
                }}
                data={filteredData.events}
                lastMovingAverageDataPoint={lastMovingAverageDataPoint.events}
                axisFormatFn={(d) => d.toFixed(1)}
                leftAxisLabel="Events/hour"
                yTicks={ticksEvery(1)}
                splineData={weeklyMovingAverageData.events}
                valueFormatFn={formatValue.events}
              />
            </div>
          </div>
        </TabItem>

        <!-- MASK ON/OFF -->
        <TabItem
          open={chartControls.currentTab === "mask"}
          class="px-4"
          activeClass="p-4 border-b-4 border-mask/80 rounded-t-2xl"
          inactiveClass="border-b-4 border-transparent p-4 rounded-t-2xl hover:border-gray-300"
          classes={{ button: "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-mask" }}
          onclick={() => handleTabClick("mask")}
        >
          {#snippet titleSlot()}
            <MyTabItemTitle name="mask" title="Mask On/Off" />
          {/snippet}

          <!-- 4. MASK ON/OFF Chart // maskPairCount is MASK ON/OFF -->
          <div class="m-4">
            <div class="h-[60vh]">
              <MyChart
                chartType={useColumns ? "columns" : "area"}
                classes={{
                  bars: "fill-mask/70",
                  spline: "stroke-mask invert-60",
                  text: "stroke-mask/60 fill-mask text-xs invert-60",
                }}
                data={filteredData.mask}
                lastMovingAverageDataPoint={lastMovingAverageDataPoint.mask}
                axisFormatFn={(d) => d.toFixed(0)}
                leftAxisLabel="On/Off"
                yTicks={ticksEvery(2)}
                splineData={weeklyMovingAverageData.mask}
                valueFormatFn={formatValue.mask}
              />
            </div>
          </div>
        </TabItem>

        <!-- SCORE -->
        <TabItem
          open={chartControls.currentTab === "score"}
          class="px-4"
          activeClass="p-4 border-b-4 border-score/80 rounded-t-2xl"
          inactiveClass="border-b-4 border-transparent p-4 rounded-t-2xl hover:border-gray-300"
          classes={{ button: "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-score" }}
          onclick={() => handleTabClick("score")}
        >
          {#snippet titleSlot()}
            <MyTabItemTitle name="score" title="myAir Score" />
          {/snippet}

          <!--5. MYAIR SCORE Chart // sleepScore is MYAIR SCORE -->
          <div class="m-4">
            <div class="h-[60vh]">
              <MyChart
                chartType={useColumns ? "columns" : "area"}
                classes={{
                  bars: "fill-score/80",
                  spline: "stroke-score invert",
                  text: "fill-score stroke-score/60 text-xs invert",
                }}
                data={filteredData.score}
                lastMovingAverageDataPoint={lastMovingAverageDataPoint.score}
                axisFormatFn={(d) => d.toFixed(0)}
                leftAxisLabel="Sleep Score"
                yDomain={[0, 100]}
                yTicks={[0, 20, 40, 60, 80, 100]}
                splineData={weeklyMovingAverageData.score}
                valueFormatFn={formatValue.score}
              />
            </div>
          </div>
        </TabItem>

        <!-- SCORE BREAKDOWN -->
        <TabItem
          open={chartControls.currentTab === "scoreBreakdown"}
          class="pl-4"
          activeClass="p-4 border-b-4 border-score/80 rounded-t-2xl"
          inactiveClass="border-b-4 border-transparent p-4 rounded-t-2xl hover:border-gray-300"
          classes={{ button: "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-score" }}
          onclick={() => handleTabClick("scoreBreakdown")}
        >
          {#snippet titleSlot()}
            <MyTabItemTitle name="score" title="(Breakdown)" />
          {/snippet}

          <!-- 6. SCORE BREAKDOWN Chart // usageScore, ahiScore, maskScore and leakScore stacked -->
          <div class="m-4">
            <div class="h-[60vh]">
              <BreakdownChart
                chartType={useColumns ? "columns" : "area"}
                components={filteredData.scoreBreakdown}
                movingAverage={weeklyMovingAverageData.score}
              />
            </div>
          </div>
        </TabItem>
      </Tabs>
    </div>
  </div>
{/if}
