const express = require('express');
const cors    = require('cors');
const app     = express();

app.use(cors());
app.use(express.json());

// Routes
app.use('/api/victims',      require('./routes/victims'));
app.use('/api/shelters',     require('./routes/shelters'));
app.use('/api/teams',        require('./routes/teams'));
app.use('/api/resources',    require('./routes/resources'));
app.use('/api/distribution', require('./routes/distribution'));
app.use('/api/reports',      require('./routes/reports'));
app.use('/api/audit',        require('./routes/audit'));

app.listen(5000, () => console.log('Server running on http://localhost:5000'));
