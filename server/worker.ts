import { NativeConnection, Worker } from "@temporalio/worker";
import * as activities from "./activities";
async function main() {
  const connection = await NativeConnection.connect({
    address: process.env.TEMPORAL_ADDRESS,
  });
  try {
    const worker = await Worker.create({
      connection,
      taskQueue: "hotel-rates",
      workflowsPath: require.resolve("./workflows"),
      activities,
      maxHeartbeatThrottleInterval: 300,
    });
    await worker.run();
  } finally {
    await connection.close();
  }
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
