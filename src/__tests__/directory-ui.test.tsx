import { configure, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { NuqsTestingAdapter, type OnUrlUpdateFunction } from "nuqs/adapters/testing";
import { Directory } from "@/components/Directory";
import { LocaleProvider } from "@/components/locale-provider";
import type { DirectoryRecord } from "@/lib/directory";
import { FACULTY_CODES, facultyNames } from "@/lib/faculties";
import { faculties } from "../../scripts/seed-data";

// Role queries over the full page are slow in jsdom, so allow for a busy machine or CI.
jest.setTimeout(60_000);
configure({ asyncUtilTimeout: 10_000 });

function person(id: string, over: Partial<DirectoryRecord>): DirectoryRecord {
  return {
    person_id: id,
    first_name: "Maia",
    last_name: "Quintanar",
    faculty_code: "FAUA",
    faculty_name: "Architecture, Urbanism and Arts",
    academic_status: "ACTIVE",
    enrollment_year: 2022,
    bio: "Designs low-cost housing prototypes.",
    skills: ["CAD", "Figma"],
    open_to_mentor: true,
    is_featured: true,
    avatar_url: null,
    masked_email: "m***@uni.example",
    masked_phone: "***-***-0101",
    is_unmasked: false,
    relationships: [],
    social_links: [],
    locked_media: ["PORTFOLIO"],
    ...over,
  };
}

const maia = person("1", {
  relationships: [
    {
      person_id: "2",
      first_name: "Zoe",
      last_name: "Tamayo",
      avatar_url: null,
      faculty_code: "FIIS",
      kind: "MENTEE",
    },
  ],
  social_links: [{ platform: "Behance", url: "https://www.behance.net/unihub-demo" }],
});
const zoe = person("2", {
  first_name: "Zoe",
  last_name: "Tamayo",
  faculty_code: "FIIS",
  open_to_mentor: false,
  is_featured: false,
  masked_email: "z***@uni.example",
});

/** Stands in for /api/directory, including its faculty and status filters. */
const directoryApi = jest.fn(async (input: string) => {
  const params = new URL(input, "http://localhost").searchParams;
  const codes = params.get("faculty")?.split(",");
  const status = params.get("status");
  const data = [maia, zoe].filter(
    (row) =>
      (!codes || codes.includes(row.faculty_code)) &&
      (!status || row.academic_status === status),
  );
  return { ok: true, json: async () => ({ data }) };
});

const onUrlUpdate = jest.fn<void, Parameters<OnUrlUpdateFunction>>();

function renderDirectory(searchParams = "") {
  render(
    <NuqsTestingAdapter searchParams={searchParams} onUrlUpdate={onUrlUpdate} hasMemory>
      <LocaleProvider initialLocale="en">
        <Directory />
      </LocaleProvider>
    </NuqsTestingAdapter>,
  );
}

const sidebar = () => within(screen.getByRole("complementary", { name: "Filters" }));
const cardNames = () =>
  screen.queryAllByRole("article").map((card) => within(card).getByRole("heading").textContent);

beforeEach(() => {
  global.fetch = directoryApi as never;
});

it("collapses the sidebar to icons and expands it again", async () => {
  renderDirectory();
  await screen.findAllByRole("article");
  const rail = screen.getByRole("complementary", { name: "Filters" });

  expect(rail).toHaveClass("w-[260px]");
  fireEvent.click(sidebar().getByRole("button", { name: "Collapse filters" }));

  expect(rail).toHaveClass("w-16");
  expect(sidebar().getByRole("button", { name: "Expand filters" })).toHaveAttribute(
    "aria-expanded",
    "false",
  );

  // A section icon in the collapsed rail opens it too.
  fireEvent.click(sidebar().getByRole("button", { name: "Faculty" }));
  expect(rail).toHaveClass("w-[260px]");
});

it("syncs the faculty filter to the URL and the API request", async () => {
  renderDirectory();
  await waitFor(() => expect(cardNames()).toEqual(["Maia Quintanar", "Zoe Tamayo"]));

  fireEvent.click(sidebar().getByRole("checkbox", { name: /FAUA/ }));

  // Filtered at once, before the request below has resolved.
  expect(cardNames()).toEqual(["Maia Quintanar"]);
  await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled());
  expect(onUrlUpdate.mock.lastCall?.[0].queryString).toBe("?faculty=FAUA");
  expect(directoryApi).toHaveBeenCalledWith("/api/directory?faculty=FAUA", expect.anything());

  fireEvent.click(sidebar().getByRole("checkbox", { name: /FIIS/ }));

  await waitFor(() => expect(cardNames()).toHaveLength(2));
  expect(onUrlUpdate.mock.lastCall?.[0].queryString).toBe("?faculty=FAUA,FIIS");
});

it("restores filters from a shared URL and resets an empty result", async () => {
  renderDirectory("?status=ALUMNI&mentor=true");

  expect(await screen.findByText("No one matches these filters")).toBeInTheDocument();
  expect(directoryApi).toHaveBeenCalledWith(
    "/api/directory?status=ALUMNI&mentor=true",
    expect.anything(),
  );
  expect(sidebar().getByRole("switch", { name: "Open to mentor" })).toBeChecked();

  const [resetInResults] = within(screen.getByRole("main")).getAllByRole("button", {
    name: "Reset filters",
  });
  fireEvent.click(resetInResults!);

  await waitFor(() => expect(cardNames()).toHaveLength(2));
  expect(onUrlUpdate.mock.lastCall?.[0].queryString).toBe("");
});

it("opens the profile drawer from a card with masked contact details", async () => {
  renderDirectory();
  await screen.findAllByRole("article");
  const [card] = screen.getAllByRole("article");
  fireEvent.click(within(card!).getByRole("button", { name: "Maia Quintanar" }));

  const drawer = within(await screen.findByRole("dialog", { name: "Maia Quintanar" }));
  expect(drawer.getByText("m***@uni.example")).toBeInTheDocument();
  expect(drawer.getByText("***-***-0101")).toBeInTheDocument();
  expect(drawer.getByText("Mentee")).toBeInTheDocument();
  expect(drawer.getByText("Portfolio locked")).toBeInTheDocument();
  expect(drawer.getByRole("link", { name: "Behance" })).toHaveAttribute(
    "rel",
    "noopener noreferrer",
  );

  fireEvent.click(drawer.getByRole("button", { name: "Request Unmask" }));
  expect(drawer.getByText(/Nothing was sent/)).toBeInTheDocument();

  // Following a connection swaps the profile in place.
  fireEvent.click(drawer.getByRole("button", { name: /Zoe Tamayo/ }));
  const peer = within(await screen.findByRole("dialog", { name: "Zoe Tamayo" }));
  expect(peer.getByText("z***@uni.example")).toBeInTheDocument();
  expect(peer.getByRole("heading", { name: "Zoe Tamayo" })).toHaveFocus();

  fireEvent.click(peer.getByRole("button", { name: "Close" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
});

it("opens the profile drawer from the top mentor tile", async () => {
  renderDirectory();
  fireEvent.click(await screen.findByRole("button", { name: /Top campus mentor/ }));
  expect(await screen.findByRole("dialog", { name: "Maia Quintanar" })).toBeInTheDocument();
});

describe("Ask UniHub", () => {
  const answer = {
    plan: {
      faculties: ["FAUA"],
      openToMentor: true,
      requiredSkills: ["CAD"],
      intentSummary: "Architecture mentors who know CAD.",
    },
    results: [{ ...maia, matchReason: "FAUA student who knows CAD." }],
    latencyMs: 420.4,
    model: "claude-haiku-5-5",
  };
  const askApi = jest.fn();

  beforeEach(() => {
    askApi.mockResolvedValue({ ok: true, json: async () => answer });
    global.fetch = ((url: string, init?: RequestInit) =>
      url === "/api/ai-search" ? askApi(init?.body) : directoryApi(url)) as never;
  });

  const bar = () => within(screen.getByRole("region", { name: "Ask UniHub" }));

  it("shows the extracted filters and matched cards for a demo chip, then clears", async () => {
    renderDirectory("?faculty=FIIS");
    await waitFor(() => expect(cardNames()).toEqual(["Zoe Tamayo"]));

    fireEvent.click(bar().getByRole("button", { name: "Architecture mentors with CAD" }));

    expect(await screen.findByText("FAUA student who knows CAD.")).toBeInTheDocument();
    expect(askApi).toHaveBeenCalledWith('{"query":"Architecture mentors with CAD"}');
    // The earlier sidebar filter would have hidden this match.
    expect(cardNames()).toEqual(["Maia Quintanar"]);
    const pills = bar().getAllByRole("listitem").map((item) => item.textContent);
    expect(pills).toEqual(
      expect.arrayContaining([
        "Faculty: FAUA", "Skill: CAD", "Mentor: Yes", "Claude Haiku", "420ms",
      ]),
    );

    fireEvent.click(bar().getByRole("button", { name: "Clear search" }));
    await waitFor(() => expect(cardNames()).toHaveLength(2));
  });

  it("focuses the bar with the keyboard and retries a failed question", async () => {
    askApi.mockRejectedValueOnce(new Error("offline"));
    renderDirectory();
    await screen.findAllByRole("article");

    fireEvent.keyDown(window, { key: "k", metaKey: true });
    const input = bar().getByRole("textbox", { name: "Ask UniHub" });
    expect(input).toHaveFocus();

    fireEvent.change(input, { target: { value: "CAD mentors" } });
    fireEvent.submit(input);
    fireEvent.click(await screen.findByRole("button", { name: "Try again" }));

    await waitFor(() => expect(cardNames()).toEqual(["Maia Quintanar"]));
    expect(askApi).toHaveBeenCalledTimes(2);
  });
});

it("offers a retry when the directory fails to load", async () => {
  directoryApi.mockRejectedValueOnce(new Error("offline"));
  renderDirectory();
  fireEvent.click(await screen.findByRole("button", { name: "Try again" }));
  await waitFor(() => expect(cardNames()).toHaveLength(2));
});

it("lists the same faculties as the database seed", () => {
  expect(FACULTY_CODES.map((code) => ({ code, name: facultyNames[code].en }))).toEqual(
    faculties.map(({ code, name }) => ({ code, name })),
  );
});
