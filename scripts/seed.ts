import { config } from "dotenv";
import { logger, startTimer } from "@/lib/logger";
import { createServiceClient } from "@/lib/supabase/server";
import {
  faculties,
  media,
  people,
  relationships,
  relationshipTypes,
  socialLinks,
  socialPlatforms,
  studentProfiles,
} from "./seed-data";

const ROUTE = "scripts/seed";

type Result = { error: { message: string } | null };

async function step(table: string, rows: number, request: PromiseLike<Result>) {
  const elapsed = startTimer();
  const { error } = await request;
  if (error) throw new Error(`${table}: ${error.message}`);
  logger.info(`Seeded ${table}`, { route: ROUTE, durationMs: elapsed(), rows });
}

/** Upserts on primary keys, so running it again is safe. Parents go before children. */
async function seed() {
  const db = createServiceClient();

  await step("faculty", faculties.length, db.from("faculty").upsert(faculties));
  await step(
    "relationship_type",
    relationshipTypes.length,
    db.from("relationship_type").upsert(relationshipTypes),
  );
  await step(
    "social_platform",
    socialPlatforms.length,
    db.from("social_platform").upsert(socialPlatforms),
  );
  await step("person", people.length, db.from("person").upsert(people));
  await step(
    "student_profile",
    studentProfiles.length,
    db.from("student_profile").upsert(studentProfiles),
  );
  await step(
    "person_social_link",
    socialLinks.length,
    db.from("person_social_link").upsert(socialLinks),
  );
  await step(
    "person_relationship",
    relationships.length,
    db.from("person_relationship").upsert(relationships),
  );
  await step("person_media", media.length, db.from("person_media").upsert(media));
}

config({ path: ".env.local", quiet: true });

const elapsed = startTimer();
seed()
  .then(() => logger.info("Seed complete", { route: ROUTE, durationMs: elapsed() }))
  .catch((error: unknown) => {
    logger.error("Seed failed", { route: ROUTE, durationMs: elapsed(), error });
    process.exitCode = 1;
  });
