import { PrismaClient } from "@prisma/client";
import { MeiliSearch  } from "meilisearch";

const prisma = new PrismaClient();
const meili  = new MeiliSearch({
  host:   process.env.MEILISEARCH_HOST   ?? "http://localhost:7700",
  apiKey: process.env.MEILISEARCH_API_KEY ?? "masterKey",
});

const DRY_RUN  = process.argv.includes("--dry-run");
const BATCH    = 100; // records per Meilisearch batch

async function reindex() {
  console.log(`🔄 HackRadar Meilisearch Re-index${DRY_RUN ? " (DRY RUN)" : ""}`);
  console.log(`   Host: ${process.env.MEILISEARCH_HOST ?? "http://localhost:7700"}`);

  const index = meili.index("hackathons");

  // 1. Delete all existing documents
  if (!DRY_RUN) {
    console.log("\n🗑  Clearing existing index…");
    await index.deleteAllDocuments();
    // Wait for deletion to complete
    await new Promise(r => setTimeout(r, 2000));
  }

  // 2. Count total records
  const total = await prisma.hackathon.count({
    where: { status: { notIn: ["CANCELLED"] } },
  });
  console.log(`\n📊 ${total} hackathons to index`);

  // 3. Fetch and index in batches
  let indexed = 0;
  let cursor:  string | undefined;

  while (true) {
    const batch = await prisma.hackathon.findMany({
      where:   { status: { notIn: ["CANCELLED"] } },
      select: {
        id:true, slug:true, title:true, shortDescription:true,
        organizer:true, genre:true, subGenre:true, city:true,
        locationType:true, status:true, tags:true,
        registrationFee:true, prizeAmount:true, prizePot:true,
        registrationClose:true, eventStartDate:true,
        isFeatured:true, isVerified:true,
        latitude:true, longitude:true,
        createdAt:true,
      },
      orderBy: { createdAt: "asc" },
      take:    BATCH,
      ...(cursor ? { skip:1, cursor:{ id:cursor } } : {}),
    });

    if (batch.length === 0) break;
    const lastInBatch = batch[batch.length - 1]!; // non-empty per the check above

    const docs = batch.map(h => ({
      id:               h.id,
      slug:             h.slug,
      title:            h.title,
      shortDescription: h.shortDescription,
      organizer:        h.organizer,
      genre:            h.genre,
      subGenre:         h.subGenre ?? "",
      city:             h.city,
      locationType:     h.locationType,
      status:           h.status,
      tags:             h.tags,
      registrationFee:  h.registrationFee,
      prizeAmount:      h.prizeAmount ?? 0,
      prizePot:         h.prizePot ?? "",
      registrationClose:h.registrationClose.getTime(),
      eventStartDate:   h.eventStartDate.getTime(),
      isFeatured:       h.isFeatured,
      isVerified:       h.isVerified,
      createdAt:        h.createdAt.getTime(),
      ...(h.latitude && h.longitude
        ? { _geo: { lat: h.latitude, lng: h.longitude } }
        : {}),
    }));

    if (!DRY_RUN) {
      const task = await index.addDocuments(docs, { primaryKey: "id" });
      // Don't wait for indexing — fire and move on (Meili processes async)
      console.log(`  ✓ Batch ${Math.ceil(indexed / BATCH) + 1}: queued ${docs.length} docs (task ${task.taskUid})`);
    } else {
      console.log(`  [dry] Would index ${docs.length} docs (${batch[0]!.title} … ${lastInBatch.title})`);
    }

    indexed += batch.length;
    cursor   = lastInBatch.id;

    if (batch.length < BATCH) break;
  }

  // 4. Wait for all indexing tasks to complete
  if (!DRY_RUN) {
    console.log(`\n⏳ Waiting for Meilisearch to finish indexing ${indexed} documents…`);
    await index.waitForTasks(
      Array.from({ length: Math.ceil(indexed / BATCH) }, (_, i) => i + 1)
    );
  }

  // 5. Verify
  const stats = await index.getStats();
  console.log(`\n✅ Re-index complete!`);
  console.log(`   Documents indexed: ${DRY_RUN ? "(dry run)" : stats.numberOfDocuments}`);
  console.log(`   Records processed: ${indexed}`);
}

reindex()
  .catch(err => { console.error("❌ Re-index failed:", err); process.exit(1); })
  .finally(() => prisma.$disconnect());
