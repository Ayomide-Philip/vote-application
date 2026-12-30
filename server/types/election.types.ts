export interface CachedUserElection {
  election_id: string;
  admin_fullname: string;
  admin_profile_picture: string | null;
  election_title: string;
  election_description: string | null;
  election_code: string;
  election_type: "private" | "public";
  election_domain_label: string | null;
  created_at: string;
  voter_status: "pending" | "approved" | "rejected" | null;
  role: ElectionRole | null;
  start_time: string;
  end_time: string;
}

export interface CachedUserElectionRoleAndStatus {
  status: "pending" | "approved" | "rejected" | null;
  role: ElectionRole | null;
}

export type ElectionRole = "admin" | "voter" | "candidate";

export interface CachedElectionDetails {
  election_id: string;
  admin_fullname: string;
  election_title: string;
  election_description: string | null;
  election_code: string;
  election_type: "private" | "public";
  results_visibility: "REAL_TIME" | "POST_ELECTION";
  election_domain_label: string | null;
  start_time: string;
  end_time: string;
  created_at: string;
}

export type ElectionStatus = "Active" | "Upcoming" | "Concluded";

export interface CandidateItem {
  id: string;
  name: string;
  position: string;
  department: string;
  manifesto: string;
  votes: number;
}

export interface CachedElectionCandidate {
  id: string;
  user_id: string;
  election_id: string;
  position_id: string;
  position_title: string;
  name: string;
  email?: string;
  image_url: string | null;
  department: string;
  manifesto: string;
  status: CandidateStatus;
  created_at: string;
}

export type CandidateStatus = "pending" | "approved" | "rejected";

export interface CandidateApplicationPosition {
  id: string;
  title: string;
  application_start_time: string;
  application_end_time: string;
}

export interface PositionItem {
  id: string;
  election_id: string;
  title: string;
  description: string;
  display_order: number;
  mode: "single" | "multiple";
  max_selections: number;
  total_candidate: number;
  allow_applications: boolean;
  application_start_time: string | null;
  application_end_time: string | null;
}

export interface VoterMember {
  id: string;
  name: string;
  email: string;
  status: "pending" | "approved" | "rejected";
  joinedAt: string;
}

export interface CachedElectionVoter {
  user_id: string;
  voter_id: string;
  username: string;
  user_email: string;
  status: "pending" | "approved" | "rejected";
  joined_at: string;
  updated_at: string;
}

export interface ElectionDetailMeta {
  id: string;
  code: string;
  title: string;
  description: string;
  status: ElectionStatus;
  role: ElectionRole;
  visibility: "private" | "public";
  domain: string;
  schedule: string;
}
