import { ProfileFormSkeleton } from "@/components/ui/skeleton";
import { Box } from "@/components/ui/box";

export default function TutorVerifyLoading() {
  return (
    <Box className="page-container py-8">
      <ProfileFormSkeleton />
    </Box>
  );
}
