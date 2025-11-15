require("dotenv").config();
const { MongoClient } = require("mongodb");

async function checkDatabase() {
  try {
    console.log("🔍 Checking database connection and data...");

    const client = new MongoClient(process.env.MONGODB_URI);
    await client.connect();

    const db = client.db(process.env.DB_NAME);
    const collection = db.collection(process.env.COLLECTION_NAME);

    // Check if data exists
    const count = await collection.countDocuments();
    console.log(`📊 Found ${count} documents in the collection`);

    if (count === 0) {
      console.log("❌ No data found. Database needs to be seeded.");
    } else {
      console.log("✅ Data exists in database");

      // Show some sample data
      const samples = await collection.find({}).limit(3).toArray();
      console.log("\n📄 Sample documents:");
      samples.forEach((doc, index) => {
        console.log(`${index + 1}. ${doc.storyId}: ${doc.summary}`);
      });
    }

    // Check for radiology-related data
    const radiologyCount = await collection.countDocuments({
      $or: [
        { text: { $regex: "radiology", $options: "i" } },
        { summary: { $regex: "radiology", $options: "i" } },
        { "metadata.tags": { $in: ["radiology"] } },
      ],
    });

    console.log(`🩻 Found ${radiologyCount} radiology-related documents`);

    await client.close();

    return { totalCount: count, radiologyCount };
  } catch (error) {
    console.error("❌ Database check failed:", error.message);
    throw error;
  }
}

if (require.main === module) {
  checkDatabase()
    .then((result) => {
      if (result.totalCount === 0) {
        console.log("\n💡 To seed the database, run:");
        console.log("   node sample-data/seed-database.js");
      }
      process.exit(0);
    })
    .catch(() => process.exit(1));
}

module.exports = checkDatabase;
