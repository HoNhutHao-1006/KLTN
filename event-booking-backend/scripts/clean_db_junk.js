const mongoose = require('mongoose');

async function cleanJunkData() {
  await mongoose.connect('mongodb://127.0.0.1:27017/eventbooking');
  console.log('MongoDB connected for cleaning...');

  const junkEventIds = [
    '6aec77302e8403b8f6c176c5', '6aec774312291e3fde86630f', '6aec7b4f458d0a72bec1634a',
    '6aec7c5ea9ac4df8e33a5eed', '6aec83d59855f4f58e3b3b69', '6afb09f9678d37d64be13c5f',
    '6afb126de2b88064d5180616', '6afb128ac8c897e8d2b6a014', '6afb1b3844b8fbf08041d8e6',
    '6b01150f1bdf3fb70d170a50', '6b011536d6cc67f373b76711', '6b0115f1a7771e316fc625bb'
  ].map(id => new mongoose.Types.ObjectId(id));

  // 1. Delete junk events from `events`
  const delEvents = await mongoose.connection.db.collection('events').deleteMany({
    _id: { $in: junkEventIds }
  });
  console.log(`Deleted ${delEvents.deletedCount} junk test events from 'events'.`);

  // 2. Cascade delete related collections referencing these junkEventIds
  const relatedCollections = [
    'seats',
    'seatzones',
    'tickettiers',
    'aiinsights',
    'auditlogs',
    'eventsettlements',
    'ticketledgers',
    'plans',
    'feasibilitychecks',
    'liverundowns',
    'operationalchecklists'
  ];

  for (const colName of relatedCollections) {
    const res = await mongoose.connection.db.collection(colName).deleteMany({
      eventId: { $in: junkEventIds }
    });
    if (res.deletedCount > 0) {
      console.log(`Deleted ${res.deletedCount} documents from '${colName}' referencing junk events.`);
    }
  }

  // 3. Verify clean state
  const remainingEvents = await mongoose.connection.db.collection('events').countDocuments();
  console.log(`Remaining events in database: ${remainingEvents}`);

  process.exit(0);
}

cleanJunkData().catch(err => {
  console.error(err);
  process.exit(1);
});
