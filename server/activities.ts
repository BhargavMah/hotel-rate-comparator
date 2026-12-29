import { Context } from "@temporalio/activity";
import { z } from "zod";
import type { Search, Supplier } from "./model";
const hotels = z.array(
  z.object({
    hotelId: z.string().min(1),
    name: z.string().trim().min(1),
    price: z.number().positive(),
  }),
);
export async function fetchRates(supplier: Supplier, search: Search) {
  const ctx = Context.current();
  const heartbeat = setInterval(() => ctx.heartbeat(), 250);
  try {
    const url = new URL(
      "/supplier" + supplier + "/hotels",
      process.env.SUPPLIER_URL ?? "http://127.0.0.1:3000",
    );
    url.search = new URLSearchParams(search).toString();
    const response = await fetch(url, { signal: ctx.cancellationSignal });
    if (!response.ok) throw new Error("Supplier returned " + response.status);
    return hotels.parse(await response.json());
  } finally {
    clearInterval(heartbeat);
  }
}
