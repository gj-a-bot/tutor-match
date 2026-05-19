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

export const TAGS = [
  "985院校",
  "211院校",
  "英语六级",
  "英语专八",
  "考研上岸",
  "竞赛获奖",
  "师范专业",
  "有陪学经验",
  "擅长期末答疑",
  "技能分享",
  "可上门",
  "耐心细致",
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
