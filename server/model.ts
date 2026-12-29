export type Search = { city: string; checkIn: string; checkOut: string };
export type Supplier = "A" | "B";
export type Hotel = { hotelId: string; name: string; price: number };
export type Offer = Hotel & { supplier: Supplier };
export type Result =
  | { offer: Offer; partial: boolean }
  | { error: "No hotels found" | "Suppliers unavailable" };

export function compare(a: Hotel[] | null, b: Hotel[] | null): Result {
  let offer: Offer | undefined;
  for (const supplier of ["A", "B"] as const) {
    for (const hotel of (supplier === "A" ? a : b) ?? []) {
      if (!offer || hotel.price < offer.price) offer = { ...hotel, supplier };
    }
  }
  const partial = a === null || b === null;
  return offer
    ? { offer, partial }
    : { error: partial ? "Suppliers unavailable" : "No hotels found" };
}
