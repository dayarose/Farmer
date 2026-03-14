const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const multer = require('multer');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Serve frontend files
app.use(express.static(path.join(__dirname, '../frontend')));

// Database file paths
const dbPath = path.join(__dirname, 'submissions.json');
const ordersDbPath = path.join(__dirname, 'orders.json');
const wasteDbPath = path.join(__dirname, 'waste_records.json');
const deliveriesDbPath = path.join(__dirname, 'delivery_records.json');

// Initialize database files if they don't exist
const dbs = [dbPath, ordersDbPath, wasteDbPath, deliveriesDbPath];

dbs.forEach(db => {
    if (!fs.existsSync(db)) {
        fs.writeFileSync(db, JSON.stringify([]));
    }
});

// Helper function to append data
const appendToDb = (filePath, newData) => {
    const data = fs.readFileSync(filePath, 'utf8');
    const records = JSON.parse(data);
    records.push(newData);
    fs.writeFileSync(filePath, JSON.stringify(records, null, 2));
};

// Configure multer storage for image upload
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        const uploadDir = path.join(__dirname, 'uploads');

        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir);
        }

        cb(null, uploadDir);
    },

    filename: function (req, file, cb) {
        cb(null, Date.now() + '-' + file.originalname);
    }
});

const upload = multer({ storage: storage });


// Waste Logging API
app.post('/api/waste', upload.single('wasteImage'), (req, res) => {

    try {

        if (!req.file) {
            return res.status(400).json({ success: false, message: 'No image uploaded' });
        }

        const { weight, type, restaurantId } = req.body;

        const wasteRecord = {
            id: Date.now().toString(),
            timestamp: new Date().toISOString(),
            restaurantId: restaurantId || 'Anonymous',
            weight: weight || 'Unknown',
            type: type || 'Mixed organic',
            imagePath: req.file.path
        };

        appendToDb(wasteDbPath, wasteRecord);

        console.log('Received organic waste log:', wasteRecord.id);

        res.status(200).json({
            success: true,
            message: 'Waste logged successfully!',
            path: req.file.path
        });

    } catch (error) {

        console.error('Error handling waste log:', error);

        res.status(500).json({
            success: false,
            message: 'Internal server error during waste log'
        });
    }

});


// Order API
app.post('/api/orders', (req, res) => {

    try {

        const { restaurantId, items, deliveryDate } = req.body;

        if (!items || !deliveryDate) {
            return res.status(400).json({
                success: false,
                message: 'Missing required fields: items or deliveryDate'
            });
        }

        const orderRecord = {
            id: Date.now().toString(),
            timestamp: new Date().toISOString(),
            restaurantId: restaurantId || 'Anonymous',
            items,
            deliveryDate,
            status: 'Pending'
        };

        appendToDb(ordersDbPath, orderRecord);

        console.log('Received new order:', orderRecord.id);

        res.status(201).json({
            success: true,
            message: 'Order submitted successfully!'
        });

    } catch (error) {

        console.error('Error handling order:', error);

        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }

});


// Delivery API
app.post('/api/deliveries', (req, res) => {

    try {

        const { farmerId, orderId, contents } = req.body;

        if (!orderId || !contents) {
            return res.status(400).json({
                success: false,
                message: 'Missing required fields: orderId or contents'
            });
        }

        const deliveryRecord = {
            id: Date.now().toString(),
            timestamp: new Date().toISOString(),
            farmerId: farmerId || 'Anonymous',
            orderId,
            contents,
            status: 'Delivered'
        };

        appendToDb(deliveriesDbPath, deliveryRecord);

        console.log('Received new delivery log:', deliveryRecord.id);

        res.status(201).json({
            success: true,
            message: 'Delivery logged successfully!'
        });

    } catch (error) {

        console.error('Error handling delivery:', error);

        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }

});


// Join Ecosystem API
app.post('/api/join', (req, res) => {

    try {

        const newSubmission = req.body;

        if (!newSubmission.name || !newSubmission.email || !newSubmission.role) {
            return res.status(400).json({
                success: false,
                message: 'Missing required fields'
            });
        }

        newSubmission.timestamp = new Date().toISOString();

        const data = fs.readFileSync(dbPath, 'utf8');
        const submissions = JSON.parse(data);

        submissions.push(newSubmission);

        fs.writeFileSync(dbPath, JSON.stringify(submissions, null, 2));

        console.log(
            'New ecosystem partner joined:',
            newSubmission.name,
            `(${newSubmission.role})`
        );

        res.status(201).json({
            success: true,
            message: 'Successfully joined the ecosystem!'
        });

    } catch (error) {

        console.error('Error saving submission:', error);

        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }

});


// Start Server
app.listen(PORT, () => {

    console.log(`Server is running!`);
    console.log(`Local: http://localhost:${PORT}`);

});