import { existsSync, unlinkSync } from "node:fs";
import { join } from "node:path";

const traceFile = join(".next", "trace");
if (existsSync(traceFile)) {
  try {
    unlinkSync(traceFile);
  } catch {
    // 文件被占用时忽略，避免 dev 无法启动
  }
}
