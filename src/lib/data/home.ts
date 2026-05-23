import { getCachedHomeRequests } from "@/lib/data/home-requests";
import { getCachedHomeTutors } from "@/lib/data/home-tutors";

/** @deprecated 请优先使用 getCachedHomeTutors + 懒加载 requests */
export async function getCachedHomeData() {
  const [tutorsPack, requests] = await Promise.all([
    getCachedHomeTutors(),
    getCachedHomeRequests(),
  ]);
  return {
    ...tutorsPack,
    requests,
  };
}

export { getCachedHomeTutors, getCachedHomeRequests };
