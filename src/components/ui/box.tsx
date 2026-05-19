import * as React from "react";
import { cn } from "@/lib/utils";

/** 布局容器，避免 JSX 中误写 motion 标签 */
export function Box({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return React.createElement(
    "div",
    { className: cn(className), ...props },
    children
  );
}
