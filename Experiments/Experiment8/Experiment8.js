const { MongoClient } = require("mongodb");
const uri = "mongodb://localhost:27017";

async function run() {
  const client = new MongoClient(uri);

  try {
    await client.connect();
    const Students = client.db("StudentDB").collection("Students");

    // Clear old data so re-running doesn't create duplicates
    await Students.deleteMany({});

    // 1. Insert 5 student records
    const insertResult = await Students.insertMany([
      { name: "Aarav Sharma", age: 19, course: "Computer Science" },
      { name: "Diya Patel",   age: 21, course: "Design" },
      { name: "Vivaan Gupta", age: 22, course: "Electronics" },
      { name: "Ananya Iyer",  age: 20, course: "Mathematics" },
      { name: "Rohan Mehta",  age: 23, course: "Mechanical" },
    ]);
    console.log(`1. Inserted ${insertResult.insertedCount} students`);

    // 2. Find all students older than 20
    const older = await Students.find({ age: { $gt: 20 } }).toArray();
    console.log("\n2. Students older than 20:");
    console.table(older.map(({ name, age, course }) => ({ name, age, course })));

    // 3. Update a student's age using $set
    const updateResult = await Students.updateOne(
      { name: "Aarav Sharma" },
      { $set: { age: 20 } }
    );
    console.log(`\n3. Updated ${updateResult.modifiedCount} student (Aarav's age is now 20)`);

    // 4. Delete one student
    const deleteResult = await Students.deleteOne({ name: "Rohan Mehta" });
    console.log(`\n4. Deleted ${deleteResult.deletedCount} student (Rohan Mehta)`);

    // Final state
    const remaining = await Students.find().toArray();
    console.log("\nRemaining students:");
    console.table(remaining.map(({ name, age, course }) => ({ name, age, course })));
  } catch (err) {
    console.error("Error:", err);
  } finally {
    await client.close();
  }
}

run();