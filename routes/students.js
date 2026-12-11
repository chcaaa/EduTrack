
const express = require('express');
const router = express.Router();
const db = require('../config/db');

// Display all students
router.get('/', async (req, res) => {
    try {
        const [students] = await db.query(
            'SELECT * FROM students ORDER BY student_id DESC'
        );

        res.render('students', { students });

    } catch (error) {
        console.error('Students Error:', error);
        res.status(500).send('Unable to load students');
    }
});

// Display add student form
router.get('/add', (req, res) => {
    res.render('student-form', {
        student: null,
        formTitle: 'Add New Student'
    });
});

// Add new student
router.post('/add', async (req, res) => {
    try {
        const {
            first_name,
            last_name,
            email,
            date_of_birth,
            class_name,
            enrollment_date
        } = req.body;

        // Basic input validation
        if (
            !first_name.trim() ||
            !last_name.trim() ||
            !email.trim() ||
            !class_name.trim() ||
            !enrollment_date
        ) {
            return res.status(400).send('Please fill in all required fields.');
        }

        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailPattern.test(email)) {
            return res.status(400).send('Please enter a valid email address.');
        }

        await db.query(
            `INSERT INTO students
            (first_name, last_name, email, date_of_birth,
             class_name, enrollment_date)
            VALUES (?, ?, ?, ?, ?, ?)`,
            [
                first_name,
                last_name,
                email,
                date_of_birth || null,
                class_name,
                enrollment_date
            ]
        );

        res.redirect('/students');

    } catch (error) {
        console.error('Add Student Error:', error);
        res.status(400).send(
            'Unable to add student. Check the email and input details.'
        );
    }
});

// Display edit student form
router.get('/edit/:id', async (req, res) => {
    try {
        const [students] = await db.query(
            'SELECT * FROM students WHERE student_id = ?',
            [req.params.id]
        );

        if (students.length === 0) {
            return res.status(404).send('Student not found');
        }

        res.render('student-form', {
            student: students[0],
            formTitle: 'Edit Student'
        });

    } catch (error) {
        console.error('Edit Student Error:', error);
        res.status(500).send('Unable to load student');
    }
});

// Update student
router.post('/edit/:id', async (req, res) => {
    try {
        const {
            first_name,
            last_name,
            email,
            date_of_birth,
            class_name,
            enrollment_date
        } = req.body;

        // Basic input validation
        if (
            !first_name.trim() ||
            !last_name.trim() ||
            !email.trim() ||
            !class_name.trim() ||
            !enrollment_date
        ) {
            return res.status(400).send('Please fill in all required fields.');
        }

        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailPattern.test(email)) {
            return res.status(400).send('Please enter a valid email address.');
        }

        await db.query(
            `UPDATE students
             SET first_name = ?,
                 last_name = ?,
                 email = ?,
                 date_of_birth = ?,
                 class_name = ?,
                 enrollment_date = ?
             WHERE student_id = ?`,
            [
                first_name,
                last_name,
                email,
                date_of_birth || null,
                class_name,
                enrollment_date,
                req.params.id
            ]
        );

        res.redirect('/students');

    } catch (error) {
        console.error('Update Student Error:', error);
        res.status(400).send('Unable to update student.');
    }
});

// Delete student
router.post('/delete/:id', async (req, res) => {
    try {
        await db.query(
            'DELETE FROM students WHERE student_id = ?',
            [req.params.id]
        );

        res.redirect('/students');

    } catch (error) {
        console.error('Delete Student Error:', error);
        res.status(400).send(
            'Unable to delete student. Student records may be linked to results or attendance.'
        );
    }
});


// View individual student details and performance
router.get('/:id', async (req, res) => {
    try {
        const studentId = req.params.id;

        // 1. Get student information
        const [students] = await db.query(
            'SELECT * FROM students WHERE student_id = ?',
            [studentId]
        );

        if (students.length === 0) {
            return res.status(404).send('Student not found');
        }

        // 2. Get individual academic performance by subject
        const [subjectPerformance] = await db.query(`
            SELECT
                sub.subject_name,
                ROUND(AVG(r.score), 2) AS average_score,
                COUNT(r.result_id) AS total_assessments
            FROM results r
            JOIN assessments a
                ON r.assessment_id = a.assessment_id
            JOIN subjects sub
                ON a.subject_id = sub.subject_id
            WHERE r.student_id = ?
            GROUP BY sub.subject_id, sub.subject_name
            ORDER BY sub.subject_name
        `, [studentId]);

        // 3. Get individual attendance summary
        const [attendance] = await db.query(`
            SELECT
                COUNT(*) AS total_days,
                SUM(CASE WHEN status = 'Present' THEN 1 ELSE 0 END) AS present_days,
                SUM(CASE WHEN status = 'Absent' THEN 1 ELSE 0 END) AS absent_days,
                SUM(CASE WHEN status = 'Late' THEN 1 ELSE 0 END) AS late_days,
                ROUND(
                    SUM(CASE WHEN status = 'Present' THEN 1 ELSE 0 END)
                    / NULLIF(COUNT(*), 0) * 100,
                    2
                ) AS attendance_percentage
            FROM attendance
            WHERE student_id = ?
        `, [studentId]);

        // 4. Calculate overall average score
        const [overallAverage] = await db.query(`
            SELECT ROUND(AVG(score), 2) AS average_score
            FROM results
            WHERE student_id = ?
        `, [studentId]);

        // 5. Display student details page
        res.render('student-details', {
            student: students[0],
            subjectPerformance,
            attendance: attendance[0],
            overallAverage: overallAverage[0].average_score
        });

    } catch (error) {
        console.error('Student Details Error:', error);
        res.status(500).send('Unable to load student details');
    }
});


module.exports = router;
