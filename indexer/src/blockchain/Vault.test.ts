import assert from "node:assert/strict";
import {test} from "node:test";
import {toEventSelector} from "viem";
import {depositEvent} from "./Vault.js";

test("Deposit event matches the deployed Vault", () => {
  assert.equal(
    toEventSelector(depositEvent),
    "0x78982a9d6852b6912f330bb4074fbda868347706399092d68fbf7e9b3c6167cc"
  );
});
