# Staywise

Compare nightly hotel prices from two mock HTTP services. React submits a search to Express, which starts a Temporal workflow and waits for its result.

## Windows quick start

1. Open PowerShell inside the extracted folder containing package.json. If updating an existing installation, copy the new files into that folder and keep node_modules. Dependencies are unchanged.
2. For a fresh installation only, run `npm ci`.
3. In one terminal run `temporal server start-dev` and leave it running.
4. Open a second terminal in the same folder and run `npm run dev`.
5. Open http://localhost:5173 and select Mumbai or type another city. Suggestions are optional. Both mock suppliers quote whole Indian rupees per night. The search response includes currency INR.

## Run locally

Use Node.js 24, npm and the [Temporal CLI](https://docs.temporal.io/cli). Run these commands from the project root.

1. Install dependencies with `npm ci`.
2. Start Temporal in its own terminal with `temporal server start-dev`.
3. Run `npm run dev` in a second terminal. Once the worker is running, open http://localhost:5173.

For separate processes, run `npm run build` first, then run `npm run backend`, `npm run worker` and optionally `npm run frontend` in separate terminals. Express also serves the built UI at http://localhost:3000. Restart and recompile after changing server or workflow code. The default Temporal namespace is `default`, task queue is `hotel-rates`, and address is localhost:7233. Set TEMPORAL_ADDRESS for the backend and worker to override it.

## Exercise the API

```sh
curl http://localhost:3000/api/search-hotels -H 'Content-Type: application/json' \
  -d '{"city":"Mumbai","checkIn":"2030-05-01","checkOut":"2030-05-04"}'
```

The POST returns an offer with hotelId, name, price and supplier (A or B), plus a partial flag when a supplier failed or timed out. Invalid inputs return 400, two empty lists return 404 with “No hotels found”, and no usable response with at least one supplier failure returns 503. Dates must be ISO calendar dates in increasing order. Only the UI restricts past dates.

GET /supplierA/hotels and GET /supplierB/hotels accept the same three fields as query parameters. Both normally vary their delays from 400 to 1050 ms. Set SUPPLIER_A and SUPPLIER_B independently to normal, empty, timeout (8 seconds) or error (HTTP 503) on the API process. For example, run `SUPPLIER_A=timeout SUPPLIER_B=normal npm run dev` to see a partial result. SUPPLIER_URL on the worker overrides the default supplier base URL of http://127.0.0.1:3000.

## Reliability and tests

The workflow races each supplier activity against its own five-second timer, including retries. Each activity gets up to three attempts with exponential backoff starting at 200 ms. A losing activity receives cancellation through heartbeats and aborts its HTTP request. Closing the search response early requests workflow cancellation. A 15-second execution timeout bounds searches if the worker is unavailable.

- Run `npm test` for comparator unit tests and real Temporal workflow tests with controlled activities. Tests start a separate local server using the SDK's CLI download, or set TEMPORAL_CLI to an absolute executable path, e.g. `TEMPORAL_CLI="$(command -v temporal)" npm test`.
- Both suites check A cheaper, B cheaper, equal rates, one failure, both failures, one empty list and both empty. Workflow tests also verify recovery on attempt three, cancellation of a slow activity, and mid-search cancellation.
- With the built app and worker running, `npm run smoke` exercises search and cancel in headless Chromium and checks mobile width. Set CHROMIUM to your browser executable if it differs from /usr/bin/chromium. Screenshots go to /tmp/home.png and /tmp/mobile.png.

## Assumptions

This is a local demonstration. Each supported destination has two properties in server/catalogue.ts. Names are illustrative and all prices and availability are simulated. Both suppliers quote the same properties at different prices. Delhi and New Delhi share inventory. Unknown cities return no hotels. City and dates affect prices. The lowest nightly INR price wins across all hotels, with ties going to A then list order. Taxes, availability, booking and authentication are outside the demo. Recent searches stay in browser local storage (five destinations). Temporal development history can include the submitted city and dates.

Illustrative photos from Unsplash

- Goa — https://images.unsplash.com/photo-1512343879784-a960bf40e7f2
- Mumbai — https://images.unsplash.com/photo-1570168007204-dfb528c6958f
- Jaipur — https://images.unsplash.com/photo-1477587458883-47145ed94245
- Delhi — https://images.unsplash.com/photo-1587474260584-136574528ed5
- Agra — https://images.unsplash.com/photo-1564507592333-c60657eea523
- Sample hotel — https://images.unsplash.com/photo-1566073771259-6a8506099945
