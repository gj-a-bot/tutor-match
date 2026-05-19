import {
  SelectGroup,
  SelectItem,
  SelectLabel,
} from "@/components/ui/select";
import { SUBJECT_GROUPS } from "@/lib/constants/subjects";

interface SubjectSelectOptionsProps {
  includeAll?: boolean;
  allLabel?: string;
}

export function SubjectSelectOptions({
  includeAll = false,
  allLabel = "全部方向",
}: SubjectSelectOptionsProps) {
  return (
    <>
      {includeAll && <SelectItem value="all">{allLabel}</SelectItem>}
      {SUBJECT_GROUPS.map((group) => (
        <SelectGroup key={group.label}>
          <SelectLabel className="text-xs text-gray-500">{group.label}</SelectLabel>
          {group.items.map((s) => (
            <SelectItem key={s} value={s}>
              {s}
            </SelectItem>
          ))}
        </SelectGroup>
      ))}
    </>
  );
}
