import type { DirectoryRecord } from "./directory";

// With fewer people than this, "top mentor" and the counts would not mean much.
const MIN_PEOPLE = 6;

const crossFacultyPeers = (person: DirectoryRecord) =>
  person.relationships.filter((peer) => peer.faculty_code !== person.faculty_code);

/** Highest score first; ties keep the API's order, which puts featured people first. */
const rank = (people: DirectoryRecord[], score: (person: DirectoryRecord) => number) =>
  people.toSorted((a, b) => score(b) - score(a));

/** Picks the people and counts shown in the bento grid. Null when there is too little to show. */
export function buildSpotlight(everyone: DirectoryRecord[]) {
  const mentors = rank(
    everyone.filter((person) => person.open_to_mentor),
    (person) => person.relationships.length,
  );
  const [topMentor, ...otherMentors] = mentors;
  if (!topMentor || everyone.length < MIN_PEOPLE) return null;

  const [connector] = rank(
    everyone.filter((person) => person !== topMentor),
    (person) => crossFacultyPeers(person).length,
  );
  const connectorPeer = connector && crossFacultyPeers(connector)[0];

  return {
    topMentor,
    otherMentors,
    mentorCount: mentors.length,
    // Every edge appears once on each of its two people.
    crossFacultyCount:
      everyone.reduce((total, person) => total + crossFacultyPeers(person).length, 0) / 2,
    pair: connector && connectorPeer ? { person: connector, peer: connectorPeer } : null,
    portfolios: everyone.filter((person) => person.locked_media.includes("PORTFOLIO")),
  };
}

export type Spotlight = NonNullable<ReturnType<typeof buildSpotlight>>;
