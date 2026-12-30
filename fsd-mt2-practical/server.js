
const express = require("express");
const { MongoClient } = require("mongodb");

const app = express();
const uri = "mongodb://localhost:27017";
const PORT = 5000;

// Middleware to read JSON data
app.use(express.json());

const client = new MongoClient(uri);

let Students;

// Connect to MongoDB first
async function startServer() {
    try {
        await client.connect();
        console.log("MongoDB Connected Successfully!");

        const db = client.db("CollegePracticalDB");
        Students = db.collection("StudentRecords");

        // Home route
        app.get("/", (req, res) => {
            res.send("Student Management API is Running!");
        });

        // 1. Insert 10 student records
        app.post("/students/seed", async (req, res) => {
            try {
                const result = await Students.insertMany([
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

                res.status(201).json({
                    message: "10 students inserted successfully",
                    insertedCount: result.insertedCount
                });
            } catch (error) {
                res.status(500).json({ error: error.message });
            }
        });

        // 2. Display all students
        app.get("/students", async (req, res) => {
            try {
                const result = await Students.find().toArray();
                res.json(result);
            } catch (error) {
                res.status(500).json({ error: error.message });
            }
        });

        // 3. Find students older than 20
        app.get("/students/older-than/:age", async (req, res) => {
            try {
                const age = Number(req.params.age);

                if (!Number.isFinite(age)) {
                    return res.status(400).json({
                        message: "Please provide a valid age"
                    });
                }

                const result = await Students.find({
                    age: { $gt: age }
                }).toArray();

                res.json(result);
            } catch (error) {
                res.status(500).json({ error: error.message });
            }
        });

        // 4. Update a student's age
        app.patch("/students/:name", async (req, res) => {
            try {
                const result = await Students.updateOne(
                    { name: req.params.name },
                    { $set: { age: req.body.age } }
                );

                res.json({
                    message: "Student update operation completed",
                    matchedCount: result.matchedCount,
                    modifiedCount: result.modifiedCount
                });
            } catch (error) {
                res.status(500).json({ error: error.message });
            }
        });

        // 5. Delete one student
        app.delete("/students/:name", async (req, res) => {
            try {
                const result = await Students.deleteOne({
                    name: req.params.name
                });

                res.json({
                    message: "Student delete operation completed",
                    deletedCount: result.deletedCount
                });
            } catch (error) {
                res.status(500).json({ error: error.message });
            }
        });

        // Start server
        app.listen(PORT, () => {
            console.log(`Server running at http://localhost:${PORT}`);
        });

    } catch (error) {
        console.error("Connection Error:", error);
    }
}

startServer();
