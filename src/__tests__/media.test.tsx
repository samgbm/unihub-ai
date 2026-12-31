import { fireEvent, render, screen, within } from "@testing-library/react";
import { LocaleProvider } from "@/components/locale-provider";
import { PortfolioGallery } from "@/components/PortfolioGallery";
import { SlideOver } from "@/components/SlideOver";
import type { PortfolioItem } from "@/lib/account";
import { splitCaption, tagsIn } from "@/lib/caption";
import type { DirectoryRecord } from "@/lib/directory";
import { scrubMp4 } from "@/lib/scrub-mp4";

const person = {
  person_id: "1",
  first_name: "Maia",
  last_name: "Quintanar",
  faculty_code: "FAUA",
  avatar_url: null,
} as DirectoryRecord;

const items: PortfolioItem[] = [
  { media_id: "a", title: "Housing model #CAD", kind: "IMAGE", url: "/a.svg" },
  { media_id: "b", title: "Site walk #site", kind: "VIDEO", url: "/b" },
  { media_id: "c", title: "Section #cad", kind: "IMAGE", url: "/c" },
];

function open(name: string) {
  render(
    <LocaleProvider initialLocale="en">
      <PortfolioGallery person={person} items={items} />
    </LocaleProvider>,
  );
  fireEvent.click(screen.getByRole("button", { name }));
  return within(screen.getByRole("dialog"));
}

it("opens a photo in a stage that does not depend on the photo's own size", () => {
  const viewer = open("Open Housing model #CAD");
  const image = viewer.getByRole("img", { name: "Housing model #CAD" });
  expect(image).toHaveAttribute("src", "/a.svg");
  // Regression: an SVG with only a viewBox collapsed to 0x0 in a shrink-to-fit dialog.
  expect(image).toHaveClass("size-full", "object-contain");
  expect(screen.getByRole("dialog")).toHaveClass("w-full", "h-dvh");
});

it("moves between photos and clips with the arrow keys and closes", () => {
  const viewer = open("Open Housing model #CAD");
  fireEvent.keyDown(screen.getByRole("dialog"), { key: "ArrowRight" });
  expect(viewer.getByText("2 of 3")).toBeInTheDocument();
  expect(screen.getByRole("dialog").querySelector("video")).toHaveAttribute("src", "/b");
  fireEvent.click(viewer.getByRole("button", { name: "Close" }));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

it("leaves the profile open when the viewer inside it closes", () => {
  const onClose = jest.fn();
  render(
    <LocaleProvider initialLocale="en">
      <SlideOver open onClose={onClose} side="right" label="Maia">
        <PortfolioGallery person={person} items={items} />
      </SlideOver>
    </LocaleProvider>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Open Section #cad" }));
  const viewer = screen.getByRole("dialog", { name: "Section #cad" });
  fireEvent.click(within(viewer).getByRole("button", { name: "Close" }));
  expect(viewer).not.toHaveAttribute("open");
  expect(onClose).not.toHaveBeenCalled();
});

it("says so when a photo fails to load", () => {
  const viewer = open("Open Housing model #CAD");
  fireEvent.error(viewer.getByRole("img", { name: "Housing model #CAD" }));
  expect(viewer.getByRole("alert")).toHaveTextContent("This post didn't load.");
});

it("filters the grid by hashtag", () => {
  render(
    <LocaleProvider initialLocale="en">
      <PortfolioGallery person={person} items={items} />
    </LocaleProvider>,
  );
  fireEvent.click(screen.getByRole("button", { name: "#cad" }));
  expect(screen.getAllByRole("button", { name: /^Open/ })).toHaveLength(2);
});

it("reads hashtags out of captions", () => {
  expect(tagsIn("Diseño #Años90 y #cad, #CAD")).toEqual(["años90", "cad"]);
  expect(splitCaption("A #b c")).toEqual([
    { text: "A ", isTag: false },
    { text: "#b", isTag: true },
    { text: " c", isTag: false },
  ]);
});

it("blanks location metadata in an MP4 without moving anything", () => {
  const box = (type: string, ...parts: Uint8Array[]) => {
    const size = 8 + parts.reduce((total, part) => total + part.length, 0);
    const out = new Uint8Array(size);
    new DataView(out.buffer).setUint32(0, size);
    out.set([...type].map((char) => char.charCodeAt(0)), 4);
    let at = 8;
    for (const part of parts) {
      out.set(part, at);
      at += part.length;
    }
    return out;
  };
  const text = (value: string) => Uint8Array.from([...value].map((char) => char.charCodeAt(0)));
  const gps = text("+00.0000-000.0000/");
  const inner = box("moov", box("mvhd", text("keep")), box("trak", box("meta", gps)), box("udta", gps));
  const file = box("wrap", inner, box("mdat", text("frames"))).slice(8);
  const length = file.length;

  const output = String.fromCharCode(...scrubMp4(file));
  expect(output).toHaveLength(length);
  expect(output).not.toContain("+00.0000");
  expect(output).toContain("keep");
  expect(output.endsWith("mdatframes")).toBe(true);
});
