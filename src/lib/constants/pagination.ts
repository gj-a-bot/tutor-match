/** 列表分页：每页 10~15 条，禁止一次拉全量 */
export const BROWSE_PAGE_SIZE = 12;
export const PAGE_SIZE = BROWSE_PAGE_SIZE;

export const ADMIN_PAGE_SIZE = 10;
export const CHAT_LIST_PAGE_SIZE = 20;
export const HOME_TUTORS_LIMIT = 10;
/** 首页排序候选池：先取一批再按浏览量+简历字数精排，避免同浏览量时漏掉简历更详尽的学长 */
export const HOME_TUTORS_POOL = 40;
export const HOME_REQUESTS_LIMIT = 4;

/** 浏览列表请求超时（毫秒） */
export const BROWSE_REQUEST_TIMEOUT_MS = 8_000;
