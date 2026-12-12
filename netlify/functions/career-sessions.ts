import type { Handler, HandlerResponse } from "@netlify/functions";
import type { Filter } from "mongodb";
import {
  type AnalysisScores,
} from "../../src/Career/careerSessions";
import { getMongoClient, getMongoErrorDetails } from "./utils/mongodb";
import { getSessionUsername } from "./utils/session";
import {
  clearCareerHistory,
  deleteCareerSession,
  getCareerHistory,
  getCareerProfileCacheKey,
  saveCareerHistory,
  type CareerSessionsContext,
  type UserDocument,
} from "./career-sessions/helpers";

function jsonResponse(
  statusCode: number,
  body: Record<string, unknown>,
): HandlerResponse {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
    body: JSON.stringify(body),
  };
}

function isScore(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= 0 &&
    value <= 100
  );
}

function isOptionalScore(value: unknown): value is number | null {
  return value === null || isScore(value);
}

function isAnalysisScores(value: unknown): value is AnalysisScores {
  if (typeof value !== "object" || value === null) return false;
  const scores = value as Record<string, unknown>;
  return (
    isOptionalScore(scores.flareScore) &&
    isOptionalScore(scores.bendScore) &&
    isOptionalScore(scores.feetDistanceScore) &&
    isOptionalScore(scores.kneeDistanceScore) &&
    isOptionalScore(scores.kneeFlareScore) &&
    isOptionalScore(scores.similarityScore)
  );
}

export const handler: Handler = async (event) => {
  if (
    event.httpMethod !== "GET" &&
    event.httpMethod !== "POST" &&
    event.httpMethod !== "DELETE"
  ) {
    return jsonResponse(405, { error: "Method not allowed." });
  }

  const authSecret = process.env.AUTH_SECRET;
  if (!authSecret) {
    console.error("Career sessions are unavailable: AUTH_SECRET is not configured.");
    return jsonResponse(500, { error: "Career history is temporarily unavailable." });
  }

  const cookieHeader = event.headers.cookie ?? event.headers.Cookie;
  const identity = getSessionUsername(cookieHeader, authSecret);
  if (!identity) {
    return jsonResponse(401, { error: "Sign in to access career history." });
  }

  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    console.error("Career sessions are unavailable: MONGODB_URI is not configured.");
    return jsonResponse(503, { error: "Career history is temporarily unavailable." });
  }

  try {
    const client = await getMongoClient(mongoUri);
    const users = client
      .db(process.env.MONGODB_DB || "BasketballAI")
      .collection<UserDocument>("users");
    const identityFilter: Filter<UserDocument> = {
      $or: [{ _id: `auth0:${identity}` }, { username: identity }],
    };
    const profileCacheKey = getCareerProfileCacheKey(identity);
    const context: CareerSessionsContext = {
      users,
      identityFilter,
      profileCacheKey,
    };

    if (event.httpMethod === "GET") {
      const response = await getCareerHistory(context);
      return jsonResponse(response.statusCode, response.body);
    }

    if (event.httpMethod === "DELETE") {
      if (!event.body) {
        return jsonResponse(400, {
          error: "A session ID or career-history clear request is required.",
        });
      }

      let requestBody: unknown;
      try {
        requestBody = JSON.parse(event.body);
      } catch (error) {
        if (!(error instanceof SyntaxError)) throw error;
        return jsonResponse(400, { error: "Request body must be valid JSON." });
      }

      if (typeof requestBody !== "object" || requestBody === null) {
        return jsonResponse(400, { error: "Delete request is invalid." });
      }

      if ("clearCareer" in requestBody && requestBody.clearCareer === true) {
        const response = await clearCareerHistory(context);
        return jsonResponse(response.statusCode, response.body);
      }

      if (
        !("sessionId" in requestBody) ||
        typeof requestBody.sessionId !== "string" ||
        requestBody.sessionId.length === 0 ||
        requestBody.sessionId.length > 200
      ) {
        return jsonResponse(400, {
          error: "Session ID or clear request is invalid.",
        });
      }

      const response = await deleteCareerSession(
        context,
        requestBody.sessionId,
      );
      return jsonResponse(response.statusCode, response.body);
    }

    if (!event.body) {
      return jsonResponse(400, { error: "Analysis results are required." });
    }

    let requestBody: unknown;
    try {
      requestBody = JSON.parse(event.body);
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
      return jsonResponse(400, { error: "Request body must be valid JSON." });
    }

    if (
      typeof requestBody !== "object" ||
      requestBody === null ||
      !("analysisId" in requestBody) ||
      typeof requestBody.analysisId !== "string" ||
      requestBody.analysisId.length === 0 ||
      requestBody.analysisId.length > 200 ||
      !("scores" in requestBody) ||
      !isAnalysisScores(requestBody.scores)
    ) {
      return jsonResponse(400, { error: "Analysis results are invalid." });
    }

    const response = await saveCareerHistory(
      context,
      requestBody.analysisId,
      requestBody.scores,
    );
    return jsonResponse(response.statusCode, response.body);
  } catch (error) {
    console.error("Career sessions request failed:", getMongoErrorDetails(error));
    return jsonResponse(503, {
      error: "Could not load or save career history. Please try again.",
    });
  }
};
