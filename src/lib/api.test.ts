import { expect, it } from "vitest";
import { ApiError } from "./api";

it.each([
  [0, true],
  [503, true],
  [404, false],
  [409, false],
])("상태 %i이면 다시 보낼지 %s", (status, temporary) => {
  expect(new ApiError("GLOBAL_50001", "", status).isTemporary).toBe(temporary);
});
