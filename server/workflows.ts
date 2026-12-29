import {
  CancellationScope,
  proxyActivities,
  sleep,
} from "@temporalio/workflow";
import { compare, type Search, type Supplier, type Hotel } from "./model";
import type * as activities from "./activities";

const { fetchRates } = proxyActivities<typeof activities>({
  startToCloseTimeout: "6s",
  heartbeatTimeout: "2s",
  retry: {
    maximumAttempts: 3,
    initialInterval: "200ms",
    backoffCoefficient: 2,
  },
});

async function rates(
  supplier: Supplier,
  search: Search,
): Promise<Hotel[] | null> {
  // Bound all attempts together, cancelling the losing activity or timer.
  const scope = new CancellationScope();
  try {
    return await scope.run(() =>
      Promise.race([
        fetchRates(supplier, search),
        sleep(5000).then(() => null),
      ]),
    );
  } catch (error) {
    if (CancellationScope.current().consideredCancelled) throw error;
    return null;
  } finally {
    scope.cancel();
  }
}
export async function searchHotels(search: Search) {
  const [a, b] = await Promise.all([rates("A", search), rates("B", search)]);
  if (CancellationScope.current().consideredCancelled)
    await CancellationScope.current().cancelRequested;
  return compare(a, b);
}
