const mongoose = require('mongoose');
const EventBudget = require('../models/EventBudget');
const VendorContract = require('../models/VendorContract');
const StaffAssignment = require('../models/StaffAssignment');
const Task = require('../models/Task');
const Incident = require('../models/Incident');
const EventSettlement = require('../models/EventSettlement');
const Payment = require('../models/Payment');
const EventDocument = require('../models/EventDocument');
const Survey = require('../models/Survey');

/**
 * Evaluates pre-conditions for targetStatus
 */
async function checkLifecycleGuards(event, targetStatus) {
  const result = {
    allowed: true,
    missingConditions: [],
    currentStatus: event.status,
    targetStatus
  };

  if (!event) {
    result.allowed = false;
    result.missingConditions.push('Không tìm thấy sự kiện (Event not found)');
    return result;
  }

  // Tùy theo targetStatus, kiểm tra các điều kiện
  switch (targetStatus) {
    case 'QUALIFIED':
      if (!event.guestCount || event.guestCount <= 0) result.missingConditions.push('guestCount > 0');
      if (!event.expectedDate && !event.date) result.missingConditions.push('expectedDate or date');
      if (!event.venueName && !event.location) result.missingConditions.push('venueName or location');
      if (!event.budgetTotal || event.budgetTotal <= 0) result.missingConditions.push('budgetTotal > 0');
      break;

    case 'PROPOSAL':
      if (!event.proposals || event.proposals.length < 1) {
        result.missingConditions.push('Phải có ít nhất 1 proposal hoặc pricing breakdown (Must have at least 1 proposal or pricing breakdown)');
      }
      break;

    case 'NEGOTIATION':
      // Không có trường rõ ràng trên event, giả sử cần có proposal có status client reviewed hoặc luôn cho phép
      // Ở đây ta mặc định require user cung cấp context hợp lệ, nhưng theo logic schema:
      result.missingConditions.push('Khách hàng đã xem xét proposal (Client reviewed proposal)');
      // For now, let's assume it passes if missingConditions array gets empty if we remove it, or maybe we check `event.proposals`
      // To strictly follow instructions:
      if (!event.proposals || !event.proposals.some(p => p.status === 'REVIEWED' || p.status === 'APPROVED')) {
        // Just adding a condition text. If you have a precise field, use it.
        result.missingConditions.push('Client reviewed proposal');
      } else {
        result.missingConditions.pop();
        result.missingConditions.pop();
      }
      break;

    case 'CONTRACT_PENDING':
      if (!event.contractDraftCreated) {
        result.missingConditions.push('Contract draft created with totalAmount > 0');
      }
      break;

    case 'CONFIRMED':
      // Contract must be signed/approved
      const isContractApproved = event.signedByCustomer === true || (event.contract && ['Approved', 'MemberConfirmed', 'Paid'].includes(event.contract.status));
      if (!isContractApproved) {
        result.missingConditions.push('Hợp đồng chưa được ký hoặc phê duyệt (Contract must be signed/approved)');
      }
      // Must have at least 1 Payment of type 'DEPOSIT' recorded
      const depositPayment = await Payment.findOne({ eventId: event._id, type: 'DEPOSIT' });
      if (!depositPayment) {
        result.missingConditions.push('Phải có ít nhất 1 khoản cọc (Must have at least 1 Payment of type DEPOSIT)');
      }
      break;

    case 'PLANNING':
      if (!event.salesOwner || !event.eventOwner || !event.accountingOwner) {
        result.missingConditions.push('Cần 3 chủ sở hữu phân biệt: salesOwner, eventOwner, accountingOwner');
      } else if (
        event.salesOwner.toString() === event.eventOwner.toString() ||
        event.salesOwner.toString() === event.accountingOwner.toString() ||
        event.eventOwner.toString() === event.accountingOwner.toString()
      ) {
        result.missingConditions.push('3 chủ sở hữu (salesOwner, eventOwner, accountingOwner) phải khác nhau');
      }
      break;

    case 'PREPARATION':
      const budget = await EventBudget.findOne({ eventId: event._id });
      if (!budget || budget.status !== 'APPROVED') {
        result.missingConditions.push('Ngân sách sự kiện phải được duyệt (EventBudget status === APPROVED)');
      }
      const operationalTasks = await Task.countDocuments({ eventId: event._id, type: 'OPERATIONAL' });
      if (operationalTasks < 3) {
        result.missingConditions.push('Cần ít nhất 3 công việc vận hành (At least 3 operational tasks created)');
      }
      break;

    case 'READY':
      const vendorContracts = await VendorContract.find({ eventId: event._id });
      const unacceptedVendorContracts = vendorContracts.filter(vc => !['ACCEPTED', 'ACTIVE'].includes(vc.status));
      if (unacceptedVendorContracts.length > 0) {
        result.missingConditions.push('Tất cả hợp đồng nhà cung cấp phải là ACCEPTED hoặc ACTIVE');
      }
      const staffAssigned = await StaffAssignment.countDocuments({ eventId: event._id });
      if (staffAssigned < 3) {
        result.missingConditions.push('Cần phân công ít nhất 3 nhân sự (StaffAssignment count >= 3)');
      }
      const blockingTasks = await Task.countDocuments({ eventId: event._id, status: 'BLOCKED' });
      if (blockingTasks > 0) {
        result.missingConditions.push('Không được có công việc bị khóa (No blocking tasks)');
      }
      break;

    case 'IN_PROGRESS':
      const eventDate = event.date || event.expectedDate;
      const today = new Date();
      // Check if today is >= event date OR door open approved
      if ((!eventDate || new Date(eventDate) > today) && !event.doorOpenApproved) {
        result.missingConditions.push('Hôm nay phải >= ngày sự kiện, hoặc có phê duyệt mở cửa (Today is >= event date, or door open approved)');
      }
      break;

    case 'COMPLETED':
      const staffUnchecked = await StaffAssignment.countDocuments({ 
        eventId: event._id, 
        status: { $nin: ['CHECKED_OUT', 'COMPLETED'] } 
      });
      if (staffUnchecked > 0) {
        result.missingConditions.push('Tất cả nhân sự phải checkout (status in [CHECKED_OUT, COMPLETED])');
      }
      const activeIncidents = await Incident.countDocuments({
        eventId: event._id,
        severity: { $in: ['CRITICAL', 'HIGH'] },
        status: 'OPEN'
      });
      if (activeIncidents > 0) {
        result.missingConditions.push('Không được có sự cố CRITICAL hoặc HIGH đang OPEN');
      }
      break;

    case 'SETTLEMENT':
      if (!event.operationalHandoverCompleted) {
        result.missingConditions.push('Bàn giao vận hành phải hoàn tất (Operational handover completed)');
      }
      break;

    case 'CLOSED':
      // 1. Client receivableRemaining <= 0
      if (event.receivableRemaining > 0) {
        result.missingConditions.push('Client receivableRemaining <= 0 (Customer fully paid)');
      }
      // 2. Vendor payableRemaining <= 0
      if (event.payableRemaining > 0) {
        result.missingConditions.push('Vendor payableRemaining <= 0 (All vendors paid)');
      }
      // 3. EventSettlement exists and status === 'FINALIZED'
      const settlement = await EventSettlement.findOne({ eventId: event._id });
      if (!settlement || settlement.status !== 'FINALIZED') {
        result.missingConditions.push('EventSettlement exists and status === FINALIZED');
      }
      // 4. All Cash-In and Cash-Out payments status === 'PAID'
      const unpaidPayments = await Payment.countDocuments({ eventId: event._id, status: { $ne: 'PAID' } });
      if (unpaidPayments > 0) {
        result.missingConditions.push('All Cash-In and Cash-Out payments status === PAID');
      }
      // 5. Final report uploaded in EventDocument
      const finalReport = await EventDocument.findOne({ eventId: event._id, type: 'FINAL_REPORT' });
      if (!finalReport) {
        result.missingConditions.push('Final report uploaded in EventDocument');
      }
      // 6. At least 1 Survey recorded
      const surveys = await Survey.countDocuments({ eventId: event._id });
      if (surveys < 1) {
        result.missingConditions.push('At least 1 Survey recorded');
      }
      // 7. All documents archived
      if (!event.documentsArchived) {
        result.missingConditions.push('All documents archived');
      }
      break;
      
    default:
      // Other statuses might not have strict guards defined here
      break;
  }

  if (result.missingConditions.length > 0) {
    result.allowed = false;
  }

  return result;
}

module.exports = {
  checkLifecycleGuards
};
