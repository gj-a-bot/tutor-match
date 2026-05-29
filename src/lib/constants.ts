export { SUBJECTS, SUBJECT_GROUPS, type Subject } from "@/lib/constants/subjects";

export const GRADES = [
  "小学一年级",
  "小学二年级",
  "小学三年级",
  "小学四年级",
  "小学五年级",
  "小学六年级",
  "初中一年级",
  "初中二年级",
  "初中三年级",
  "高中一年级",
  "高中二年级",
  "高中三年级",
  "大学",
  "成人",
] as const;

import { GUIZHOU_REGIONS } from "@/lib/constants/guizhou-regions";

/** @deprecated 使用 REGIONS；保留别名兼容旧引用 */
export const CITIES = GUIZHOU_REGIONS;

export const REGIONS = GUIZHOU_REGIONS;

/** 大学生简历标签（大众化，适合双非及普通本科） */
export const TAGS = [
  "在校大学生",
  "师范类专业",
  "英语四级",
  "英语六级",
  "有家教经验",
  "有陪学经验",
  "期末辅导",
  "作业答疑",
  "基础薄弱可补",
  "时间灵活",
  "可线上",
  "可上门",
  "耐心负责",
  "沟通顺畅",
] as const;

export const HOT_SEARCHES = [
  "大学生课程答疑",
  "英语口语",
  "考研经验",
  "编程入门",
  "学习习惯培养",
  "AI工具",
  "高中数学",
  "钢琴",
];

export const TEACHING_MODE_LABELS = {
  online: "线上",
  offline: "线下",
  both: "线上/线下",
} as const;

/** 学生 / 小孩性别选项 */
export const GENDER_OPTIONS = [
  { value: "男", label: "男" },
  { value: "女", label: "女" },
  { value: "不愿透露", label: "不愿透露" },
] as const;
