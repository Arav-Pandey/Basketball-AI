import type { Collection, Document, Filter } from "mongodb";
import {
  CAREER_SESSIONS_STORAGE_KEY,
  createCareerSession,
  isCareerSession,
  sanitizeCareerSession,
  type AnalysisScores,
  type CareerSession,
  type CareerSummary,
} from "../../../src/Career/careerSessions";

export interface UserDocument extends Document {
  _id?: string;
  username?: string;
  careerSessions?: unknown;
}

export interface CareerSessionsContext {
  users: Collection<UserDocument>;
  identityFilter: Filter<UserDocument>;
  profileCacheKey: string;
}

export interface CareerSessionsResult {
  statusCode: number;
  body: Record<string, unknown>;
}

function result(
  statusCode: number,
  body: Record<string, unknown>,
): CareerSessionsResult {
  return { statusCode, body };
}

function getSessions(user: UserDocument): CareerSession[] {
  return Array.isArray(user.careerSessions)
    ? user.careerSessions.filter(isCareerSession).map(sanitizeCareerSession)
    : [];
}

function sortNewestFirst(sessions: CareerSession[]): CareerSession[] {
  return [...sessions].sort(
    (first, second) =>
      Date.parse(second.analyzedAt) - Date.parse(first.analyzedAt),
  );
}

function summarizeCareer(sessions: CareerSession[]): CareerSummary {
  const sorted = sortNewestFirst(sessions);
  const latestFormScore = sorted[0]?.overallFormScore ?? null;
  const previousFormScore = sorted[1]?.overallFormScore ?? null;
  return {
    latestFormScore,
    previousFormScore,
    overallChange:
      latestFormScore !== null && previousFormScore !== null
        ? latestFormScore - previousFormScore
        : null,
    totalSessions: sorted.length,
    updatedAt: new Date().toISOString(),
  };
}

export async function getCareerHistory({
  users,
  identityFilter,
  profileCacheKey,
}: CareerSessionsContext): Promise<CareerSessionsResult> {
  const user = await users.findOne(identityFilter, {
    projection: { careerSessions: 1, careerSummary: 1 },
  });
  if (!user) {
    return result(404, { error: "Your user profile could not be found." });
  }

  const sessions = sortNewestFirst(getSessions(user));
  const summary = summarizeCareer(sessions);
  await users.updateOne(identityFilter, {
    $set: { careerSessions: sessions, careerSummary: summary },
    $unset: { careerConsistency: "" },
  });
  return result(200, { sessions, summary, profileCacheKey });
}

export async function clearCareerHistory({
  users,
  identityFilter,
  profileCacheKey,
}: CareerSessionsContext): Promise<CareerSessionsResult> {
  const sessions: CareerSession[] = [];
  const summary = summarizeCareer(sessions);
  const clearResult = await users.updateOne(identityFilter, {
    $set: {
      careerSessions: sessions,
      careerSummary: summary,
    },
    $unset: { careerConsistency: "" },
  });

  if (clearResult.matchedCount === 0) {
    return result(404, { error: "Your user profile could not be found." });
  }

  return result(200, { sessions, summary, profileCacheKey });
}

export async function deleteCareerSession(
  context: CareerSessionsContext,
  sessionId: string,
): Promise<CareerSessionsResult> {
  const { users, identityFilter, profileCacheKey } = context;
  const deleteResult = await users.updateOne(
    {
      ...identityFilter,
      "careerSessions.id": sessionId,
    },
    [
      {
        $set: {
          careerSessions: {
            $filter: {
              input: {
                $cond: [
                  { $isArray: "$careerSessions" },
                  "$careerSessions",
                  [],
                ],
              },
              as: "session",
              cond: {
                $ne: ["$$session.id", { $literal: sessionId }],
              },
            },
          },
        },
      },
    ],
  );

  if (deleteResult.matchedCount === 0) {
    const user = await users.findOne(identityFilter, {
      projection: { _id: 1 },
    });
    if (!user) {
      return result(404, { error: "Your user profile could not be found." });
    }
    return result(404, { error: "Analysis session was not found." });
  }

  const updatedUser = await users.findOne(identityFilter, {
    projection: { careerSessions: 1 },
  });
  if (!updatedUser) {
    throw new Error("User profile disappeared after deleting a career session.");
  }

  const sessions = sortNewestFirst(getSessions(updatedUser));
  const summary = summarizeCareer(sessions);
  await users.updateOne(identityFilter, {
    $set: { careerSessions: sessions, careerSummary: summary },
    $unset: { careerConsistency: "" },
  });

  return result(200, { sessions, summary, profileCacheKey });
}

export async function saveCareerHistory(
  context: CareerSessionsContext,
  analysisId: string,
  scores: AnalysisScores,
): Promise<CareerSessionsResult> {
  const { users, identityFilter, profileCacheKey } = context;
  const session = createCareerSession(analysisId, scores);
  if (!session) {
    return result(422, {
      error: "No valid form measurements were available to save.",
    });
  }

  const updateResult = await users.updateOne(
    {
      ...identityFilter,
      "careerSessions.analysisId": { $ne: session.analysisId },
    },
    [
      {
        $set: {
          careerSessions: {
            $concatArrays: [
              {
                $cond: [
                  { $isArray: "$careerSessions" },
                  "$careerSessions",
                  [],
                ],
              },
              [{ $literal: session }],
            ],
          },
        },
      },
    ],
  );

  if (updateResult.matchedCount === 0) {
    const user = await users.findOne(identityFilter, {
      projection: { careerSessions: 1 },
    });
    if (!user) {
      return result(404, { error: "Your user profile could not be found." });
    }

    const existingSession = getSessions(user).find(
      (saved) => saved.analysisId === session.analysisId,
    );
    if (existingSession) {
      return result(200, {
        session: existingSession,
        profileCacheKey,
        duplicate: true,
      });
    }

    throw new Error("Career session could not be added to the user profile.");
  }

  const updatedUser = await users.findOne(identityFilter, {
    projection: { careerSessions: 1 },
  });
  if (!updatedUser) {
    throw new Error("User profile disappeared after saving a career session.");
  }

  const sessions = getSessions(updatedUser);
  const summary = summarizeCareer(sessions);
  await users.updateOne(identityFilter, {
    $set: { careerSessions: sessions, careerSummary: summary },
    $unset: { careerConsistency: "" },
  });

  return result(201, {
    session,
    summary,
    profileCacheKey,
    duplicate: false,
  });
}

export function getCareerProfileCacheKey(identity: string): string {
  return `${CAREER_SESSIONS_STORAGE_KEY}:${encodeURIComponent(identity)}`;
}