"use client";

import { useEffect, useState } from "react";

const MQ = "(max-width: 767px)";

/** 是否移动端视口（< md），SSR 默认 true 以优先轻量首屏 */
export function useIsMobile(defaultMobile = true) {
  const [mobile, setMobile] = useState(defaultMobile);

  useEffect(() => {
    const mq = window.matchMedia(MQ);
    const update = () => setMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  return mobile;
}
