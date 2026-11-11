import assert from "node:assert/strict";
import { test } from "node:test";
import { contentWords, overlap, properNouns, unknownNames } from "./filter.ts";
import { parseCsv, toCsv } from "./lib/csv.ts";
import { decision, normalise, passRate } from "./score.ts";
import { sample } from "./sheet.ts";

test("properNouns skips sentence-initial words and possessives", () => {
  assert.deepEqual(properNouns("Each grieves. The ocean rebuilds Kelvin's lover, and the Room answers."), ["Kelvin", "Room"]);
});

test("unknownNames reports names absent from the source text", () => {
  assert.deepEqual(unknownNames("The crew meets Rheya and Kelvin.", "Kris Kelvin meets Harey."), ["Rheya"]);
});

test("overlap ignores names and stop words", () => {
  const x = contentWords("In it, Rachael learns her childhood memory belongs to someone else.");
  const y = contentWords("In it, Simon learns his childhood memory belongs to someone else.");
  assert.equal(overlap(x, y), 1);
  assert.ok(overlap(x, contentWords("A storm drowns the harbour town.")) < 0.2);
});

test("CSV round-trips quotes, commas and newlines, and reads Excel's semicolon files", () => {
  const rows = [{ a: 'say "hi", then', b: "line\nbreak" }];
  assert.deepEqual(parseCsv(toCsv(["a", "b"], rows)), rows);
  assert.deepEqual(parseCsv("﻿row;rating\r\n1;keep\r\n2;\r\n"), [{ row: "1", rating: "keep" }, { row: "2", rating: "" }]);
});

test("normalise accepts short forms and ignores empty cells", () => {
  assert.deepEqual(["Keep", "d", "?", "", "maybe"].map(normalise), ["keep", "drop", "unsure", null, null]);
});

test("passRate counts keep and drop only, with a range that narrows with more ratings", () => {
  const r = passRate(["keep", "keep", "keep", "drop", "unsure", null]);
  assert.equal(r.rate, 0.75);
  assert.ok(r.low! < 0.75 && r.high! > 0.75);
  assert.equal(passRate([]).rate, null);
  assert.match(decision(0.6), /continue/);
  assert.match(decision(0.5), /prompt fixes/);
});

test("sample is fixed, the right size, and keeps a minimum of the required kind", () => {
  const xs = Array.from({ length: 30 }, (_, i) => ({ pair: `p${i}`, album: i < 3 }));
  const s = sample(xs, 10, "salt", (x) => x.album, 3);
  assert.equal(s.length, 10);
  assert.equal(s.filter((x) => x.album).length, 3);
  assert.deepEqual(sample(xs, 10, "salt", (x) => x.album, 3), s);
});
