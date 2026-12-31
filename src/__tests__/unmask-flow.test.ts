/** @jest-environment node */
import type { PGlite } from "@electric-sql/pglite";
import { NextRequest } from "next/server";
import { GET as getDirectory } from "@/app/api/directory/route";
import { DELETE as deleteAccount, GET as getMe, PUT as putMe } from "@/app/api/me/route";
import { DELETE, GET, PATCH, POST } from "@/app/api/unmask/route";
import type { MeResponse } from "@/lib/account";
import { FACULTY_CODES, facultyNames, universityOf } from "@/lib/faculties";
import { createClient } from "@/lib/supabase/server";
import { actAs, createDatabase, createUser } from "../../tests/database";

jest.mock("@/lib/supabase/server", () => ({ createClient: jest.fn() }));

/**
 * The real routes on the real migrations. Only the network between them is replaced: calls
 * run in Postgres as the current user, under the same roles and grants as in production.
 */
let db: PGlite;
let user: string | null = null;

type DbError = { code: string; message: string };

const args = (params: Record<string, unknown>) => ({
  names: Object.keys(params).map((name, index) => `${name} => $${index + 1}`).join(", "),
  values: Object.values(params).map((value) =>
    value && typeof value === "object" && !Array.isArray(value) ? JSON.stringify(value) : value,
  ),
});

async function run(sql: string, values: unknown[] = []) {
  await actAs(db, user);
  try {
    const { rows } = await db.query<Record<string, unknown>>(sql, values);
    return { data: rows, error: null };
  } catch (error) {
    const { code, message } = error as DbError;
    return { data: null, error: { code, message } };
  } finally {
    await db.exec("reset role");
  }
}

const client = {
  auth: {
    getClaims: async () => ({ data: user ? { claims: { sub: user } } : null }),
    signOut: async () => ({ error: null }),
  },
  async rpc(name: string, params: Record<string, unknown> = {}) {
    const { names, values } = args(params);
    const { data, error } = await run(`select ${name}(${names}) as result`, values);
    return error ? { data: null, error } : { data: data[0]?.result ?? null, error: null };
  },
  from(view: string) {
    const query = {
      select: () => query,
      order: () => query,
      then: (resolve: (value: unknown) => unknown) => run(`select * from ${view}`).then(resolve),
    };
    return query;
  },
  storage: { from: () => ({ list: async () => ({ data: [], error: null }) }) },
};

const request = (path: string, method = "GET", body?: unknown) =>
  new NextRequest(`http://localhost${path}`, { method, body: body ? JSON.stringify(body) : undefined });
async function read(response: Response) {
  return { status: response.status, body: await response.json() };
}

const ask = async (targetId: string) =>
  read(await POST(request("/api/unmask", "POST", { targetId, purpose: "MENTOR", message: "Hi" })));
const answer = async (requestId: string, action: "APPROVE" | "DECLINE") =>
  read(await PATCH(request("/api/unmask", "PATCH", { requestId, action })));
const contactOf = async (id: string) => read(await GET(request(`/api/unmask?person=${id}`)));
const withdraw = async (id: string) => read(await DELETE(request(`/api/unmask?id=${id}`, "DELETE")));
const me = async () => (await read(await getMe(request("/api/me")))).body as MeResponse;
const directory = async () => (await read(await getDirectory(request("/api/directory")))).body.data;

type Person = { user: string; id: string; email: string };

async function join(name: string, over: Record<string, unknown> = {}, domain = "uni.pe"): Promise<Person> {
  const email = `${name.toLowerCase()}@${domain}`;
  user = await createUser(db, email);
  const saved = await read(
    await putMe(
      request("/api/me", "PUT", {
        first_name: name,
        last_name: "Example",
        phone_number: "+51 900 000 001",
        is_public: false,
        faculty_code: "FIIS",
        academic_status: "ACTIVE",
        enrollment_year: 2023,
        bio: "",
        skills: ["SQL"],
        open_to_mentor: false,
        links: { GITHUB: name.toLowerCase() },
        ...over,
      }),
    ),
  );
  expect(saved).toEqual({ status: 200, body: { saved: true } });
  return { user, id: (await me()).account!.person!.person_id, email };
}

beforeAll(async () => {
  db = await createDatabase();
}, 60_000);
afterAll(() => db.close());

beforeEach(async () => {
  for (const method of ["log", "warn", "error"] as const) {
    jest.spyOn(console, method).mockImplementation(() => {});
  }
  jest.mocked(createClient).mockResolvedValue(client as never);
  await db.exec("delete from auth.users; delete from person");
});
afterEach(() => jest.restoreAllMocks());

describe("consent", () => {
  it("keeps contact details hidden until the person asked approves, then shows both sides", async () => {
    const ana = await join("Ana");
    const beto = await join("Beto");

    user = ana.user;
    const sent = await ask(beto.id);
    expect(sent).toMatchObject({
      status: 201,
      body: { status: "PENDING", credits_left: 4, unmasked: null },
    });
    expect(JSON.stringify(sent)).not.toContain(beto.email);
    expect((await contactOf(beto.id)).status).toBe(404);
    // Asking is not consent, so the sender cannot approve their own request.
    expect((await answer(sent.body.request_id, "APPROVE")).status).toBe(404);

    user = beto.user;
    expect((await me()).connections).toMatchObject([{ direction: "INCOMING", message: "Hi" }]);
    expect(await answer(sent.body.request_id, "APPROVE")).toMatchObject({
      status: 200,
      body: { status: "APPROVED", unmasked: { email: ana.email, is_unmasked: true } },
    });

    user = ana.user;
    expect((await contactOf(beto.id)).body.unmasked).toMatchObject({
      email: beto.email,
      phone_number: "+51 900 000 001",
    });
    // The directory stays masked even for the approved pair.
    expect(JSON.stringify(await directory())).not.toContain(beto.email);
  });

  it("shows nothing to anyone outside the approved pair", async () => {
    const [ana, beto, eva] = [await join("Ana"), await join("Beto"), await join("Eva")];
    user = ana.user;
    const { body } = await ask(beto.id);
    user = beto.user;
    await answer(body.request_id, "APPROVE");

    user = eva.user;
    expect((await contactOf(beto.id)).status).toBe(404);
    expect((await answer(body.request_id, "DECLINE")).status).toBe(404);
    expect((await withdraw(body.request_id)).status).toBe(404);
    user = null;
    expect(await contactOf(beto.id)).toEqual({ status: 401, body: { error: "SIGN_IN_REQUIRED" } });
  });

  it("returns no contact details when declined, and does not allow asking again", async () => {
    const [ana, beto] = [await join("Ana"), await join("Beto")];
    user = ana.user;
    const { body } = await ask(beto.id);
    user = beto.user;
    expect((await answer(body.request_id, "DECLINE")).body).toMatchObject({
      status: "DECLINED",
      unmasked: null,
    });
    user = ana.user;
    expect((await withdraw(body.request_id)).status).toBe(404);
    expect(await ask(beto.id)).toEqual({ status: 409, body: { error: "ALREADY_REQUESTED" } });
  });

  it("lets either side stop sharing", async () => {
    const [ana, beto] = [await join("Ana"), await join("Beto")];
    user = ana.user;
    const { body } = await ask(beto.id);
    user = beto.user;
    await answer(body.request_id, "APPROVE");
    await answer(body.request_id, "DECLINE");
    expect((await contactOf(ana.id)).status).toBe(404);

    await answer(body.request_id, "APPROVE");
    user = ana.user;
    expect((await withdraw(body.request_id)).status).toBe(200);
    expect((await contactOf(beto.id)).status).toBe(404);
    expect((await directory())[0].relationships).toEqual([]);
  });
});

describe("credits", () => {
  it("rejects a sixth request in a day, and withdrawing refunds nothing", async () => {
    const people: Person[] = [];
    for (const name of ["Bea", "Caro", "Dani", "Elio", "Fabi", "Gael"]) people.push(await join(name));
    const ana = await join("Ana");
    user = ana.user;
    const sent = [];
    for (const person of people.slice(0, 5)) sent.push(await ask(person.id));
    expect(sent.map(({ body }) => body.credits_left)).toEqual([4, 3, 2, 1, 0]);

    await withdraw(sent[0]!.body.request_id);
    expect(await ask(people[5]!.id)).toEqual({ status: 429, body: { error: "NO_CREDITS" } });
    expect((await me()).account!.credits_left).toBe(0);

    await db.exec("update credit_usage set used_on = used_on - 1");
    expect((await ask(people[5]!.id)).body.credits_left).toBe(4);
  });

  it("charges nothing for a request that is refused", async () => {
    const ana = await join("Ana");
    expect((await ask(ana.id)).status).toBe(400);
    expect((await ask(crypto.randomUUID())).status).toBe(400);
    expect((await me()).account!.credits_left).toBe(5);
  });
});

describe("who can see and do what", () => {
  it("lists only public profiles to visitors, and everyone to members", async () => {
    await join("Ana", { is_public: true });
    await join("Beto", { faculty_code: "ING" }, "upc.edu.pe");
    const names = async () => (await directory()).map((p: { first_name: string }) => p.first_name).sort();

    expect(await names()).toEqual(["Ana", "Beto"]);
    expect((await directory())[0]).toMatchObject({
      masked_email: expect.stringMatching(/^[ab]\*{3}@/),
      masked_phone: "***-***-0001",
    });
    user = null;
    expect(await names()).toEqual(["Ana"]);
  });

  it.each([
    ["another domain", "ana@gmail.com", true],
    ["a lookalike domain", "ana@uni.pe.example.com", true],
    ["an unconfirmed address", "ana@uni.pe", false],
  ])("treats %s as a visitor", async (_case, email, confirmed) => {
    const beto = await join("Beto");
    user = await createUser(db, email, confirmed);
    expect((await me()).account).toMatchObject({ university_code: null, is_admin: false, person: null });
    expect(await directory()).toEqual([]);
    expect(await ask(beto.id)).toEqual({ status: 403, body: { error: "PROFILE_REQUIRED" } });
  });

  it("lets the admin answer a request sent to a dummy profile", async () => {
    const dummyId = "00000000-0000-4000-8000-000000000099";
    await db.exec("reset role");
    await db.query(
      `insert into person (person_id, first_name, last_name, email, phone_number, is_public, is_dummy)
       values ($1, 'Dummy', 'Profile', 'dummy.profile@uni.example', '+51 900 000 099', true, true)`,
      [dummyId],
    );
    await db.query(
      `insert into student_profile (person_id, faculty_id, enrollment_year) values ($1, 3, 2022)`,
      [dummyId],
    );

    user = await createUser(db, "samuelsan333@gmail.com");
    expect((await me()).account).toMatchObject({ is_admin: true, university_code: null });
    const saved = await read(
      await putMe(
        request("/api/me", "PUT", {
          first_name: "Admin",
          last_name: "Tester",
          phone_number: "+51 900 000 001",
          is_public: false,
          faculty_code: "FIIS",
          academic_status: "ACTIVE",
          enrollment_year: 2023,
          bio: "",
          skills: [],
          open_to_mentor: false,
          links: {},
        }),
      ),
    );
    expect(saved.status).toBe(200);
    const sent = await ask(dummyId);
    expect(sent.status).toBe(201);
    expect(await answer(sent.body.request_id, "APPROVE")).toMatchObject({
      status: 200,
      body: { status: "APPROVED", unmasked: { email: "dummy.profile@uni.example", is_unmasked: true } },
    });
    expect((await contactOf(dummyId)).body.unmasked.email).toBe("dummy.profile@uni.example");
  });

  it("refuses a faculty of another university", async () => {
    user = await createUser(db, "ana@upc.edu.pe");
    const { error } = await client.rpc("save_profile", {
      p_first_name: "Ana", p_last_name: "Example", p_phone: "", p_is_public: true,
      p_faculty_code: "FIIS", p_academic_status: "ACTIVE", p_enrollment_year: 2023,
      p_bio: "", p_skills: [], p_open_to_mentor: false, p_links: {},
    });
    expect(error?.message).toBe("INVALID_PROFILE");
  });

  it("erases everything when an account is deleted", async () => {
    const [ana, beto] = [await join("Ana"), await join("Beto")];
    await ask(ana.id);
    expect((await read(await deleteAccount(request("/api/me", "DELETE")))).status).toBe(200);
    user = ana.user;
    expect((await me()).connections).toEqual([]);
    expect(JSON.stringify(await directory())).not.toContain(beto.id);
  });
});

describe("files", () => {
  const upload = (owner: string, file: string) =>
    run("insert into storage.objects (bucket_id, name) values ('media', $1)", [`${owner}/${file}`]);
  const visible = async (file: string) =>
    (await run("select name from storage.objects where name like $1", [`%/${file}`])).data?.length === 1;

  it("opens portfolio images to approved connections only", async () => {
    const [ana, beto] = [await join("Ana", { is_public: true }), await join("Beto")];
    const [photo, work] = [crypto.randomUUID(), crypto.randomUUID()];
    user = ana.user;
    for (const [id, type] of [[photo, "PHOTO"], [work, "PORTFOLIO"]] as const) {
      expect((await upload(ana.id, id)).error).toBeNull();
      expect((await client.rpc("add_media", { p_media_id: id, p_type: type, p_title: "" })).error).toBeNull();
    }
    expect((await upload(beto.id, crypto.randomUUID())).error).not.toBeNull();

    user = null;
    expect([await visible(photo), await visible(work)]).toEqual([true, false]);
    user = beto.user;
    expect([await visible(photo), await visible(work)]).toEqual([true, false]);

    const { body } = await ask(ana.id);
    user = ana.user;
    await answer(body.request_id, "APPROVE");
    user = beto.user;
    expect(await visible(work)).toBe(true);
    expect((await contactOf(ana.id)).body.unmasked.portfolio).toMatchObject([
      { url: `/api/media/${ana.id}/${work}`, kind: "IMAGE" },
    ]);
  });

  it("keeps clips behind consent and lets only their owner caption them", async () => {
    const [ana, beto] = [await join("Ana", { is_public: true }), await join("Beto")];
    const clip = crypto.randomUUID();
    const caption = (title: string) => client.rpc("caption_media", { p_media_id: clip, p_title: title });
    user = ana.user;
    await run("insert into storage.objects (bucket_id, name, metadata) values ('media', $1, $2)", [
      `${ana.id}/${clip}`, JSON.stringify({ mimetype: "video/mp4" }),
    ]);
    const add = (type: string) => client.rpc("add_media", { p_media_id: clip, p_type: type, p_title: "" });
    expect((await add("PHOTO")).error?.message).toBe("INVALID_MEDIA");
    expect((await add("PORTFOLIO")).error).toBeNull();
    expect((await caption("Bridge test #concrete")).error).toBeNull();
    expect((await caption("x".repeat(281))).error?.message).toBe("INVALID_MEDIA");

    user = beto.user;
    expect(await visible(clip)).toBe(false);
    expect((await caption("Mine now")).error?.message).toBe("NOT_FOUND");
    expect((await run("select private.portfolio($1)", [ana.id])).error?.code).toBe("42501");

    const { body } = await ask(ana.id);
    user = ana.user;
    await answer(body.request_id, "APPROVE");
    user = beto.user;
    expect(await visible(clip)).toBe(true);
    expect((await contactOf(ana.id)).body.unmasked.portfolio).toMatchObject([
      { kind: "VIDEO", title: "Bridge test #concrete" },
    ]);
  });
});

it("keeps the app's faculty list the same as the database's", async () => {
  const { rows } = await db.query(`
    select f.code, f.name, u.code as university
    from faculty f join university u using (university_id) order by f.code`);
  expect(rows).toEqual(
    [...FACULTY_CODES].sort().map((code) => ({
      code, name: facultyNames[code].en, university: universityOf(code),
    })),
  );
});
