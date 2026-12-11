
const express = require('express');
const router = express.Router();
const db = require('../config/db');

router.get('/', async (req, res) => {
    try {
        // 1. Get total students
        const [studentCount] = await db.query(
            'SELECT COUNT(*) AS total FROM students'
        );

        // 2. Get total subjects
        const [subjectCount] = await db.query(
            'SELECT COUNT(*) AS total FROM subjects'
        );

        // 3. Get average student score
        const [averageScore] = await db.query(
            'SELECT ROUND(AVG(score), 2) AS average FROM results'
        );

        // 4. Get attendance rate
        const [attendanceRate] = await db.query(`
            SELECT ROUND(
                SUM(CASE WHEN status = 'Present' THEN 1 ELSE 0 END)
                / COUNT(*) * 100, 2
            ) AS rate
            FROM attendance
        `);

        // 5. Get average score for each subject
        const [subjectPerformance] = await db.query(`
            SELECT
                s.subject_name,
                ROUND(AVG(r.score), 2) AS average_score
            FROM subjects s
            JOIN assessments a
                ON s.subject_id = a.subject_id
            JOIN results r
                ON a.assessment_id = r.assessment_id
            GROUP BY s.subject_id, s.subject_name
            ORDER BY s.subject_id
        `);

        // 6. Get individual student performance
        const [studentPerformance] = await db.query(`
            SELECT
                s.student_id,
                s.first_name,
                s.last_name,
                s.class_name,
                ROUND(AVG(r.score), 2) AS average_score,
                COUNT(r.result_id) AS total_assessments
            FROM students s
            LEFT JOIN results r
                ON s.student_id = r.student_id
            GROUP BY
                s.student_id,
                s.first_name,
                s.last_name,
                s.class_name
            ORDER BY average_score DESC
        `);

        const [studentAttendance] = await db.query(`
    SELECT
        s.student_id,
        s.first_name,
        s.last_name,
        COUNT(a.attendance_id) AS total_days,
        SUM(CASE WHEN a.status = 'Present' THEN 1 ELSE 0 END) AS present_days,
        SUM(CASE WHEN a.status = 'Absent' THEN 1 ELSE 0 END) AS absent_days,
        SUM(CASE WHEN a.status = 'Late' THEN 1 ELSE 0 END) AS late_days,
        ROUND(
            SUM(CASE WHEN a.status = 'Present' THEN 1 ELSE 0 END)
            / NULLIF(COUNT(a.attendance_id), 0) * 100,
            2
        ) AS attendance_percentage
    FROM students s
    LEFT JOIN attendance a
        ON s.student_id = a.student_id
    GROUP BY s.student_id, s.first_name, s.last_name
    ORDER BY s.student_id
`);

        // Send data to dashboard.ejs
        res.render('dashboard', {

            totalStudents: studentCount[0].total,
            totalSubjects: subjectCount[0].total,
            averageScore: averageScore[0].average,
            attendanceRate: attendanceRate[0].rate,
            subjectPerformance: subjectPerformance,
            studentPerformance: studentPerformance,
            studentAttendance: studentAttendance


        });

    } catch (error) {
        console.error('Dashboard Error:', error);
        res.status(500).send('Unable to load dashboard');
    }
});

module.exports = router;
