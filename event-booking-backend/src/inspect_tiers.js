const mongoose = require('mongoose');
const TicketTier = require('./models/TicketTier');
const Order = require('./models/Order');

async function inspectRealTiers() {
  await mongoose.connect('mongodb://127.0.0.1:27017/eventbooking');
  const orders = await Order.find().lean();
  const validOrders = orders.filter(o => ['Paid', 'CheckedIn', 'COMPLETED', 'PAID'].includes(o.status));

  const tierMap = {};
  for (const o of validOrders) {
    if (o.ticketTierId) {
      const tid = String(o.ticketTierId);
      if (!tierMap[tid]) {
        const tier = await TicketTier.findById(o.ticketTierId).lean();
        tierMap[tid] = {
          tierName: tier ? tier.tierName : (o.seatLabel || 'Vé Concert'),
          price: tier ? tier.price : (o.totalAmount / (o.quantity || 1)),
          totalQuantity: tier ? tier.totalQuantity : 500,
          sold: 0,
          revenue: 0
        };
      }
      tierMap[tid].sold += (o.quantity || 1);
      tierMap[tid].revenue += (o.totalAmount || 0);
    }
  }

  console.log('Real Ticket Tiers from Orders:');
  console.log(tierMap);
  process.exit(0);
}

inspectRealTiers().catch(console.error);
