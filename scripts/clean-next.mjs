import { existsSync, rmSync, unlinkSync } from "node:fs";
import { join } from "node:path";

const nextDir = ".next";
const traceFile = join(nextDir, "trace");

function removeTrace() {
  if (!existsSync(traceFile)) return;
  try {
    unlinkSync(traceFile);
    console.log("Removed .next/trace");
  } catch (err) {
    console.warn("Could not remove .next/trace:", err.message);
  }
}

removeTrace();

try {
  rmSync(nextDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 400 });
  console.log("Removed .next");
} catch (err) {
  console.warn(
    "Could not remove .next — please close all `npm run dev` terminals, then run:\n",
    "  Get-Process node -ErrorAction SilentlyContinue | Stop-Process -Force\n",
    "Error:",
    err.message
  );
  process.exitCode = 1;
}
