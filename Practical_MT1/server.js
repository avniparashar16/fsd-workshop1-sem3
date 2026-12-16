
const express = require('express');
const fs = require('fs');
const http = require('http');

const app = express();

app.use(express.json());

// Read products from JSON file
function getProducts() {
    return JSON.parse(fs.readFileSync('products.json', 'utf8'));
}

// Save products into JSON file
function saveProducts(products) {
    fs.writeFileSync('products.json', JSON.stringify(products, null, 2));
}

// CREATE - Add a new product
app.post('/products', (req, res) => {

    const { id, name, price, category } = req.body;

    const products = getProducts();

    if (!id || !name || price === undefined || !category) {
        return res.status(400).json({
            message: "All fields are required"
        });
    }

    if (products.some(product => product.id === Number(id))) {
        return res.status(409).json({
            message: "Product ID already exists"
        });
    }

    const newProduct = {
        id: Number(id),
        name,
        price: Number(price),
        category
    };

    products.push(newProduct);

    saveProducts(products);

    res.status(201).json({
        message: "Product added successfully",
        product: newProduct
    });
});

// READ - Display all products
app.get('/products', (req, res) => {

    const products = getProducts();

    res.json(products);
});

// READ - Display a particular product using ID
app.get('/products/:id', (req, res) => {

    const products = getProducts();

    const product = products.find(
        p => p.id === Number(req.params.id)
    );

    if (!product) {
        return res.status(404).json({
            message: "Product not found"
        });
    }

    res.json(product);
});

// UPDATE - Update product details
app.put('/products/:id', (req, res) => {

    const products = getProducts();

    const product = products.find(
        p => p.id === Number(req.params.id)
    );

    if (!product) {
        return res.status(404).json({
            message: "Product not found"
        });
    }

    const { name, price, category } = req.body;

    if (!name || price === undefined || !category) {
        return res.status(400).json({
            message: "All fields are required"
        });
    }

    product.name = name;
    product.price = Number(price);
    product.category = category;

    saveProducts(products);

    res.json({
        message: "Product updated successfully",
        product
    });
});

// DELETE - Delete a product
app.delete('/products/:id', (req, res) => {

    const products = getProducts();

    const index = products.findIndex(
        p => p.id === Number(req.params.id)
    );

    if (index === -1) {
        return res.status(404).json({
            message: "Product not found"
        });
    }

    const deletedProduct = products.splice(index, 1);

    saveProducts(products);

    res.json({
        message: "Product deleted successfully",
        product: deletedProduct[0]
    });
});

// Create HTTP server
const server = http.createServer(app);

// Start server
server.listen(3000, () => {
    console.log("Server running on http://localhost:3000");
});
