const TAG = /(#[\p{L}\p{N}_]+)/gu;

/** Splits a caption so its hashtags can be drawn differently from the words around them. */
export const splitCaption = (caption: string) =>
  caption
    .split(TAG)
    .filter(Boolean)
    .map((text) => ({ text, isTag: /^#[\p{L}\p{N}_]+$/u.test(text) }));

/** The distinct hashtags in a caption, lower-cased and without the "#". */
export const tagsIn = (caption: string) => [
  ...new Set((caption.match(TAG) ?? []).map((tag) => tag.slice(1).toLowerCase())),
];
