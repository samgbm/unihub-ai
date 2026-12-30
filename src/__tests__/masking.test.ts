/** @jest-environment node */
import type { PGlite } from "@electric-sql/pglite";
import { NextRequest } from "next/server";
import { GET } from "@/app/api/directory/route";
import { directoryRecordSchema, toSearchTerms } from "@/lib/directory";
import { SupabaseConfigError } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { createDatabase, loadPersonas } from "../../tests/database";
import * as seed from "../../tests/personas";

jest.mock("@/lib/supabase/server", () => ({ createClient: jest.fn() }));

const rawValues = [
  ...seed.people.flatMap((person) => [person.email, person.phone_number]),
  ...seed.media.map((item) => item.media_id),
];

function expectNoRawPii(payload: string) {
  for (const value of rawValues) expect(payload).not.toContain(value);
}

describe("migrations in Postgres", () => {
  let db: PGlite;

  beforeAll(async () => {
    db = await createDatabase();
    await loadPersonas(db);
  }, 60_000);

  afterEach(() => db.exec("reset role"));
  afterAll(() => db.close());

  it("loads the full synthetic data set", async () => {
    const { rows } = await db.query(`
      select (select count(*)::int from person) as people,
             (select count(*)::int from student_profile) as profiles,
             (select count(*)::int from person_social_link) as links,
             (select count(*)::int from person_relationship) as relationships,
             (select count(*)::int from person_media) as media`);
    expect(rows[0]).toEqual({
      people: 30, profiles: 30, links: 45, relationships: 25, media: 30,
    });
  });

  it.each(["anon", "authenticated"])("gives %s masked rows only", async (role) => {
    await db.exec(`set role ${role}`);
    const { rows } = await db.query<Record<string, unknown>>(
      "select * from v_directory_masked",
    );

    expect(rows).toHaveLength(30);
    expectNoRawPii(JSON.stringify(rows));
    expect(rows.find((row) => row.last_name === "Quintanar")).toMatchObject({
      masked_email: "m***@uni.example",
      masked_phone: "***-***-0101",
      is_unmasked: false,
    });
  });

  it("exposes each relationship from both sides, plus links and media types", async () => {
    await db.exec("set role anon");
    const { rows } = await db.query<Record<string, unknown>>(
      "select * from v_directory_masked",
    );
    const records = rows.map((row) => directoryRecordSchema.parse(row));
    const kinds = (last: string) =>
      records
        .find((record) => record.last_name === last)
        ?.relationships.map((peer) => [peer.last_name, peer.kind]);

    expect(records.flatMap((record) => record.relationships)).toHaveLength(50);
    // Quintanar mentors Cárcamo.
    expect(kinds("Quintanar")).toEqual([["Arizaga", "TEAMMATE"], ["Cárcamo", "MENTEE"]]);
    expect(kinds("Cárcamo")).toContainEqual(["Quintanar", "MENTOR"]);
    expect(records.find((record) => record.last_name === "Quintanar")).toMatchObject({
      social_links: [
        { platform: "Behance", url: "https://www.behance.net/unihub-demo-maia-quintanar" },
        { platform: "LinkedIn", url: expect.stringContaining("https://www.linkedin.com/in/") },
      ],
      locked_media: ["PORTFOLIO"],
      is_dummy: false,
    });
  });

  it.each(["anon", "authenticated"])("denies %s every base table", async (role) => {
    const { rows: tables } = await db.query<{ relname: string; relrowsecurity: boolean }>(
      `select relname, relrowsecurity from pg_class
       where relnamespace = 'public'::regnamespace and relkind = 'r'`,
    );
    expect(tables).toHaveLength(12);

    await db.exec(`set role ${role}`);
    for (const { relname, relrowsecurity } of tables) {
      expect(relrowsecurity).toBe(true);
      await expect(db.query(`select * from ${relname}`)).rejects.toThrow("permission denied");
    }
  });

  it("folds accents in search_text the same way the API folds queries", async () => {
    const { rows } = await db.query<Record<string, string>>(
      "select first_name, last_name, search_text from v_directory_masked",
    );
    for (const { first_name, last_name, search_text } of rows) {
      for (const term of toSearchTerms(`${first_name} ${last_name}`)) {
        expect(search_text).toContain(term);
      }
    }
  });

  it("rejects a relationship with oneself", async () => {
    const id = seed.people[0]?.person_id;
    await expect(
      db.query("insert into person_relationship values ($1, $1, 1)", [id]),
    ).rejects.toThrow("check constraint");
  });
});

describe("GET /api/directory", () => {
  const maskedRow = {
    person_id: seed.people[0]?.person_id,
    first_name: "Maia",
    last_name: "Quintanar",
    university_code: "UNI",
    faculty_code: "FAUA",
    faculty_name: "Architecture, Urbanism and Arts",
    academic_status: "ACTIVE",
    enrollment_year: 2022,
    bio: "",
    skills: ["CAD"],
    open_to_mentor: true,
    is_featured: true,
    avatar_url: null,
    masked_email: "m***@uni.example",
    masked_phone: "***-***-0101",
    is_unmasked: false,
    relationships: [],
    social_links: [],
    locked_media: ["PORTFOLIO"],
    is_dummy: false,
  };

  let logs: jest.SpyInstance[];

  beforeEach(() => {
    logs = (["log", "warn", "error"] as const).map((method) =>
      jest.spyOn(console, method).mockImplementation(() => {}),
    );
  });
  afterEach(() => jest.restoreAllMocks());

  const logged = () => logs.flatMap((spy) => spy.mock.calls.flat()).join("\n");

  function mockRows(data: unknown) {
    const query: Record<string, jest.Mock> & PromiseLike<unknown> = Object.assign(
      Object.fromEntries(
        ["select", "eq", "in", "ilike", "order"].map((name) => [name, jest.fn(() => query)]),
      ),
      {
        then: (resolve: (value: unknown) => unknown) =>
          Promise.resolve({ data, error: null }).then(resolve),
      },
    ) as never;
    const from = jest.fn(() => query);
    jest.mocked(createClient).mockResolvedValue({ from } as never);
    return { from, query };
  }

  const get = (search = "") =>
    GET(new NextRequest(`http://localhost/api/directory${search}`));

  it("queries the masked view with parameterized filters", async () => {
    const { from, query } = mockRows([maskedRow]);

    const response = await get("?faculty=faua,FIC&status=active&mentor=true&q=Mar%C3%ADa%20cad");

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      data: [maskedRow],
      meta: { count: 1, masked: true, latencyMs: expect.any(Number) },
    });
    expect(from.mock.calls).toEqual([["v_directory_masked"]]);
    expect(query.in?.mock.calls).toEqual([["faculty_code", ["FAUA", "FIC"]]]);
    expect(query.eq?.mock.calls).toEqual([
      ["academic_status", "ACTIVE"],
      ["open_to_mentor", true],
    ]);
    expect(query.ilike?.mock.calls).toEqual([
      ["search_text", "%maria%"],
      ["search_text", "%cad%"],
    ]);
    expect(JSON.parse(logged())).toMatchObject({ route: "/api/directory", level: "info" });
  });

  it("strips raw columns if the view ever leaks them", async () => {
    const [person] = seed.people;
    mockRows([{ ...maskedRow, email: person?.email, phone_number: person?.phone_number }]);

    const body = await (await get()).text();

    expect(JSON.parse(body).data).toEqual([maskedRow]);
    expectNoRawPii(body);
  });

  it("fails closed when a masked column holds a raw value", async () => {
    mockRows([{ ...maskedRow, masked_email: seed.people[0]?.email }]);

    const response = await get();
    const body = await response.text();

    expect(response.status).toBe(502);
    expect(JSON.parse(body).data).toEqual([]);
    expectNoRawPii(body + logged());
  });

  it("rejects invalid parameters without touching the database", async () => {
    const response = await get("?faculty=FAUA,1;--&status=EXPELLED&mentor=maybe");
    expect(response.status).toBe(400);
    expect(createClient).not.toHaveBeenCalled();
  });

  it("returns 503 instead of crashing when Supabase is not configured", async () => {
    jest.mocked(createClient).mockRejectedValue(new SupabaseConfigError("Missing"));
    expect((await get()).status).toBe(503);
  });
});

describe("toSearchTerms", () => {
  it("folds accents and drops LIKE wildcards", () => {
    expect(toSearchTerms(" Montañez  %_* CAD ")).toEqual(["montanez", "cad"]);
    expect(toSearchTerms()).toEqual([]);
  });
});
