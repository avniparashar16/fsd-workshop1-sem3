//Express.js is a web framework/external library which works on top of node.js
//Express.js helps in creating web application and APIs.It simplifies the set of processs of handling HTTP requests and responses in Node.js. It provides a set of features and utilities that make it easier to build web applications, such as routing, middleware support, template engines, and more.
//Express.js can use middleware to handle requests and responses, allowing developers to add functionality to their applications in a modular way.

//Commands when express is not used/installed:(adding additional library/features to node.js)
// $npm init -y
// $npm install express
// $npm node program_name.js

const express = require('express'); 
const fs=require('fs');
const path=require('path');

const app = express();
const PORT = 3000;

//home route
app.get('/', (req, res) => {
   fs.readFile(path.join(__dirname, 'home.html'), 'utf8', (err, data) => {
      if (err) {
        res.status(500).send('Error loading Home page');
      }
      else 
      {
         res.send(data);
      }
    });
});
// About route
app.get('/about', (req, res) => {
    fs.readFile(path.join(__dirname, 'about.html'), 'utf8', (err, data) => {
        if (err) {
            return res.status(500).send('Error loading About page');
        }
        res.send(data);
    });
});

// Contact route
app.get('/contact', (req, res) => {
    fs.readFile(path.join(__dirname, 'contact.html'), 'utf8', (err, data) => {
        if (err) {
            return res.status(500).send('Error loading Contact page');
        }
        res.send(data);
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
