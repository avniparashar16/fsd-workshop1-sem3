
const { MongoClient } = require("mongodb");

const uri = "mongodb://localhost:27017";

async function run() {
    const client = new MongoClient(uri);

    try {
        // Connect to MongoDB
        await client.connect();
        console.log("MongoDB Connected Successfully!");

        // Select database and collection
        const db = client.db("CollegePracticalDB");
        const Students = db.collection("StudentRecords");

        // 1. Insert 10 student records
        const insertResult = await Students.insertMany([
            { name: "Meera Joshi", age: 19, course: "Computer Science" },
            { name: "Aditya Verma", age: 21, course: "Information Technology" },
            { name: "Nisha Malhotra", age: 22, course: "Mathematics" },
            { name: "Kunal Bansal", age: 20, course: "Electronics" },
            { name: "Tara Chawla", age: 23, course: "Mechanical Engineering" },
            { name: "Arjun Sethi", age: 18, course: "Biotechnology" },
            { name: "Rhea Khanna", age: 24, course: "Civil Engineering" },
            { name: "Dev Malhotra", age: 19, course: "Data Science" },
            { name: "Simran Arora", age: 21, course: "Electrical Engineering" },
            { name: "Yash Tandon", age: 22, course: "Chemical Engineering" }
        ]);

        console.log("\n1. Inserted", insertResult.insertedCount, "students");

        // 2. Find students older than 20
        const older = await Students.find({
            age: { $gt: 20 }
        }).toArray();

        console.log("\n2. Students older than 20:");
        console.table(older);

        // 3. Update a student's age using $set
        const updateResult = await Students.updateOne(
            { name: "Meera Joshi" },
            { $set: { age: 20 } }
        );

        console.log(
            "\n3. Updated students:",
            updateResult.modifiedCount
        );

        // 4. Delete one student
        const deleteResult = await Students.deleteOne({
            name: "Tara Chawla"
        });

        console.log(
            "\n4. Deleted students:",
            deleteResult.deletedCount
        );

        // Display remaining records
        const remaining = await Students.find().toArray();

        console.log("\n5. Remaining student records:");
        console.table(remaining);

    } catch (error) {
        console.error("Error:", error);
    } finally {
        // Close the connection
        await client.close();
        console.log("\nMongoDB Connection Closed.");
    }
}

run();
