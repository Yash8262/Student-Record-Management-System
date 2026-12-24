const express = require('express');
const router = express.Router();
const Student = require('../models/Student');

// ─────────────────────────────────────────────
// POST /api/students  →  Create a new student
// ─────────────────────────────────────────────
router.post('/', async (req, res) => {
  try {
    const { studentId, fullName, email, phone, department, year, marks } = req.body;

    // Basic presence check (Mongoose validators will do the deep check)
    if (!studentId || !fullName || !email || !phone || !department || !year || marks === undefined) {
      return res.status(400).json({
        success: false,
        message: 'All fields are required.',
      });
    }

    const student = new Student({ studentId, fullName, email, phone, department, year, marks });
    const savedStudent = await student.save();

    return res.status(201).json({
      success: true,
      message: 'Student added successfully!',
      data: savedStudent,
    });
  } catch (error) {
    // Duplicate key error (studentId or email already exists)
    if (error.code === 11000) {
      const field = Object.keys(error.keyValue)[0];
      const label = field === 'studentId' ? 'Student ID' : 'Email';
      return res.status(409).json({
        success: false,
        message: `${label} '${error.keyValue[field]}' already exists. Please use a unique value.`,
      });
    }

    // Mongoose validation error
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({
        success: false,
        message: messages.join(' | '),
      });
    }

    console.error('POST /api/students error:', error);
    return res.status(500).json({ success: false, message: 'Server error. Please try again.' });
  }
});

// ─────────────────────────────────────────────
// GET /api/students  →  Retrieve all students
//   ?search=<term>  →  filter by name or studentId
// ─────────────────────────────────────────────
router.get('/', async (req, res) => {
  try {
    const { search } = req.query;
    let query = {};

    if (search && search.trim() !== '') {
      const term = search.trim();
      query = {
        $or: [
          { fullName: { $regex: term, $options: 'i' } },
          { studentId: { $regex: term, $options: 'i' } },
        ],
      };
    }

    const students = await Student.find(query).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: students.length,
      data: students,
    });
  } catch (error) {
    console.error('GET /api/students error:', error);
    return res.status(500).json({ success: false, message: 'Server error. Please try again.' });
  }
});

// ─────────────────────────────────────────────
// GET /api/students/:id  →  Retrieve one student
// ─────────────────────────────────────────────
router.get('/:id', async (req, res) => {
  try {
    const student = await Student.findById(req.params.id);

    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found.' });
    }

    return res.status(200).json({ success: true, data: student });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ success: false, message: 'Invalid student ID format.' });
    }
    console.error('GET /api/students/:id error:', error);
    return res.status(500).json({ success: false, message: 'Server error. Please try again.' });
  }
});

// ─────────────────────────────────────────────
// PUT /api/students/:id  →  Update a student
// ─────────────────────────────────────────────
router.put('/:id', async (req, res) => {
  try {
    const { studentId, fullName, email, phone, department, year, marks } = req.body;

    if (!studentId || !fullName || !email || !phone || !department || !year || marks === undefined) {
      return res.status(400).json({
        success: false,
        message: 'All fields are required.',
      });
    }

    const updatedStudent = await Student.findByIdAndUpdate(
      req.params.id,
      { studentId, fullName, email, phone, department, year, marks },
      {
        new: true,          // return the updated document
        runValidators: true, // run schema validators on update
      }
    );

    if (!updatedStudent) {
      return res.status(404).json({ success: false, message: 'Student not found.' });
    }

    return res.status(200).json({
      success: true,
      message: 'Student updated successfully!',
      data: updatedStudent,
    });
  } catch (error) {
    if (error.code === 11000) {
      const field = Object.keys(error.keyValue)[0];
      const label = field === 'studentId' ? 'Student ID' : 'Email';
      return res.status(409).json({
        success: false,
        message: `${label} '${error.keyValue[field]}' already exists.`,
      });
    }

    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({ success: false, message: messages.join(' | ') });
    }

    if (error.name === 'CastError') {
      return res.status(400).json({ success: false, message: 'Invalid student ID format.' });
    }

    console.error('PUT /api/students/:id error:', error);
    return res.status(500).json({ success: false, message: 'Server error. Please try again.' });
  }
});

// ─────────────────────────────────────────────
// DELETE /api/students/:id  →  Delete a student
// ─────────────────────────────────────────────
router.delete('/:id', async (req, res) => {
  try {
    const deletedStudent = await Student.findByIdAndDelete(req.params.id);

    if (!deletedStudent) {
      return res.status(404).json({ success: false, message: 'Student not found.' });
    }

    return res.status(200).json({
      success: true,
      message: `Student '${deletedStudent.fullName}' deleted successfully.`,
    });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ success: false, message: 'Invalid student ID format.' });
    }
    console.error('DELETE /api/students/:id error:', error);
    return res.status(500).json({ success: false, message: 'Server error. Please try again.' });
  }
});

module.exports = router;
