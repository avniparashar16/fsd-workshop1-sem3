//http methods- GET, POST, PUT, DELETE:
// const http= requir('http');
// const PORT=3000;
// let data='hello world';
// const server=http.createServer((req,res)=>{
//     res.writeHead(200,{'Content-Type':'text/plain'});
//     if (req.method==='GET' && req.url==='/data'){
//         res.statusCode=200;
//         res.end(data);
//         return;
//     }
//     if (req.method==='POST' && req.url==='/data'){
//         data=req.read();
//         res.statusCode=200;
//         res.end('Data received');
//         return;
//     }
//     res.statusCode=404;
//     res.end('Not Found'); 
// });
// server.listen(PORT,()=>{
//     console.log(`Server running at http://localhost:${PORT}/`); 
// });        

// 'const http = require('http');
// const server = http.createServer((req, res) => {
//     res.setheader('Content-Type', 'text/plain');
//     // GET
//     if (req.method === 'GET' && req.url === '/data') {

//         res.statusCode = 200;
//         res.end('Data fetched successfully');
//     }
//     // POST
//     else if (req.method === 'POST' && req.url === '/data') {
//         let body = '';
//         req.on('data', chunk => {
//             body += chunk;
//         });
//         req.on('end', () => {

//             res.statusCode = 201;
//             res.end('Data created: ' + body);
//         });
//     }
//     // PUT
//     else if (req.method === 'PUT' && req.url === '/data') {
//         let body = '';
//         req.on('data', chunk => {
//             body += chunk;
//         });
//         req.on('end', () => {

//             res.statusCode = 200;
//             res.end('Data updated: ' + body);
//         });
//     }
//     // DELETE
//     else if (req.method === 'DELETE' && req.url === '/data') {
//         res.statusCode = 200;
//         res.end('Data deleted successfully');
//     }
//     // Invalid request
//     else {
//         res.statusCode = 404;
//         res.end('Page not found');
//     }
// });
// server.listen(3000, () => {
//     console.log('Server running on port 3000');
// });

// //making changes to the code so that it can store the data being overwritten everytime we call a function.
// const http = require('http');

// const PORT = 3000;

// // Store multiple data items
// let data = [];

// const server = http.createServer((req, res) => {

//     console.log(`Request received: ${req.method} ${req.url}`);

//     res.setHeader('Content-Type', 'text/plain');


//     // GET - Show all data
//     if (req.method === 'GET' && req.url === '/data') {

//         res.statusCode = 200;

//         if (data.length === 0) {
//             res.end('No data available');
//         } else {
//             res.end(data.join('\n'));
//         }
//     }


//     // POST - Add new data
//     else if (req.method === 'POST' && req.url === '/data') {

//         let body = '';

//         req.on('data', chunk => {
//             body += chunk;
//         });

//         req.on('end', () => {

//             data.push(body);

//             res.statusCode = 201;
//             res.end('Data created: ' + body);
//         });
//     }


//     // PUT - Update existing data
//     else if (req.method === 'PUT' && req.url.startsWith('/data/')) {

//         let id = parseInt(req.url.split('/')[2]);

//         let body = '';

//         req.on('data', chunk => {
//             body += chunk;
//         });

//         req.on('end', () => {

//             if (id >= 0 && id < data.length) {

//                 data[id] = body;

//                 res.statusCode = 200;
//                 res.end('Data updated: ' + body);

//             } else {

//                 res.statusCode = 404;
//                 res.end('Data not found');
//             }
//         });
//     }


//     // DELETE - Delete existing data
//     else if (req.method === 'DELETE' && req.url.startsWith('/data/')) {

//         let id = parseInt(req.url.split('/')[2]);

//         if (id >= 0 && id < data.length) {

//             let deletedData = data.splice(id, 1);

//             res.statusCode = 200;
//             res.end('Data deleted: ' + deletedData[0]);

//         } else {

//             res.statusCode = 404;
//             res.end('Data not found');
//         }
//     }


//     // Invalid route
//     else {

//         res.statusCode = 404;
//         res.end('Route not found');
//     }

// });

// server.listen(PORT, () => {
//     console.log(`Server running at http://localhost:${PORT}`);
// });




const http = require('http');
const PORT = 3000;
let data = 'Hello World';
const server = http.createServer((req, res) => {
    console.log(`Request received: ${req.method} ${req.url}`);
    res.setHeader('Content-Type', 'text/plain');
    // GET route
    if (req.method === 'GET' && req.url === '/data') {
        res.statusCode = 200;
        res.end(data);
    }
    // POST route
    else if (req.method === 'POST' && req.url === '/data') {
        let body = '';
        req.on('data', chunk => {
            body += chunk;
        });
        req.on('end', () => {
            data = body;
            res.statusCode = 201;
            res.end('Data created: ' + data);
        });
    }
    // PUT route
    else if (req.method === 'PUT' && req.url === '/data') {
        let body = '';
        req.on('data', chunk => {
            body += chunk;
        });
        req.on('end', () => {
            data = body;
            res.statusCode = 200;
            res.end('Data updated: ' + data);
        });
    }
    // DELETE route
    else if (req.method === 'DELETE' && req.url === '/data') {

        data = '';
        res.statusCode = 200;
        res.end('Data deleted');
    }

    // Route not found
    else {
        res.statusCode = 404;
        res.end('Route not found');
    }

});

server.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
