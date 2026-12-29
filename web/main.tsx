import { cities } from "../server/catalogue";
import React, { useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  MapPin,
  CalendarDays,
  Search,
  CircleHelp,
  History,
  ArrowUpRight,
  X,
  LoaderCircle,
  BadgeCheck,
  Layers,
} from "lucide-react";
import type { Search as Query, Result } from "../server/model";
import "@fontsource-variable/manrope";
import "./style.css";

const rupees = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});
const places = [
  ["Mumbai", "Maharashtra", "mumbai"],
  ["Jaipur", "Rajasthan", "jaipur"],
  ["New Delhi", "Delhi", "delhi"],
  ["Agra", "Uttar Pradesh", "agra"],
];
function day(offset: number, date = new Date()) {
  date.setDate(date.getDate() + offset);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}
function recent(): Query[] {
  try {
    return JSON.parse(localStorage.getItem("recent") || "[]");
  } catch {
    return [];
  }
}
function App() {
  const [form, set] = useState<Query>({
    city: "",
    checkIn: day(7),
    checkOut: day(10),
  });
  const [answer, show] = useState<{ query: Query; result: Result } | null>(
    null,
  );
  const [request, track] = useState<AbortController | null>(null);
  const [help, explain] = useState(false);
  const modal = useRef<HTMLDialogElement>(null);
  async function run(query: Query) {
    request?.abort();
    const controller = new AbortController();
    track(controller);
    show(null);
    set(query);
    try {
      const response = await fetch("/api/search-hotels", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(query),
        signal: controller.signal,
      });
      const result: Result = await response.json();
      if (controller.signal.aborted) return;
      show({ query, result });
      try {
        localStorage.setItem(
          "recent",
          JSON.stringify(
            [query, ...recent().filter((q) => q.city !== query.city)].slice(
              0,
              5,
            ),
          ),
        );
      } catch {}
    } catch {
      if (!controller.signal.aborted)
        show({ query, result: { error: "Suppliers unavailable" } });
    } finally {
      if (!controller.signal.aborted) track(null);
    }
  }
  const result = answer?.result;
  return (
    <>
      <header>
        <nav>
          <strong>
            <Layers size={32} strokeWidth={2.6} />
            Staywise
          </strong>
          <button
            onClick={() => {
              explain(false);
              modal.current?.showModal();
            }}
          >
            <History />
            Recent searches
          </button>
          <button
            onClick={() => {
              explain(true);
              modal.current?.showModal();
            }}
          >
            <CircleHelp />
            How it works
          </button>
        </nav>
      </header>
      <main>
        <section className="hero">
          <div className="intro">
            <h1>
              Stay more. Pay{" "}
              <span>
                less.
                <svg viewBox="0 0 160 16" aria-hidden="true">
                  <path
                    fill="#ffd475"
                    d="M1 14 Q64 -9 159 8 Q160 12 154 11 Q83 5 2 16Z"
                  />
                </svg>
              </span>
            </h1>
            <p>Compare hotel rates from two suppliers in one search.</p>
          </div>
        </section>
        <div className="wrap">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              run({ ...form, city: form.city.trim() });
            }}
          >
            <label>
              Destination
              <div>
                <MapPin />
                <input
                  list="cities"
                  placeholder="Enter an Indian city"
                  required
                  maxLength={100}
                  pattern=".*\S.*"
                  value={form.city}
                  onChange={(e) => set({ ...form, city: e.target.value })}
                />
              </div>
            </label>
            <datalist id="cities">
              {cities.map((city) => (
                <option key={city} value={city} />
              ))}
            </datalist>
            {(["checkIn", "checkOut"] as const).map((key) => (
              <label key={key}>
                {key === "checkIn" ? "Check-in" : "Check-out"}
                <div>
                  <CalendarDays />
                  <input
                    type="date"
                    required
                    min={
                      key === "checkIn"
                        ? day(0)
                        : form.checkIn
                          ? day(1, new Date(form.checkIn + "T12:00"))
                          : day(1)
                    }
                    value={form[key]}
                    onChange={(e) => {
                      const value = e.target.value;
                      set({
                        ...form,
                        [key]: value,
                        ...(key === "checkIn" && value && value >= form.checkOut
                          ? { checkOut: day(1, new Date(value + "T12:00")) }
                          : {}),
                      });
                    }}
                  />
                </div>
              </label>
            ))}
            <button className="primary" disabled={!!request}>
              <Search />
              {request ? "Searching…" : "Search hotels"}
            </button>
          </form>
          <div aria-live="polite">
            {request && (
              <article>
                <LoaderCircle className="spin" />
                Comparing rates…
                <button
                  onClick={() => {
                    request.abort();
                    track(null);
                  }}
                >
                  Cancel
                </button>
              </article>
            )}
            {result &&
              answer &&
              ("error" in result ? (
                <article role="alert">
                  {result.error}. Try another search.
                  <button onClick={() => show(null)}>Dismiss</button>
                </article>
              ) : (
                <article>
                  <img src="/hotel.jpg" alt="" />
                  <div>
                    <b>
                      <BadgeCheck />
                      {result.partial
                        ? "Only one supplier available"
                        : "Best rate"}
                    </b>
                    <h2>{result.offer.name}</h2>
                    {answer.query.city} · Supplier {result.offer.supplier}
                    <small>
                      {answer.query.checkIn} — {answer.query.checkOut}
                    </small>
                  </div>
                  <div className="price">
                    <h2>{rupees.format(result.offer.price)}</h2>INR / night
                  </div>
                  <button aria-label="Close result" onClick={() => show(null)}>
                    <X />
                  </button>
                </article>
              ))}
          </div>
          <h2 className="popular">Popular destinations in India</h2>
          <div className="cards">
            {places.map(([city, state, img]) => (
              <button
                key={city}
                style={{
                  backgroundImage:
                    "linear-gradient(transparent 30%,#06152cce),url(/" +
                    img +
                    ".jpg)",
                }}
                onClick={() => {
                  set({ ...form, city });
                  document
                    .querySelector("form")!
                    .scrollIntoView({ block: "center", behavior: "smooth" });
                }}
              >
                <div>
                  {city}
                  <small>{state}</small>
                </div>
                <ArrowUpRight />
              </button>
            ))}
          </div>
          <footer>Rates are simulated and shown in INR per night.</footer>
        </div>
      </main>
      <dialog ref={modal}>
        <button aria-label="Close" onClick={() => modal.current?.close()}>
          <X />
        </button>
        <h2>{help ? "How it works" : "Recent searches"}</h2>
        {help ? (
          <p>
            Enter a city and your dates. Staywise checks two simulated suppliers
            at once and shows the lowest nightly rate. If one takes longer than
            five seconds, we use the other’s offer. Equal prices go to Supplier
            A.
          </p>
        ) : recent().length ? (
          recent().map((q) => (
            <button
              key={q.city}
              onClick={() => {
                set(q);
                modal.current?.close();
              }}
            >
              {q.city} · {q.checkIn} — {q.checkOut}
            </button>
          ))
        ) : (
          <p>Your last five destinations will appear here on this device.</p>
        )}
      </dialog>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
