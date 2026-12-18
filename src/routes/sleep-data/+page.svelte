<script lang="ts">
  import { blur } from "d3-array";
  import { Tabs, TabItem } from "flowbite-svelte";
  import { onMount, tick } from "svelte";
  import { SvelteDate } from "svelte/reactivity";

  import { enhance } from "$app/forms";
  import type { PageProps } from "./$types";
  import Button from "#lib/components/Button.svelte";
  import SegmentedToggle from "#lib/components/SegmentedToggle.svelte";
  import { presetRange, toISODate } from "#lib/date-range.js";
  import { getChartControls, saveChartControls } from "#lib/storage.js";
  import type { ChartControls, ChartData, DataSource, TabNames } from "#lib/types.js";
  import { ticksEvery } from "#lib/ticks.js";

  import MyChart from "./my-chart.svelte";
  import MyTabItemTitle from "./my-tab-item-title.svelte";

  let { data: pageData }: PageProps = $props();

  // A user with no records gets empty series, and the page shows an empty state instead of the charts.
  const noSeries = {
    oldestDate: new Date(),
    newestDate: new Date(),
    eventsData: [],
    leakPercentileData: [],
    maskPairCountData: [],
    sleepScoreData: [],
    totalUsageData: [],
  };
  const data = $derived(pageData.series ?? noSeries);

  // Date range and tab controls, persisted to local storage as one object.
  // The dates stay empty until onMount, which runs only in the browser.
  let chartControls: ChartControls = $state({
    startDate: "",
    endDate: "",
    selectedPreset: "last60",
    currentTab: "hours",
  });
  let controlsRestored = $state(false);

  onMount(() => {
    const stored = getChartControls();
    if (stored) chartControls = stored;
    // Recompute preset ranges so they move forward when newer data arrives.
    applyPreset();
    controlsRestored = true;
  });

  // Save on every change, but not before the stored controls are restored.
  $effect(() => {
    if (!controlsRestored) return;
    saveChartControls($state.snapshot(chartControls));
  });

  function applyPreset() {
    const range = presetRange(chartControls.selectedPreset, data.oldestDate, data.newestDate);
    if (range) {
      chartControls.startDate = range.startDate;
      chartControls.endDate = range.endDate;
    }
  }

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

  function handleTabClick(tabName: TabNames) {
    chartControls.currentTab = tabName;
  }

  function handleCustomDateChange() {
    chartControls.selectedPreset = "custom";
  }

  // Filter data based on selected date range
  const dateFilter = (d: { date: string | number | Date }): boolean => {
    const date = new SvelteDate(d.date);
    return date >= new SvelteDate(chartControls.startDate) && date <= new SvelteDate(chartControls.endDate);
  };
  const filteredData = $derived({
    eventsData: data.eventsData.filter(dateFilter),
    leakPercentileData: data.leakPercentileData.filter(dateFilter),
    maskPairCountData: data.maskPairCountData.filter(dateFilter),
    sleepScoreData: data.sleepScoreData.filter(dateFilter),
    totalUsageData: data.totalUsageData.filter(dateFilter),
  });

  const minDate = $derived(toISODate(data.oldestDate));
  const maxDate = $derived(toISODate(data.newestDate));

  function blurred(data: ChartData[], windowSize: number) {
    const blurredValues = blur(
      data.map((d) => d.value),
      windowSize,
    );
    return data.map((d, i) => ({
      ...d,
      value: blurredValues[i] || d.value, // Maintain original value if no blur
    }));
  }

  const movingAverage = (data: ChartData[], windowSize: number) => {
    return data.map((row, index, total) => {
      const start = Math.max(0, index - windowSize);
      const end = index;
      const subset = total.slice(start, end + 1);
      const sum = subset.reduce((a, b) => {
        return a + b.value;
      }, 0);
      return {
        group: row.group,
        date: row.date,
        value: sum / subset.length,
      };
    });
  };

  const blurredMovingAverage = (data: ChartData[], windowSize: number) => {
    const ma = movingAverage(data, windowSize);
    const b = blurred(ma, 0.5);
    return b;
  };

  const weeklyMovingAverageData = $derived({
    eventsData: blurredMovingAverage(filteredData.eventsData, 7),
    leakPercentileData: blurredMovingAverage(filteredData.leakPercentileData, 7),
    maskPairCountData: blurredMovingAverage(filteredData.maskPairCountData, 7),
    sleepScoreData: blurredMovingAverage(filteredData.sleepScoreData, 7),
    totalUsageData: blurredMovingAverage(filteredData.totalUsageData, 7),
  });

  function last(data: ChartData[]) {
    if (!data || data.length === 0) return 0;
    return data[data.length - 1].value;
  }

  const lastMovingAverageDataPoint = $derived({
    events: last(weeklyMovingAverageData.eventsData),
    leak: last(weeklyMovingAverageData.leakPercentileData),
    mask: last(weeklyMovingAverageData.maskPairCountData),
    score: last(weeklyMovingAverageData.sleepScoreData),
    usage: last(weeklyMovingAverageData.totalUsageData),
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
        <div class="flex items-center gap-3">
          <label for="preset-range" class="text-sm font-semibold text-primary">Date Range</label>
          <select
            id="preset-range"
            class="rounded border-gray-300 text-sm shadow-sm focus:border-blue-500 focus:ring-blue-500"
            bind:value={chartControls.selectedPreset}
            onchange={applyPreset}
          >
            <option value="last30">Last 30 Days</option>
            <option value="last60">Last 60 Days</option>
            <option value="last90">Last 90 Days</option>
            <option value="last180">Last 180 Days</option>
            <option value="lastMonth">Last Calendar Month</option>
            <option value="lastYear">Last Calendar Year</option>
            <option value="thisMonth">This Calendar Month</option>
            <option value="thisYear">This Calendar Year</option>
            <option value="allTime">All Days</option>
            <option value="custom">Custom Range →</option>
          </select>
        </div>
        <div class="flex items-center gap-3">
          <label for="start-date" class="text-sm font-medium text-gray-700">Start Date</label>
          <input
            type="date"
            id="start-date"
            class="rounded border-gray-300 text-sm shadow-sm focus:border-blue-500 focus:ring-blue-500"
            bind:value={chartControls.startDate}
            onchange={handleCustomDateChange}
            min={minDate}
            max={maxDate}
          />
        </div>
        <div class="flex items-center gap-3">
          <label for="end-date" class="text-sm font-medium text-gray-700">End Date</label>
          <input
            type="date"
            id="end-date"
            class="rounded border-gray-300 text-sm shadow-sm focus:border-blue-500 focus:ring-blue-500"
            bind:value={chartControls.endDate}
            onchange={handleCustomDateChange}
            min={minDate}
            max={maxDate}
          />
        </div>
        {@render sourceToggle()}
        <div class="ml-auto">{@render signOutForm()}</div>
      </div>
    </div>

    <div class="flex flex-col">
      <Tabs tabStyle="underline" class="flex-nowrap pl-10" classes={{ content: "rounded-b-lg bg-gray-50 p-4 pt-6" }}>
        <TabItem
          open={chartControls.currentTab === "hours"}
          class="pr-4"
          activeClass="p-4 border-b-4 border-hours/80"
          inactiveClass="border-b-4 border-transparent p-4 hover:border-gray-300"
          onclick={() => handleTabClick("hours")}
        >
          {#snippet titleSlot()}
            <MyTabItemTitle name="hours" title="Usage Hours" />
          {/snippet}

          <!-- 1. USAGE HOURS Chart // totalUsage is USAGE HOURS -->
          <div class="m-4">
            <div class="h-[60vh]">
              <MyChart
                axisFormatFn={(d) => `${Math.floor(d / 60)}`}
                classes={{
                  bars: "fill-hours/70",
                  spline: "stroke-hours invert",
                  text: "fill-hours stroke-hours/60 text-xs invert",
                }}
                data={filteredData.totalUsageData}
                leftAxisLabel="Hours"
                lastMovingAverageDataPoint={lastMovingAverageDataPoint.usage}
                splineData={weeklyMovingAverageData.totalUsageData}
                valueFormatFn={(value) => `${Math.floor(value / 60)}hrs ${value % 60}mins`}
                yTicks={ticksEvery(120)}
              />
            </div>
          </div>
        </TabItem>
        <TabItem
          open={chartControls.currentTab === "leak"}
          class="px-4"
          activeClass="p-4 border-b-4 border-seal/80"
          inactiveClass="border-b-4 border-transparent p-4 hover:border-gray-300"
          onclick={() => handleTabClick("leak")}
        >
          {#snippet titleSlot()}
            <MyTabItemTitle name="leak" title="Mask Seal" />
          {/snippet}

          <!-- 2. MASK SEAL Chart // leakPercentile is MASK SEAL // -->
          <div class="m-4">
            <div class="h-[60vh]">
              <MyChart
                classes={{
                  bars: "fill-seal/70",
                  spline: "stroke-seal invert-60",
                  text: "stroke-seal/70 fill-seal text-xs invert-60",
                }}
                data={filteredData.leakPercentileData}
                lastMovingAverageDataPoint={lastMovingAverageDataPoint.leak}
                axisFormatFn={(d) => d.toFixed(0)}
                leftAxisLabel="Leak (L/min)"
                splineData={weeklyMovingAverageData.leakPercentileData}
                threshold={{ value: 24, label: "Threshold 24 L/min" }}
                valueFormatFn={(value) => `${value} L/min`}
                yTicks={ticksEvery(10)}
              />
            </div>
          </div>
        </TabItem>

        <!-- EVENTS -->
        <TabItem
          open={chartControls.currentTab === "events"}
          class="px-4"
          activeClass="p-4 border-b-4 border-events/80"
          inactiveClass="border-b-4 border-transparent p-4 hover:border-gray-300"
          onclick={() => handleTabClick("events")}
        >
          {#snippet titleSlot()}
            <MyTabItemTitle name="events" title="Events" />
          {/snippet}

          <!-- 3. EVENTS Chart // events is EVENTS //   -->
          <div class="m-4">
            <div class="h-[60vh]">
              <MyChart
                classes={{
                  bars: "fill-events/70",
                  spline: "stroke-events invert-60",
                  text: "fill-events stroke-events/70 text-xs invert-60",
                }}
                data={filteredData.eventsData}
                lastMovingAverageDataPoint={lastMovingAverageDataPoint.events}
                axisFormatFn={(d) => d.toFixed(1)}
                leftAxisLabel="Events/hour"
                yTicks={ticksEvery(1)}
                splineData={weeklyMovingAverageData.eventsData}
                valueFormatFn={(value) => `${value} events/hour`}
              />
            </div>
          </div>
        </TabItem>

        <!-- MASK ON/OFF -->
        <TabItem
          open={chartControls.currentTab === "mask"}
          class="px-4"
          activeClass="p-4 border-b-4 border-mask/80"
          inactiveClass="border-b-4 border-transparent p-4 hover:border-gray-300"
          onclick={() => handleTabClick("mask")}
        >
          {#snippet titleSlot()}
            <MyTabItemTitle name="mask" title="Mask On/Off" />
          {/snippet}

          <!-- 4. MASK ON/OFF Chart // maskPairCount is MASK ON/OFF -->
          <div class="m-4">
            <div class="h-[60vh]">
              <MyChart
                classes={{
                  bars: "fill-mask/70",
                  spline: "stroke-mask invert-60",
                  text: "stroke-mask/60 fill-mask text-xs invert-60",
                }}
                data={filteredData.maskPairCountData}
                lastMovingAverageDataPoint={lastMovingAverageDataPoint.mask}
                axisFormatFn={(d) => d.toFixed(0)}
                leftAxisLabel="On/Off"
                yTicks={ticksEvery(2)}
                splineData={weeklyMovingAverageData.maskPairCountData}
                valueFormatFn={(value) => `${value} times`}
              />
            </div>
          </div>
        </TabItem>

        <!-- SCORE -->
        <TabItem
          open={chartControls.currentTab === "score"}
          class="pl-4"
          activeClass="p-4 border-b-4 border-score/80"
          inactiveClass="border-b-4 border-transparent p-4 hover:border-gray-300"
          onclick={() => handleTabClick("score")}
        >
          {#snippet titleSlot()}
            <MyTabItemTitle name="score" title="myAir Score" />
          {/snippet}

          <!--5. MYAIR SCORE Chart // sleepScore is MYAIR SCORE -->
          <div class="m-4">
            <div class="h-[60vh]">
              <MyChart
                classes={{
                  bars: "fill-score/80",
                  spline: "stroke-score invert",
                  text: "fill-score stroke-score/60 text-xs invert",
                }}
                data={filteredData.sleepScoreData}
                lastMovingAverageDataPoint={lastMovingAverageDataPoint.score}
                axisFormatFn={(d) => d.toFixed(0)}
                leftAxisLabel="Sleep Score"
                yDomain={[0, 100]}
                yTicks={[0, 20, 40, 60, 80, 100]}
                splineData={weeklyMovingAverageData.sleepScoreData}
                valueFormatFn={(value) => `${value}/100`}
              />
            </div>
          </div>
        </TabItem>
      </Tabs>
    </div>
  </div>
{/if}
