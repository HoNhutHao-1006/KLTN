const mongoose = require('mongoose');

async function inspectJunk() {
  await mongoose.connect('mongodb://127.0.0.1:27017/eventbooking');
  console.log('MongoDB connected');

  const junkIds = [
    '6aec77302e8403b8f6c176c5', '6aec774312291e3fde86630f', '6aec7b4f458d0a72bec1634a',
    '6aec7c5ea9ac4df8e33a5eed', '6aec83d59855f4f58e3b3b69', '6afb09f9678d37d64be13c5f',
    '6afb126de2b88064d5180616', '6afb128ac8c897e8d2b6a014', '6afb1b3844b8fbf08041d8e6',
    '6b01150f1bdf3fb70d170a50', '6b011536d6cc67f373b76711', '6b0115f1a7771e316fc625bb'
  ].map(id => new mongoose.Types.ObjectId(id));

  const collections = await mongoose.connection.db.listCollections().toArray();
  for (const c of collections) {
    const byEventId = await mongoose.connection.db.collection(c.name).countDocuments({ eventId: { $in: junkIds } });
    const byId = await mongoose.connection.db.collection(c.name).countDocuments({ _id: { $in: junkIds } });
    if (byEventId > 0 || byId > 0) {
      console.log(`${c.name}: matching _id=${byId}, matching eventId=${byEventId}`);
    }
  }

  // Also check contracts that point to invalid or non-existent eventId
  const allEvents = await mongoose.connection.db.collection('events').find().toArray();
  const validEventIds = new Set(allEvents.map(e => e._id.toString()));
  const allContracts = await mongoose.connection.db.collection('contracts').find().toArray();
  console.log('Total contracts:', allContracts.length);
  for (const ct of allContracts) {
    const evIdStr = ct.eventId ? ct.eventId.toString() : 'NONE';
    const propIdStr = ct.proposalId ? ct.proposalId.toString() : 'NONE';
    console.log(`Contract ${ct._id}: eventId=${evIdStr} (exists: ${validEventIds.has(evIdStr)}), proposalId=${propIdStr}, status=${ct.status}, total=${ct.totalAmount}`);
  }

  // Check eventproposals
  const allProposals = await mongoose.connection.db.collection('eventproposals').find().toArray();
  console.log('Total proposals:', allProposals.length);
  for (const p of allProposals) {
    console.log(`Proposal ${p._id}: title="${p.title}", status=${p.status}`);
  }

  process.exit(0);
}

inspectJunk().catch(err => {
  console.error(err);
  process.exit(1);
});
