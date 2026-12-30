import { auth } from "@/auth";
import pool from "@/server/config/db";
import { generateReceiptCode, hashReceiptCode } from "@/server/lib/receipt";
import { UUID_REGEX } from "@/server/lib/validation";
import { GET_BALLOT_POSITIONS_QUERY } from "@/server/query/votes";
import { NextResponse } from "next/server";

interface RouteContext {
  params: Promise<{ electionId: string }>;
}

interface BallotPositionRow {
  id: string;
  title: string;
  description: string;
  display_order: number;
  mode: "single" | "multiple";
  max_selections: number;
  candidate_id: string | null;
  candidate_name: string | null;
  candidate_image_url: string | null;
  department: string | null;
  manifesto: string | null;
}

export const GET = auth(async (req, { params }: RouteContext) => {
  const userId = req.auth?.user?.id?.trim();
  const { electionId: rawElectionId } = await params;
  const electionId = rawElectionId?.trim();

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized Access" }, { status: 401 });
  }
  if (!electionId || !UUID_REGEX.test(electionId)) {
    return NextResponse.json({ error: "Invalid election ID" }, { status: 400 });
  }

  try {
    const userResult = await pool.query(
      "SELECT is_verified FROM users WHERE id = $1",
      [userId],
    );
    if (!userResult.rows[0]?.is_verified) {
      return NextResponse.json(
        { error: "Verified email is required to access the ballot" },
        { status: 403 },
      );
    }

    const electionResult = await pool.query(
      `SELECT
         e.creator_id,
         e.start_time,
         e.end_time,
         CURRENT_TIMESTAMP AS current_time,
         v.status AS voter_status,
         v.has_voted,
         EXISTS (
           SELECT 1
           FROM candidates AS c
           WHERE c.election_id = e.id
             AND c.user_id = $2
             AND c.status = 'approved'
         ) AS is_approved_candidate
       FROM elections AS e
       LEFT JOIN voters AS v
         ON v.election_id = e.id AND v.user_id = $2
       WHERE e.id = $1
         AND (
           e.creator_id = $2
           OR v.user_id IS NOT NULL
           OR EXISTS (
             SELECT 1
             FROM candidates AS c
             WHERE c.election_id = e.id
               AND c.user_id = $2
               AND c.status = 'approved'
           )
         )`,
      [electionId, userId],
    );
    if (electionResult.rowCount === 0) {
      return NextResponse.json(
        { error: "Election not found or access denied" },
        { status: 404 },
      );
    }

    const election = electionResult.rows[0];
    const now = new Date(election.current_time).getTime();
    const startTime = new Date(election.start_time).getTime();
    const endTime = new Date(election.end_time).getTime();
    const isAdmin = election.creator_id === userId;
    const voterApproved = election.voter_status === "approved";
    const alreadyVoted = election.has_voted === true;
    const isOpen = now >= startTime && now < endTime;

    const { rows } = await pool.query<BallotPositionRow>(
      GET_BALLOT_POSITIONS_QUERY,
      [electionId],
    );

    const positionMap = new Map<
      string,
      {
        id: string;
        title: string;
        description: string;
        display_order: number;
        mode: "single" | "multiple";
        max_selections: number;
        candidates: {
          id: string;
          name: string;
          image_url: string | null;
          department: string;
          manifesto: string;
        }[];
      }
    >();

    for (const row of rows) {
      let position = positionMap.get(row.id);
      if (!position) {
        position = {
          id: row.id,
          title: row.title,
          description: row.description,
          display_order: row.display_order,
          mode: row.mode,
          max_selections: row.max_selections,
          candidates: [],
        };
        positionMap.set(row.id, position);
      }

      if (row.candidate_id && row.candidate_name) {
        position.candidates.push({
          id: row.candidate_id,
          name: row.candidate_name,
          image_url: row.candidate_image_url,
          department: row.department ?? "",
          manifesto: row.manifesto ?? "",
        });
      }
    }

    let reason: string | null = null;
    if (isAdmin) {
      reason = "Election administrators cannot cast a vote.";
    } else if (!voterApproved) {
      reason = "Only approved voters can cast a ballot.";
    } else if (alreadyVoted) {
      reason = "Your ballot has already been submitted.";
    } else if (now < startTime) {
      reason = "Voting has not started yet.";
    } else if (now >= endTime) {
      reason = "Voting has ended.";
    }

    return NextResponse.json(
      {
        election: {
          start_time: new Date(election.start_time).toISOString(),
          end_time: new Date(election.end_time).toISOString(),
          is_open: isOpen,
        },
        can_vote: !reason,
        already_voted: alreadyVoted,
        reason,
        positions: [...positionMap.values()],
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Unable to load ballot:", error);
    return NextResponse.json(
      { error: "Unable to load the election ballot" },
      { status: 500 },
    );
  }
});

export const POST = auth(async (req, { params }: RouteContext) => {
  const userId = req.auth?.user?.id?.trim();
  const { electionId: rawElectionId } = await params;
  const electionId = rawElectionId?.trim();

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized Access" }, { status: 401 });
  }
  if (!electionId || !UUID_REGEX.test(electionId)) {
    return NextResponse.json({ error: "Invalid election ID" }, { status: 400 });
  }

  const body: unknown = await req.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json(
      { error: "Invalid ballot payload" },
      { status: 400 },
    );
  }

  const rawSelections = (body as Record<string, unknown>).selections;
  if (!Array.isArray(rawSelections) || rawSelections.length > 500) {
    return NextResponse.json(
      { error: "Invalid ballot selections" },
      { status: 400 },
    );
  }

  const selections: { position_id: string; candidate_ids: string[] }[] = [];
  const selectedPositionIds = new Set<string>();
  const selectedCandidateIds = new Set<string>();
  let totalSelections = 0;

  for (const rawSelection of rawSelections) {
    if (
      !rawSelection ||
      typeof rawSelection !== "object" ||
      Array.isArray(rawSelection)
    ) {
      return NextResponse.json(
        { error: "Invalid ballot selections" },
        { status: 400 },
      );
    }

    const selection = rawSelection as Record<string, unknown>;
    const positionId =
      typeof selection.position_id === "string"
        ? selection.position_id.trim()
        : "";
    const candidateIds = selection.candidate_ids;

    if (
      !UUID_REGEX.test(positionId) ||
      selectedPositionIds.has(positionId) ||
      !Array.isArray(candidateIds) ||
      candidateIds.length === 0 ||
      candidateIds.length > 500 ||
      !candidateIds.every(
        (id) => typeof id === "string" && UUID_REGEX.test(id.trim()),
      )
    ) {
      return NextResponse.json(
        { error: "Invalid ballot selections" },
        { status: 400 },
      );
    }

    const cleanCandidateIds = (candidateIds as string[]).map((id) => id.trim());
    if (new Set(cleanCandidateIds).size !== cleanCandidateIds.length) {
      return NextResponse.json(
        { error: "A candidate cannot be selected more than once" },
        { status: 400 },
      );
    }

    for (const candidateId of cleanCandidateIds) {
      if (selectedCandidateIds.has(candidateId)) {
        return NextResponse.json(
          { error: "A candidate cannot be selected for multiple positions" },
          { status: 400 },
        );
      }
      selectedCandidateIds.add(candidateId);
    }

    totalSelections += cleanCandidateIds.length;
    if (totalSelections > 500) {
      return NextResponse.json(
        { error: "A ballot cannot contain more than 500 selections" },
        { status: 400 },
      );
    }
    selectedPositionIds.add(positionId);
    selections.push({
      position_id: positionId,
      candidate_ids: cleanCandidateIds,
    });
  }

  if (totalSelections === 0) {
    return NextResponse.json(
      { error: "Select at least one candidate before submitting your ballot" },
      { status: 400 },
    );
  }

  const client = await pool.connect();
  let transactionOpen = false;

  try {
    await client.query("BEGIN");
    transactionOpen = true;

    const userResult = await client.query(
      "SELECT is_verified FROM users WHERE id = $1",
      [userId],
    );
    if (!userResult.rows[0]?.is_verified) {
      await client.query("ROLLBACK");
      transactionOpen = false;
      return NextResponse.json(
        { error: "Verified email is required to vote" },
        { status: 403 },
      );
    }

    const electionResult = await client.query(
      `SELECT
         e.creator_id,
         e.start_time,
         e.end_time,
         clock_timestamp() AS current_time
       FROM elections AS e
       WHERE e.id = $1
       FOR SHARE`,
      [electionId],
    );
    if (electionResult.rowCount === 0) {
      await client.query("ROLLBACK");
      transactionOpen = false;
      return NextResponse.json(
        { error: "Election not found" },
        { status: 404 },
      );
    }

    const election = electionResult.rows[0];
    const now = new Date(election.current_time).getTime();
    if (election.creator_id === userId) {
      await client.query("ROLLBACK");
      transactionOpen = false;
      return NextResponse.json(
        { error: "Election administrators cannot cast a vote" },
        { status: 403 },
      );
    }
    if (
      now < new Date(election.start_time).getTime() ||
      now >= new Date(election.end_time).getTime()
    ) {
      await client.query("ROLLBACK");
      transactionOpen = false;
      return NextResponse.json(
        { error: "Voting is not currently open" },
        { status: 409 },
      );
    }

    const voterResult = await client.query(
      `SELECT status, has_voted
       FROM voters
       WHERE election_id = $1 AND user_id = $2
       FOR UPDATE`,
      [electionId, userId],
    );
    if (
      voterResult.rowCount === 0 ||
      voterResult.rows[0].status !== "approved"
    ) {
      await client.query("ROLLBACK");
      transactionOpen = false;
      return NextResponse.json(
        { error: "Only approved voters can cast a ballot" },
        { status: 403 },
      );
    }
    if (voterResult.rows[0].has_voted) {
      await client.query("ROLLBACK");
      transactionOpen = false;
      return NextResponse.json(
        { error: "A ballot has already been submitted for this account" },
        { status: 409 },
      );
    }

    const positionResult = await client.query(
      `SELECT id, mode, max_selections
       FROM positions
       WHERE election_id = $1`,
      [electionId],
    );
    const positions = new Map(
      positionResult.rows.map((position) => [position.id, position]),
    );

    for (const selection of selections) {
      const position = positions.get(selection.position_id);
      if (!position) {
        await client.query("ROLLBACK");
        transactionOpen = false;
        return NextResponse.json(
          { error: "A selected position does not belong to this election" },
          { status: 400 },
        );
      }
      if (
        selection.candidate_ids.length > Number(position.max_selections) ||
        (position.mode === "single" && selection.candidate_ids.length !== 1) ||
        (position.mode === "multiple" && selection.candidate_ids.length < 1)
      ) {
        await client.query("ROLLBACK");
        transactionOpen = false;
        return NextResponse.json(
          {
            error: `Your selection for ${position.title} exceeds its allowed limit`,
          },
          { status: 400 },
        );
      }
    }

    const candidateResult = await client.query(
      `SELECT id, position_id
       FROM candidates
       WHERE election_id = $1
         AND status = 'approved'
         AND id = ANY($2::uuid[])`,
      [electionId, [...selectedCandidateIds]],
    );
    if (candidateResult.rowCount !== selectedCandidateIds.size) {
      await client.query("ROLLBACK");
      transactionOpen = false;
      return NextResponse.json(
        { error: "One or more selected candidates are unavailable" },
        { status: 400 },
      );
    }

    const candidatePositions = new Map(
      candidateResult.rows.map((candidate) => [
        candidate.id,
        candidate.position_id,
      ]),
    );
    for (const selection of selections) {
      if (
        selection.candidate_ids.some(
          (candidateId) =>
            candidatePositions.get(candidateId) !== selection.position_id,
        )
      ) {
        await client.query("ROLLBACK");
        transactionOpen = false;
        return NextResponse.json(
          { error: "A selected candidate does not match the chosen position" },
          { status: 400 },
        );
      }
    }

    const receiptCode = generateReceiptCode();
    const receiptHash = hashReceiptCode(receiptCode);

    await client.query(
      `UPDATE voters
       SET has_voted = true,
           voted_at = clock_timestamp()
       WHERE election_id = $1 AND user_id = $2 AND status = 'approved'`,
      [electionId, userId],
    );
    const ballotResult = await client.query(
      `INSERT INTO ballots (election_id, receipt_hash)
       VALUES ($1, $2)
       RETURNING id`,
      [electionId, receiptHash],
    );
    const ballotId = ballotResult.rows[0].id as string;

    for (const selection of selections) {
      for (const candidateId of selection.candidate_ids) {
        await client.query(
          `INSERT INTO ballot_selections (
             ballot_id, election_id, position_id, candidate_id
           )
           VALUES ($1, $2, $3, $4)`,
          [ballotId, electionId, selection.position_id, candidateId],
        );
      }
    }

    await client.query("COMMIT");
    transactionOpen = false;

    return NextResponse.json(
      {
        message: "Your secret ballot was recorded",
        receipt_code: receiptCode,
      },
      { status: 201 },
    );
  } catch (error) {
    if (transactionOpen) {
      await client.query("ROLLBACK");
    }
    console.error("Unable to submit ballot:", error);
    return NextResponse.json(
      { error: "Unable to submit your ballot" },
      { status: 500 },
    );
  } finally {
    client.release();
  }
});
