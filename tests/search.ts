import { test } from "node:test";
import assert from "node:assert/strict";
import { TestWorkflowEnvironment } from "@temporalio/testing";
import { Worker } from "@temporalio/worker";
import { Context } from "@temporalio/activity";
import { CancelledFailure, WorkflowFailedError } from "@temporalio/client";
import { compare, type Supplier, type Hotel } from "../server/model";
import type { searchHotels } from "../server/workflows";
import { randomUUID } from "node:crypto";
const hotel = (price: number) => ({
  hotelId: String(price),
  name: "Hotel " + price,
  price,
});
const low = [hotel(130), hotel(80)],
  high = [hotel(100)];
type List = Hotel[] | null;
const scenarios: [string, List, List, string][] = [
  ["A cheaper", low, high, "A"],
  ["B cheaper", high, low, "B"],
  ["tie", low, low, "A"],
  ["A fails", null, low, "B"],
  ["both fail", null, null, "Suppliers unavailable"],
  ["one empty", low, [], "A"],
  ["both empty", [], [], "No hotels found"],
];
for (const [name, a, b, expected] of scenarios)
  test(name, () => {
    const result = compare(a, b);
    if (expected === "A" || expected === "B")
      assert.deepEqual(result, {
        offer: { ...hotel(80), supplier: expected },
        partial: !a || !b,
      });
    else assert.deepEqual(result, { error: expected });
  });

test("Temporal integration", async (t) => {
  const env = await TestWorkflowEnvironment.createLocal({
    server: {
      executable: process.env.TEMPORAL_CLI
        ? { type: "existing-path", path: process.env.TEMPORAL_CLI }
        : undefined,
    },
  });
  try {
    const taskQueue = "tests";
    let lists: Record<Supplier, List> = { A: low, B: high };
    let mode = "",
      attempts = 0;
    const started = Promise.withResolvers<void>();
    const stopped = Promise.withResolvers<void>();
    const worker = await Worker.create({
      taskQueue,
      connection: env.nativeConnection,
      workflowsPath: require.resolve("../server/workflows"),
      maxHeartbeatThrottleInterval: 100,
      activities: {
        async fetchRates(id: Supplier) {
          const ctx = Context.current();
          if (id === "A") {
            attempts++;
            if (mode === "retry" && ctx.info.attempt < 3)
              throw Error("transient");
            if (mode === "slow" || mode === "cancel") {
              if (mode === "cancel") started.resolve();
              const timer = setInterval(() => ctx.heartbeat(), 100);
              try {
                await ctx.sleep(10000);
              } finally {
                clearInterval(timer);
                if (mode === "slow" && ctx.cancellationSignal.aborted)
                  stopped.resolve();
              }
            }
          }
          if (!lists[id]) throw Error("unavailable");
          return lists[id];
        },
      },
    });
    const start = () =>
      env.client.workflow.start<typeof searchHotels>("searchHotels", {
        taskQueue,
        workflowId: randomUUID(),
        args: [
          { city: "Mumbai", checkIn: "2030-03-01", checkOut: "2030-03-02" },
        ],
        workflowExecutionTimeout: "15s",
      });
    await worker.runUntil(async () => {
      for (const [name, A, B] of scenarios)
        await t.test(name, async () => {
          lists = { A, B };
          assert.deepEqual(await (await start()).result(), compare(A, B));
        });
      lists = { A: low, B: high };
      await t.test("retry twice", async () => {
        mode = "retry";
        attempts = 0;
        assert.deepEqual(await (await start()).result(), compare(low, high));
        assert.equal(attempts, 3);
      });
      await t.test("cut off slow A", { timeout: 9000 }, async () => {
        mode = "slow";
        assert.deepEqual(await (await start()).result(), compare(null, high));
        await stopped.promise;
      });
      await t.test("cancel during search", { timeout: 6000 }, async () => {
        mode = "cancel";
        const handle = await start();
        await started.promise;
        await handle.cancel();
        await assert.rejects(
          handle.result(),
          (e) =>
            e instanceof WorkflowFailedError &&
            e.cause instanceof CancelledFailure,
        );
      });
    });
  } finally {
    await env.teardown();
  }
});
