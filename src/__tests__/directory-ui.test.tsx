import { configure, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { NuqsTestingAdapter, type OnUrlUpdateFunction } from "nuqs/adapters/testing";
import { AccountProvider } from "@/components/AccountProvider";
import { AuthModal } from "@/components/AuthModal";
import { Directory } from "@/components/Directory";
import { LocaleProvider } from "@/components/locale-provider";
import type { DirectoryRecord } from "@/lib/directory";

// Role queries over the full page are slow in jsdom, so allow for a busy machine or CI.
jest.setTimeout(60_000);
configure({ asyncUtilTimeout: 10_000 });

function person(id: string, over: Partial<DirectoryRecord>): DirectoryRecord {
  return {
    person_id: id,
    first_name: "Maia",
    last_name: "Quintanar",
    university_code: "UNI",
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
    is_dummy: true,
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
async function respond(input: string) {
  if (input === "/api/me") {
    return { ok: true, status: 200, json: async () => ({ account: null, connections: [] }) as object };
  }
  const params = new URL(input, "http://localhost").searchParams;
  const codes = params.get("faculty")?.split(",");
  const status = params.get("status");
  const data = [maia, zoe].filter(
    (row) =>
      (!codes || codes.includes(row.faculty_code)) &&
      (!status || row.academic_status === status),
  );
  return { ok: true, status: 200, json: async () => ({ data }) as object };
}
const directoryApi = jest.fn(respond);

const onUrlUpdate = jest.fn<void, Parameters<OnUrlUpdateFunction>>();

function renderDirectory(searchParams = "") {
  render(
    <NuqsTestingAdapter searchParams={searchParams} onUrlUpdate={onUrlUpdate} hasMemory>
      <LocaleProvider initialLocale="en">
        <AccountProvider>
          <Directory />
          <AuthModal />
        </AccountProvider>
      </LocaleProvider>
    </NuqsTestingAdapter>,
  );
}

const sidebar = () => within(screen.getByRole("complementary", { name: "Filters" }));
const cardNames = () =>
  screen.queryAllByRole("article").map((card) => within(card).getByRole("heading").textContent);

beforeEach(() => {
  directoryApi.mockImplementation(respond);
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
  renderDirectory("?university=UNI");
  await waitFor(() => expect(cardNames()).toEqual(["Maia Quintanar", "Zoe Tamayo"]));

  fireEvent.click(sidebar().getByRole("checkbox", { name: /FAUA/ }));

  // Filtered at once, before the request below has resolved.
  expect(cardNames()).toEqual(["Maia Quintanar"]);
  await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled());
  expect(onUrlUpdate.mock.lastCall?.[0].queryString).toBe("?university=UNI&faculty=FAUA");
  expect(directoryApi).toHaveBeenCalledWith("/api/directory?university=UNI&faculty=FAUA", expect.anything());

  fireEvent.click(sidebar().getByRole("checkbox", { name: /FIIS/ }));

  await waitFor(() => expect(cardNames()).toHaveLength(2));
  expect(onUrlUpdate.mock.lastCall?.[0].queryString).toBe("?university=UNI&faculty=FAUA,FIIS");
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
  expect(drawer.getByText("1 private image")).toBeInTheDocument();
  expect(drawer.getByRole("link", { name: "Behance" })).toHaveAttribute(
    "rel",
    "noopener noreferrer",
  );

  // Following a connection swaps the profile in place.
  fireEvent.click(drawer.getByRole("button", { name: /Zoe Tamayo/ }));
  const peer = within(await screen.findByRole("dialog", { name: "Zoe Tamayo" }));
  expect(peer.getByText("z***@uni.example")).toBeInTheDocument();
  expect(peer.getByRole("heading", { name: "Zoe Tamayo" })).toHaveFocus();

  fireEvent.click(peer.getByRole("button", { name: "Close" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
});

it("asks a visitor to sign in before requesting contact details", async () => {
  renderDirectory();
  fireEvent.click(await screen.findByRole("button", { name: "Maia Quintanar" }));
  const drawer = within(await screen.findByRole("dialog", { name: "Maia Quintanar" }));
  fireEvent.click(drawer.getByRole("button", { name: /Sign in/ }));
  expect(await screen.findByRole("textbox", { name: /email/i })).toBeInTheDocument();
});

it("opens the profile drawer from the top mentor tile", async () => {
  // The spotlight waits until there are enough people to choose from.
  const more = ["3", "4", "5", "6"].map((id) => person(id, { first_name: "Ada", open_to_mentor: false }));
  directoryApi.mockImplementation(async (input) => ({
    ok: true,
    status: 200,
    json: async () =>
      (input === "/api/me" ? { account: null, connections: [] } : { data: [maia, zoe, ...more] }),
  }));
  renderDirectory();
  fireEvent.click(await screen.findByRole("button", { name: /Top campus mentor/ }));
  expect(await screen.findByRole("dialog", { name: "Maia Quintanar" })).toBeInTheDocument();
});

describe("Ask UniHub", () => {
  const answer = {
    plan: {
      universities: [],
      faculties: ["FAUA"],
      openToMentor: true,
      requiredSkills: ["CAD"],
      intentSummary: "Architecture mentors who know CAD.",
    },
    results: [{ ...maia, matchReason: "FAUA student who knows CAD." }],
    latencyMs: 420.4,
    planMs: 390,
    model: "claude-haiku-5-5",
  };
  const askApi = jest.fn();

  beforeEach(() => {
    askApi.mockResolvedValue({ ok: true, status: 200, json: async () => answer });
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
