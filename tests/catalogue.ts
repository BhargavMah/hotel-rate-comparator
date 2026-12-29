import { test } from "node:test";
import assert from "node:assert/strict";
import { cities, quote } from "../server/catalogue";
import { compare, type Supplier } from "../server/model";
const rates = (city: string, supplier: Supplier = "A") =>
  quote({ city, checkIn: "2030-05-01", checkOut: "2030-05-03" }, supplier);
test("each destination has its own hotels and supplier-specific prices", () => {
  const ids = new Set<string>(),
    names = new Set<string>();
  for (const city of cities.filter((c) => c !== "Delhi")) {
    const a = rates(city),
      b = rates(city, "B");
    assert.equal(a.length, 2);
    a.forEach(({ name, hotelId, price }, i) => {
      assert(!ids.has(hotelId) && !names.has(name));
      ids.add(hotelId);
      names.add(name);
      assert.equal(b[i].hotelId, hotelId);
      assert.equal(b[i].name, name);
      assert.notEqual(b[i].price, price);
    });
  }
});
test("city aliases share the same properties and rates", () => {
  assert.deepEqual(rates("  dElHi "), rates("New   Delhi"));
  assert.deepEqual(rates("Bangalore"), rates("Bengaluru"));
});
test("unknown cities return no hotels", () => {
  assert.deepEqual(compare(rates("Atlantis"), rates("Atlantis", "B")), {
    error: "No hotels found",
  });
});
