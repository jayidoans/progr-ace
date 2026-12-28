import { RunningProgressView } from "@/src/features/running-analytics/components/running-progress-view";
import { getProgramRunningAnalytics } from "@/src/features/running-analytics/queries";

export default async function TrainingProgressPage({ params }: { params: Promise<{ programId: string }> }) {
  const { programId } = await params;
  const data = await getProgramRunningAnalytics(programId);
  return <RunningProgressView data={data} />;
}
