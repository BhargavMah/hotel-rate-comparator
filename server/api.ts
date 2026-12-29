import { quote } from "./catalogue";
import express from "express";
import { Client, Connection } from "@temporalio/client";
import { randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import { z } from "zod";
import type { searchHotels } from "./workflows";

const input = z
  .object({
    city: z.string().trim().min(1).max(100),
    checkIn: z.iso.date(),
    checkOut: z.iso.date(),
  })
  .refine((s) => s.checkIn < s.checkOut);
export function createApp(client: Client) {
  const app = express();
  app.use(express.json());
  for (const supplier of ["A", "B"] as const) {
    app.get("/supplier" + supplier + "/hotels", async (req, res) => {
      const parsed = input.safeParse(req.query);
      if (!parsed.success)
        return res.status(400).json({ error: "Invalid search" });
      const mode = process.env["SUPPLIER_" + supplier] ?? "normal";
      const abort = new AbortController();
      res.on("close", () => abort.abort());
      await delay(
        mode === "timeout" ? 8000 : 400 + Math.random() * 650,
        undefined,
        { signal: abort.signal },
      ).catch(() => {});
      if (res.destroyed) return;
      if (mode === "error") return res.sendStatus(503);
      if (mode === "empty") return res.json([]);
      res.json(quote(parsed.data, supplier));
    });
  }
  app.post("/api/search-hotels", async (req, res) => {
    const query = input.safeParse(req.body);
    if (!query.success)
      return res
        .status(400)
        .json({ error: "Enter a city and a check-out date after check-in." });
    try {
      const handle = await client.workflow.start<typeof searchHotels>(
        "searchHotels",
        {
          workflowId: randomUUID(),
          taskQueue: "hotel-rates",
          args: [query.data],
          workflowExecutionTimeout: "15s",
        },
      );
      const cancel = () => {
        if (!res.writableEnded) void handle.cancel().catch(console.error);
      };
      if (res.destroyed) {
        cancel();
        return;
      }
      res.once("close", cancel);
      const result = await handle.result();
      if (res.destroyed) return;
      if ("error" in result)
        return res
          .status(result.error === "No hotels found" ? 404 : 503)
          .json(result);
      res.json({ ...result, currency: "INR" });
    } catch (error) {
      if (!res.destroyed) {
        console.error(error);
        res
          .status(503)
          .json({ error: "Search is unavailable. Please try again." });
      }
    }
  });
  app.use(express.static("dist"));
  return app;
}
if (require.main === module) {
  Connection.connect({ address: process.env.TEMPORAL_ADDRESS })
    .then((connection) =>
      createApp(new Client({ connection })).listen(3000, () =>
        console.log("API ready on port 3000"),
      ),
    )
    .catch((error) => {
      console.error(error);
      process.exitCode = 1;
    });
}
