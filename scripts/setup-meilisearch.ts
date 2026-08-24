import { MeiliSearch } from "meilisearch";

async function setupMeilisearch() {
  const client = new MeiliSearch({
    host:   process.env.MEILISEARCH_HOST   ?? "http://localhost:7700",
    apiKey: process.env.MEILISEARCH_API_KEY ?? "masterKey",
  });

  console.log("🔧 Configuring Meilisearch index...");

  // Ensure index exists
  await client.createIndex("hackathons", { primaryKey: "id" });
  const index = client.index("hackathons");

  // Searchable attributes (order = search priority)
  await index.updateSearchableAttributes([
    "title",
    "organizer",
    "shortDescription",
    "tags",
    "subGenre",
    "venueName",
  ]);
  console.log("  ✓ Searchable attributes configured");

  // Filterable (used in filter panels + API)
  await index.updateFilterableAttributes([
    "genre",
    "city",
    "locationType",
    "status",
    "registrationFee",
    "prizeAmount",
    "isFeatured",
    "isVerified",
    "registrationClose",
    "eventStartDate",
    "_geo",
  ]);
  console.log("  ✓ Filterable attributes configured");

  // Sortable
  await index.updateSortableAttributes([
    "registrationClose",
    "eventStartDate",
    "prizeAmount",
    "createdAt",
    "_geo",
  ]);
  console.log("  ✓ Sortable attributes configured");

  // Typo tolerance — be forgiving with college names
  await index.updateTypoTolerance({
    enabled: true,
    minWordSizeForTypos: { oneTypo: 4, twoTypos: 8 },
    disableOnAttributes: ["registrationUrl", "websiteUrl"], // don't typo-correct URLs
  });
  console.log("  ✓ Typo tolerance configured");

  // Ranking rules — relevance first, then registration closing soonest
  await index.updateRankingRules([
    "words",
    "typo",
    "proximity",
    "attribute",
    "sort",
    "exactness",
  ]);
  console.log("  ✓ Ranking rules configured");

  // Faceting limits
  await index.updateFaceting({ maxValuesPerFacet: 20 });
  console.log("  ✓ Faceting configured");

  // Pagination limits (20 per page default)
  await index.updatePagination({ maxTotalHits: 500 });
  console.log("  ✓ Pagination configured");

  // Non-indexed stop words (common English words that pollute search)
  await index.updateStopWords(["the","a","an","in","at","of","for","and","or","by"]);
  console.log("  ✓ Stop words configured");

  // Synonyms — common abbreviations used in MH hackathon scene
  await index.updateSynonyms({
    "vjti":    ["veermata jijabai","vjti mumbai"],
    "spit":    ["sp jain", "spjimr"],
    "djsce":   ["dj sanghvi","d.j. sanghvi"],
    "coep":    ["college of engineering pune"],
    "mitwpu":  ["mit world peace university","mit pune"],
    "kjsieit": ["kj somaiya","k.j. somaiya"],
    "tsec":    ["thadomal shahani"],
    "pict":    ["pune institute of computer technology"],
    "hackathon":   ["hack","hackerspace","hackfest"],
    "ideathon":    ["idea pitch","ideation","pitch competition"],
    "datathon":    ["data challenge","ml challenge","data science competition"],
    "case study":  ["case competition","biz case","business case"],
  });
  console.log("  ✓ Synonyms configured");

  const stats = await index.getStats();
  console.log(`\n✅ Meilisearch setup complete. Documents indexed: ${stats.numberOfDocuments}`);
}

setupMeilisearch().catch(err => {
  console.error("❌ Meilisearch setup failed:", err);
  process.exit(1);
});
