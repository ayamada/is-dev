// Runtime-correctness fixture (legacy spec): exercises the consumer app with clean and invalid params.
import { myFunction } from "./fixture-app-old.mjs";

console.log("=== harness: clean params ===");
console.log("result:", myFunction({ foo: 1, bar: 2 }));
console.log("=== harness: invalid params ===");
try {
  console.log("result:", myFunction({ foo: 1, bar: 2, bogus: 3 }));
  console.log("NO ERROR (either ignored or eliminated)");
} catch (e) {
  console.log("CAUGHT:", e.message);
}
