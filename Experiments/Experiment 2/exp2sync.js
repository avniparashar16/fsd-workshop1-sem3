const fs = require('fs');
fs.writeFileSync('syncfile.txt', 'Hello! we are learning Node.js!. This is Exp-2.' , 'utf-8');
console.log('File is written successfully!');

// const fs= require('fs');
const data = fs.readFileSync('syncfile.txt', 'utf-8');
console.log('File content is given as :',data,'\n'); //readFileSync is a synchronous method that reads data from a file. It takes two arguments: the name of the file and the encoding format. It returns the contents of the file as a string. If the file does not exist, it will throw an error.

//update/append file
// const fs = require('fs');
fs.appendFileSync('syncfile.txt', ' This is the new line addes to the file.', 'utf-8');
console.log('File is  appended successfully!');

const updatedData = fs.readFileSync('syncfile.txt', 'utf-8');  
console.log('file content is given as :',updatedData,'\n'); //readFileSync is a synchronous method that reads data from a file. It takes two arguments: the name of the file and the encoding format. It returns the contents of the file as a string. If the file does not exist, it will throw an error.

fs.writeFileSync('example.txt','This file is created for deletion purpose', 'utf-8');
fs.unlinkSync('example.txt'); //unlinkSync is a synchronous method that deletes a file. It takes one argument: the name of the file to be deleted. If the file does not exist, it will throw an error.
console.log('File is deleted successfully!'); //unlinkSync is a synchronous method that deletes a file. It takes one argument: the name of the file to be deleted. If the file does not exist, it will throw an error.

//create folder
// const fs = require('fs');

//create folder
fs.mkdirSync('newfolder');
console.log('New folder is created successfully!');

//delete folder
fs.rmdirSync('newfolder');
console.log('Folder deleted successfully!');

if(fs.existsSync('syncfile.txt')){
    console.log('File exists!');
}
else{
    console.log('File NOT found !!!');
}

