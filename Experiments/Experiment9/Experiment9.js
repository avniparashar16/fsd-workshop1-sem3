const express = require('express');
const mongoose = require('mongoose');

const app = express();

// Middleware
app.use(express.json());

// Connect to exact database 'StudentDB' in Compass
mongoose.connect('mongodb://127.0.0.1:27017/StudentDB')
    .then(() => console.log('MongoDB Connected to StudentDB'))
    .catch(err => console.log('MongoDB Connection Error:', err));

// Create Student Schema
const studentSchema = new mongoose.Schema({
    name: String,
    age: Number,
    course: String
});

// Explicitly map to exact collection 'Students' in Compass
const Student = mongoose.model('Student', studentSchema, 'Students');

// 1. POST - Add a new student
app.post('/students', async (req, res) => {
    try {
        const student = new Student(req.body);
        await student.save();

        res.status(201).json({
            message: 'Student added successfully',
            student
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// 2. GET - Retrieve all students
app.get('/students', async (req, res) => {
    try {
        const students = await Student.find();
        res.json(students);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// 3. PUT - Update student by ID
app.put('/students/:id', async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ message: 'Invalid student ID' });
        }

        const student = await Student.findByIdAndUpdate(
            req.params.id,
            { $set: req.body },
            { new: true, runValidators: true }
        );

        if (!student) {
            return res.status(404).json({
                message: 'Student not found'
            });
        }

        res.json({
            message: 'Student updated successfully',
            student
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// 4. DELETE - Delete student by ID
app.delete('/students/:id', async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ message: 'Invalid student ID' });
        }

        const student = await Student.findByIdAndDelete(req.params.id);

        if (!student) {
            return res.status(404).json({
                message: 'Student not found'
            });
        }

        res.json({
            message: 'Student deleted successfully'
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Start Server
app.listen(3000, () => {
    console.log('Server running on http://localhost:3000/Students');
});