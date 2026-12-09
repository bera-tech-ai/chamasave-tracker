const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'chama_data.json');

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
}

const defaultData = {
    members: [
        { id: 1, name: 'Amina Omondi', phone: '0712345678', joinedDate: '2025-01-01' },
        { id: 2, name: 'Brian Kiprono', phone: '0722334455', joinedDate: '2025-01-01' },
        { id: 3, name: 'Charity Wanjiku', phone: '0733445566', joinedDate: '2025-01-01' },
        { id: 4, name: 'David Otieno', phone: '0744556677', joinedDate: '2025-01-01' },
        { id: 5, name: 'Eunice Muthoni', phone: '0755667788', joinedDate: '2025-01-01' }
    ],
    contributions: [
        { id: 1, memberId: 1, month: '2025-01', amount: 5000, date: '2025-01-05' },
        { id: 2, memberId: 2, month: '2025-01', amount: 5000, date: '2025-01-06' },
        { id: 3, memberId: 3, month: '2025-01', amount: 5000, date: '2025-01-10' },
        { id: 4, memberId: 4, month: '2025-01', amount: 4500, date: '2025-01-15' },
        { id: 5, memberId: 5, month: '2025-01', amount: 5000, date: '2025-01-02' },
        { id: 6, memberId: 1, month: '2025-02', amount: 5000, date: '2025-02-03' },
        { id: 7, memberId: 2, month: '2025-02', amount: 5000, date: '2025-02-04' },
        { id: 8, memberId: 3, month: '2025-02', amount: 5000, date: '2025-02-05' }
    ],
    penalties: [
        { id: 1, memberId: 4, month: '2025-01', amount: 500, reason: 'Late monthly contribution', paid: false }
    ],
    payouts: [
        { id: 1, memberId: 1, month: '2025-01', amount: 25000, date: '2025-01-31' }
    ]
};

function readData() {
    try {
        if (!fs.existsSync(DATA_FILE)) {
            fs.writeFileSync(DATA_FILE, JSON.stringify(defaultData, null, 2));
            return defaultData;
        }
        const fileContent = fs.readFileSync(DATA_FILE, 'utf8');
        return JSON.parse(fileContent);
    } catch (error) {
        return defaultData;
    }
}

function writeData(data) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

app.get('/api/data', (req, res) => {
    const chamaData = readData();
    res.json(chamaData);
});

app.post('/api/members', (req, res) => {
    const { name, phone } = req.body;
    if (!name || !phone) {
        return res.status(400).json({ error: 'Name and phone are required.' });
    }
    const chamaData = readData();
    const newId = chamaData.members.length > 0 ? Math.max(...chamaData.members.map(m => m.id)) + 1 : 1;
    const newMember = {
        id: newId,
        name: name.trim(),
        phone: phone.trim(),
        joinedDate: new Date().toISOString().split('T')[0]
    };
    chamaData.members.push(newMember);
    writeData(chamaData);
    res.status(201).json(newMember);
});

app.post('/api/contributions', (req, res) => {
    const { memberId, month, amount, date } = req.body;
    if (!memberId || !month || !amount) {
        return res.status(400).json({ error: 'Member, month, and amount are required.' });
    }
    const chamaData = readData();
    const newId = chamaData.contributions.length > 0 ? Math.max(...chamaData.contributions.map(c => c.id)) + 1 : 1;
    const newContribution = {
        id: newId,
        memberId: parseInt(memberId),
        month: month.trim(),
        amount: parseFloat(amount),
        date: date ? date : new Date().toISOString().split('T')[0]
    };
    chamaData.contributions.push(newContribution);
    writeData(chamaData);
    res.status(201).json(newContribution);
});

app.post('/api/penalties', (req, res) => {
    const { memberId, month, amount, reason, paid } = req.body;
    if (!memberId || !month) {
        return res.status(400).json({ error: 'Member and month are required for penalties.' });
    }
    const chamaData = readData();
    const newId = chamaData.penalties.length > 0 ? Math.max(...chamaData.penalties.map(p => p.id)) + 1 : 1;
    const penaltyAmount = amount ? parseFloat(amount) : 500;
    const newPenalty = {
        id: newId,
        memberId: parseInt(memberId),
        month: month.trim(),
        amount: penaltyAmount,
        reason: reason ? reason.trim() : 'Late payment penalty',
        paid: paid === true || paid === 'true'
    };
    chamaData.penalties.push(newPenalty);
    writeData(chamaData);
    res.status(201).json(newPenalty);
});

app.put('/api/penalties/:id/pay', (req, res) => {
    const penaltyId = parseInt(req.params.id);
    const chamaData = readData();
    const penalty = chamaData.penalties.find(p => p.id === penaltyId);
    if (!penalty) {
        return res.status(404).json({ error: 'Penalty not found.' });
    }
    penalty.paid = true;
    writeData(chamaData);
    res.json(penalty);
});

app.post('/api/payouts', (req, res) => {
    const { memberId, month, amount, date } = req.body;
    if (!memberId || !month || !amount) {
        return res.status(400).json({ error: 'Member, month, and amount are required for pot disbursement.' });
    }
    const chamaData = readData();
    const newId = chamaData.payouts.length > 0 ? Math.max(...chamaData.payouts.map(p => p.id)) + 1 : 1;
    const newPayout = {
        id: newId,
        memberId: parseInt(memberId),
        month: month.trim(),
        amount: parseFloat(amount),
        date: date || new Date().toISOString().split('T')[0]
    };
    chamaData.payouts.push(newPayout);
    writeData(chamaData);
    res.status(201).json(newPayout);
});

// Delete a payout
app.delete('/api/payouts/:id', (req, res) => {
    const chamaData = readData();
    const index = chamaData.payouts.findIndex(p => p.id === parseInt(req.params.id));
    if (index === -1) {
        return res.status(404).json({ error: 'Payout record not found' });
    }
    chamaData.payouts.splice(index, 1);
    writeData(chamaData);
    res.json({ success: true });
});

// Serve the frontend for any other route
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
    console.log(`ChamaSave Tracker server running on port ${PORT}`);
});