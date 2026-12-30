/** @jest-environment node */
import Anthropic from "@anthropic-ai/sdk";
import { NextRequest } from "next/server";
import { POST } from "@/app/api/ai-search/route";
import { fallbackPlan } from "@/lib/ai/fallbackPlan";
import { SupabaseConfigError } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { people, studentProfiles } from "../../tests/personas";

jest.mock("@/lib/supabase/server", () => ({ createClient: jest.fn() }));
jest.mock("@anthropic-ai/sdk", () => ({ __esModule: true, default: jest.fn() }));

const maia = {
  person_id: "1",
  first_name: "Maia",
  last_name: "Quintanar",
  university_code: "UNI",
  faculty_code: "FAUA",
  faculty_name: "Architecture, Urbanism and Arts",
  academic_status: "ACTIVE",
  enrollment_year: 2022,
  bio: "",
  skills: ["CAD", "Revit"],
  open_to_mentor: true,
  is_featured: true,
  avatar_url: null,
  masked_email: "m***@uni.example",
  masked_phone: "***-***-0101",
  is_unmasked: false,
  relationships: [
    { person_id: "6", first_name: "Nicolás", last_name: "Arizaga", avatar_url: null, faculty_code: "FIC", kind: "TEAMMATE" },
  ],
  social_links: [],
  locked_media: ["PORTFOLIO"],
  is_dummy: false,
};

const claudeOutput = {
  universities: [],
  faculties: ["FAUA"],
  academicStatus: null,
  openToMentor: true,
  requiredSkills: ["cad"],
  relationshipType: null,
  intentSummary: "Architecture students who know CAD and can mentor.",
};

const QUESTION = "Find Architecture students who know CAD and are open to mentoring";

const createMessage = jest.fn();
let logs: jest.SpyInstance[];

const logged = () =>
  logs.flatMap((spy) => spy.mock.calls.flat()).map((line) => JSON.parse(line));

function reply(output: unknown, stop_reason = "end_turn") {
  const text = typeof output === "string" ? output : JSON.stringify(output);
  createMessage.mockResolvedValue({
    content: [{ type: "text", text }],
    stop_reason,
    usage: { input_tokens: 900, output_tokens: 70 },
  });
}

function mockDatabase(result: { data: unknown; error: unknown } = { data: [maia], error: null }) {
  const query: Record<string, jest.Mock> = {};
  for (const name of ["select", "eq", "in", "contains", "order"]) {
    query[name] = jest.fn(() => query);
  }
  Object.assign(query, {
    then: (resolve: (value: unknown) => unknown) => Promise.resolve(result).then(resolve),
  });
  const from = jest.fn(() => query);
  jest.mocked(createClient).mockResolvedValue({ from } as never);
  return { from, query };
}

const post = (body: unknown, headers?: HeadersInit) =>
  POST(
    new NextRequest("http://localhost/api/ai-search", {
      method: "POST",
      body: typeof body === "string" ? body : JSON.stringify(body),
      headers,
    }),
  );

beforeEach(() => {
  process.env.ANTHROPIC_API_KEY = "test-key";
  jest.mocked(Anthropic).mockImplementation(() => ({ messages: { create: createMessage } }) as never);
  logs = (["log", "warn", "error"] as const).map((method) =>
    jest.spyOn(console, method).mockImplementation(() => {}),
  );
});
afterEach(() => {
  logs.forEach((spy) => spy.mockRestore());
  createMessage.mockReset();
  delete process.env.ANTHROPIC_API_KEY;
});

describe("POST /api/ai-search", () => {
  it("turns Claude's plan into parameterized filters on the masked view", async () => {
    reply(claudeOutput);
    const { from, query } = mockDatabase();

    const response = await post({ query: QUESTION });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      plan: {
        universities: [],
        faculties: ["FAUA"],
        openToMentor: true,
        requiredSkills: ["CAD"],
        intentSummary: claudeOutput.intentSummary,
      },
      results: [
        { ...maia, matchReason: "FAUA student who knows CAD and is open to mentoring." },
      ],
      latencyMs: expect.any(Number),
      planMs: expect.any(Number),
      model: "claude-haiku-5-5",
    });
    expect(new Set(from.mock.calls.flat())).toEqual(new Set(["v_directory_masked"]));
    expect(query.in?.mock.calls).toEqual([["faculty_code", ["FAUA"]]]);
    expect(query.eq?.mock.calls).toEqual([["open_to_mentor", true]]);
    expect(query.contains?.mock.calls).toEqual([["skills", '{"CAD"}']]);
  });

  it("logs latency and token usage, but not the question", async () => {
    reply(claudeOutput);
    mockDatabase();
    await post({ query: QUESTION });

    expect(logged()).toEqual([
      expect.objectContaining({
        route: "/api/ai-search",
        level: "info",
        durationMs: expect.any(Number),
        model: "claude-haiku-5-5",
        inputTokens: 900,
        outputTokens: 70,
      }),
    ]);
    expect(JSON.stringify(logged())).not.toContain(QUESTION);
  });

  it("filters relationships from the matching side of the edge", async () => {
    mockDatabase();
    for (const [relationshipType, kind] of [["TEAMMATE", "TEAMMATE"], ["MENTOR", "MENTEE"]]) {
      reply({ ...claudeOutput, requiredSkills: [], relationshipType });
      const { query } = mockDatabase();
      await post({ query: QUESTION });
      expect(query.contains?.mock.calls).toEqual([["relationships", JSON.stringify([{ kind }])]]);
    }
  });

  it("quotes skills so they cannot change the filter", async () => {
    reply({ ...claudeOutput, requiredSkills: ['x","y"}'] });
    const { query } = mockDatabase();
    await post({ query: QUESTION });
    expect(query.contains?.mock.calls).toEqual([["skills", '{"x\\",\\"y\\"}"}']]);
  });

  it.each([
    ["text that is not JSON", "SELECT * FROM person"],
    ["an unknown faculty", { ...claudeOutput, faculties: ["HOGWARTS"] }],
    ["an extra key", { ...claudeOutput, sql: "DROP TABLE person" }],
    ["a missing key", { faculties: ["FAUA"] }],
  ])("rejects %s with Zod and falls back to keywords", async (_name, output) => {
    reply(output);
    const { query } = mockDatabase();

    const response = await post({ query: QUESTION });
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.model).toBe("keyword-fallback");
    expect(body.plan).toMatchObject({
      faculties: ["FAUA", "ARQ"],
      openToMentor: true,
      requiredSkills: ["CAD"],
    });
    expect(body.results).toHaveLength(1);
    expect(query.in?.mock.calls).toEqual([["faculty_code", ["FAUA", "ARQ"]]]);
    expect(logged()).toContainEqual(
      expect.objectContaining({ level: "warn", route: "/api/ai-search" }),
    );
  });

  it("falls back when the API errors, is cut off, or has no key", async () => {
    mockDatabase();
    const model = async () => (await (await post({ query: QUESTION })).json()).model;

    createMessage.mockRejectedValueOnce(new Error("429 rate_limit_error"));
    expect(await model()).toBe("keyword-fallback");

    reply(claudeOutput, "max_tokens");
    expect(await model()).toBe("keyword-fallback");

    createMessage.mockClear();
    delete process.env.ANTHROPIC_API_KEY;
    expect(await model()).toBe("keyword-fallback");
    expect(createMessage).not.toHaveBeenCalled();
  });

  it("returns nobody when the question has no filters", async () => {
    reply({ ...claudeOutput, faculties: [], openToMentor: null, requiredSkills: [] });
    mockDatabase();
    const response = await post({ query: "asdf" });
    expect(response.status).toBe(200);
    expect((await response.json()).results).toEqual([]);
  });

  it("writes the reason in the visitor's language", async () => {
    reply(claudeOutput);
    mockDatabase();
    const response = await post({ query: QUESTION }, { cookie: "locale=es" });
    const [match] = (await response.json()).results;
    expect(match.matchReason).toBe("Estudiante de FAUA que maneja CAD y ofrece mentoría.");
  });

  it.each([["not json"], [{}], [{ query: "  " }], [{ query: "a".repeat(201) }]])(
    "rejects an invalid body without calling Claude: %p",
    async (body) => {
      expect((await post(body)).status).toBe(400);
      expect(createMessage).not.toHaveBeenCalled();
    },
  );

  it("answers 502 or 503 instead of crashing when the database is unavailable", async () => {
    reply(claudeOutput);
    mockDatabase({ data: null, error: { code: "500", message: "down" } });
    expect((await post({ query: QUESTION })).status).toBe(502);

    jest.mocked(createClient).mockRejectedValue(new SupabaseConfigError("Missing"));
    expect((await post({ query: QUESTION })).status).toBe(503);
  });

  it("fails closed when a masked column holds a raw value", async () => {
    reply(claudeOutput);
    mockDatabase({ data: [{ ...maia, masked_email: people[0]?.email }], error: null });
    const response = await post({ query: QUESTION });
    expect(response.status).toBe(502);
    expect((await response.text()) + JSON.stringify(logged())).not.toContain(people[0]?.email);
  });
});

describe("fallbackPlan", () => {
  const skills = [...new Set(studentProfiles.flatMap((profile) => profile.skills))];
  const plan = (query: string) => {
    const { intentSummary, ...filters } = fallbackPlan(query, skills, "en");
    expect(intentSummary).toBeTruthy();
    return filters;
  };

  it.each([
    ["Architecture mentors with CAD", { faculties: ["FAUA", "ARQ"], openToMentor: true, requiredSkills: ["CAD"] }],
    ["CS teammates for hackathons", { faculties: ["FIIS", "FC", "ING", "FCM", "FISI"], requiredSkills: [], relationshipType: "TEAMMATE" }],
    ["Alumni open to mentoring", { faculties: [], academicStatus: "ALUMNI", openToMentor: true, requiredSkills: [] }],
    ["Civil Engineering alumni", { faculties: ["FIC", "ING"], academicStatus: "ALUMNI", requiredSkills: [] }],
    ["Egresados de Economía", { faculties: ["FIEECS", "ECO", "FCE"], academicStatus: "ALUMNI", requiredSkills: [] }],
    ["someone who knows R and c++", { faculties: [], requiredSkills: ["C++", "R"] }],
    ["Textile Chemistry", { faculties: [], requiredSkills: ["Textile Chemistry"] }],
    ["UPC architecture students", { universities: ["UPC"], faculties: ["ARQ"], requiredSkills: [] }],
    ["who are you", { faculties: [], requiredSkills: [] }],
  ])("reads %p", (query, expected) => expect(plan(query)).toEqual({ universities: [], ...expected }));
});
