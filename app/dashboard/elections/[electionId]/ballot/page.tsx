import { BallotClient } from "@/components/election-detail/ballot/ballot-client";

interface ElectionBallotPageProps {
  params: Promise<{ electionId: string }>;
}

export default async function ElectionBallotPage({
  params,
}: ElectionBallotPageProps) {
  const { electionId } = await params;

  return <BallotClient electionId={decodeURIComponent(electionId).trim()} />;
}
