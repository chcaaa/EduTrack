
const express = require('express');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Set EJS as the view engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Serve CSS and JavaScript files
app.use(express.static(path.join(__dirname, 'public')));

// Parse form data
app.use(express.urlencoded({ extended: true }));

// Dashboard routes
const dashboardRoutes = require('./routes/dashboard');
app.use('/', dashboardRoutes);

// Students routes
const studentsRoutes = require('./routes/students');
app.use('/students', studentsRoutes);

// Start server
app.listen(PORT, '0.0.0.0', () => {
    console.log(`EduTrack is running on port ${PORT}`);
});