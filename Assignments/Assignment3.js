const express = require("express");

const app = express();

app.use(express.json());

// Student data
let students = [
    { id: 1, name: "Rahul", age: 20, course: "CSE" },
    { id: 2, name: "Priya", age: 21, course: "IT" }
];

// GET - Display all students
app.get("/students", (req, res) => {
    res.json(students);
});

// POST - Add a new student
app.post("/students", (req, res) => {
    students.push(req.body);
    res.send("Student added successfully");
});

// PUT - Update student
app.put("/students/:id", (req, res) => {
    let id = Number(req.params.id);

    let student = students.find(s => s.id === id);

    if (student) {
        student.name = req.body.name;
        student.age = req.body.age;
        student.course = req.body.course;

        res.send("Student updated successfully");
    } else {
        res.send("Student not found");
    }
});

// DELETE - Delete student
app.delete("/students/:id", (req, res) => {
    let id = Number(req.params.id);

    students = students.filter(s => s.id !== id);

    res.send("Student deleted successfully");
});

// Start server
app.listen(3000, () => {
    console.log("Server running on port 3000");
});