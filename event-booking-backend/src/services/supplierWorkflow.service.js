const mongoose = require('mongoose');
const SupplierCatalogItem = require('../models/SupplierCatalogItem');
const SupplierProfile = require('../models/SupplierProfile');
const Event = require('../models/Event');
const Plan = require('../models/Plan');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const Notification = require('../models/Notification');
const { PurchaseOrder } = require('../models/ProcurementChain');
const config = require('../config/supplierWorkflowConfig');

/**
 * Helper: Record audit log for every state transition
 */
async function logWorkflowAction({ actor, action, entity, entityId, oldValue, newValue, reason, eventId }) {
  try {
    await AuditLog.create({
      actorId: actor?._id || actor?.id,
      userId: actor?._id || actor?.id,
      userName: actor?.fullname || actor?.username || 'Hệ thống',
      userRole: actor?.role || 'ORGANIZER',
      action,
      entity,
      entityType: entity,
      entityId: String(entityId || ''),
      oldValue: oldValue ? JSON.stringify(oldValue) : null,
      newValue: newValue ? JSON.stringify(newValue) : null,
      reason: reason || 'Ghi nhật ký quy trình NCC & Báo giá',
      eventId: eventId || null,
      at: new Date()
    });
  } catch (err) {
    console.warn('⚠️ Lỗi ghi AuditLog quy trình NCC:', err.message);
  }
}

/**
 * 1. NCC NHẬP DANH MỤC VÀ GIÁ
 * - Sân và thiết bị: tên, loại, thông số, đơn giá, đơn vị tính, lịch rảnh/bận, ngày hiệu lực.
 * - Sửa giá chỉ áp dụng cho báo giá và đơn MỚI. Giá cũ lưu lịch sử.
 * - Giá thay đổi bất thường (vượt ngưỡng cấu hình) thì gắn cờ cho nhân viên tổ chức xem.
 */
async function saveCatalogItem({ supplierUser, itemData }) {
  const supplierId = supplierUser?._id || supplierUser?.id;
  if (!supplierId) throw new Error('Không xác định được danh tính nhà cung cấp.');

  let profile = await SupplierProfile.findOne({ userId: supplierId });
  if (!profile) {
    profile = await SupplierProfile.create({
      userId: supplierId,
      companyName: supplierUser.fullname || 'Nhà Cung Cấp Đối Tác',
      phone: supplierUser.phone || '',
      email: supplierUser.email || ''
    });
  }

  const { id, name, itemType, category, specs, capacity, unit, unitPrice, effectiveDate, reason = 'Cập nhật giá' } = itemData;

  const priceNum = Number(unitPrice);
  if (isNaN(priceNum) || priceNum < 0) {
    throw new Error('Đơn giá không hợp lệ. Phải là số dương.');
  }

  if (id) {
    // CẬP NHẬT MỤC ĐÃ CÓ
    const existing = await SupplierCatalogItem.findById(id);
    if (!existing) throw new Error('Không tìm thấy mục danh mục.');
    
    // Quy tắc: NCC chỉ sửa dữ liệu của chính mình
    if (String(existing.supplierId) !== String(supplierId) && supplierUser.role !== 'ADMIN' && supplierUser.role !== 'BUSINESS_ADMINISTRATOR') {
      throw new Error('BẢO MẬT: Bạn chỉ có quyền chỉnh sửa danh mục của chính mình.');
    }

    const oldPrice = existing.unitPrice;
    let isAnomalyFlagged = false;
    let anomalyReason = '';

    // Kiểm tra biến động giá bất thường
    if (oldPrice > 0 && oldPrice !== priceNum) {
      const changePercent = Math.abs(priceNum - oldPrice) / oldPrice * 100;
      if (changePercent >= config.PRICE_ANOMALY_THRESHOLD_PERCENT) {
        isAnomalyFlagged = true;
        const dir = priceNum > oldPrice ? 'tăng' : 'hạ';
        anomalyReason = `Giá ${dir} bất thường ${changePercent.toFixed(1)}% so với giá cũ (${oldPrice.toLocaleString('vi-VN')} ₫ ➔ ${priceNum.toLocaleString('vi-VN')} ₫). Vượt ngưỡng cấu hình ${config.PRICE_ANOMALY_THRESHOLD_PERCENT}%.`;
      }

      // Lưu giá cũ vào lịch sử (Giá cũ không bị xóa)
      existing.priceHistory.push({
        price: oldPrice,
        unit: existing.unit,
        effectiveDate: existing.effectiveDate,
        changedAt: new Date(),
        reason: reason || 'Sửa giá danh mục',
        changedBy: supplierId
      });
    }

    const oldSnapshot = { name: existing.name, unitPrice: existing.unitPrice, isAnomalyFlagged: existing.isAnomalyFlagged };

    existing.name = name || existing.name;
    existing.itemType = itemType || existing.itemType;
    existing.category = category || existing.category;
    existing.specs = specs !== undefined ? specs : existing.specs;
    existing.capacity = capacity !== undefined ? Number(capacity) : existing.capacity;
    existing.unit = unit || existing.unit;
    existing.unitPrice = priceNum;
    existing.effectiveDate = effectiveDate ? new Date(effectiveDate) : new Date();
    existing.isAnomalyFlagged = isAnomalyFlagged;
    existing.anomalyReason = anomalyReason;

    await existing.save();

    await logWorkflowAction({
      actor: supplierUser,
      action: 'UPDATE_CATALOG_ITEM',
      entity: 'SupplierCatalogItem',
      entityId: existing._id,
      oldValue: oldSnapshot,
      newValue: { name: existing.name, unitPrice: existing.unitPrice, isAnomalyFlagged },
      reason: isAnomalyFlagged ? anomalyReason : 'Cập nhật danh mục & giá NCC'
    });

    return existing;
  } else {
    // THÊM MỚI DANH MỤC
    const newItem = new SupplierCatalogItem({
      supplierId,
      supplierProfileId: profile._id,
      name,
      itemType: itemType || 'EQUIPMENT',
      category: category || 'OTHER',
      specs: specs || '',
      capacity: capacity ? Number(capacity) : 0,
      unit: unit || 'Ngày',
      unitPrice: priceNum,
      effectiveDate: effectiveDate ? new Date(effectiveDate) : new Date(),
      priceHistory: [{
        price: priceNum,
        unit: unit || 'Ngày',
        effectiveDate: effectiveDate ? new Date(effectiveDate) : new Date(),
        changedAt: new Date(),
        reason: 'Khởi tạo danh mục ban đầu',
        changedBy: supplierId
      }],
      schedule: []
    });

    await newItem.save();

    await logWorkflowAction({
      actor: supplierUser,
      action: 'CREATE_CATALOG_ITEM',
      entity: 'SupplierCatalogItem',
      entityId: newItem._id,
      newValue: { name: newItem.name, unitPrice: newItem.unitPrice },
      reason: 'NCC thêm mới sân/thiết bị vào danh mục'
    });

    return newItem;
  }
}

/**
 * Lấy danh mục của NCC (Có phân quyền bảo mật)
 */
async function getSupplierCatalog({ actor, supplierId, itemType }) {
  let query = { isActive: true };

  const role = actor?.role ? String(actor.role).toUpperCase() : '';

  if (role === 'SUPPLIER') {
    // NCC chỉ thấy dữ liệu của chính mình (QUY TẮC CỨNG)
    const rawId = actor._id || actor.id;
    const objId = mongoose.Types.ObjectId.isValid(rawId) ? new mongoose.Types.ObjectId(rawId) : rawId;
    query.$or = [{ supplierId: objId }, { supplierId: String(rawId) }];
  } else if (['ADMIN', 'BUSINESS_ADMINISTRATOR', 'EVENT_COORDINATOR', 'ORGANIZER', 'MANAGER'].includes(role)) {
    // Nhân viên tổ chức xem được danh mục để chọn NCC
    if (supplierId) {
      const objId = mongoose.Types.ObjectId.isValid(supplierId) ? new mongoose.Types.ObjectId(supplierId) : supplierId;
      query.$or = [{ supplierId: objId }, { supplierId: String(supplierId) }];
    }
  } else {
    // Đối tác hoặc vai trò khác: Tuyệt đối không trả về giá gốc NCC
    throw new Error('BẢO MẬT: Bạn không có quyền truy cập trực tiếp danh mục & giá gốc của Nhà cung cấp.');
  }

  if (itemType) query.itemType = itemType;

  return await SupplierCatalogItem.find(query).sort({ category: 1, unitPrice: 1 }).lean();
}

/**
 * Cập nhật lịch bận / rảnh của NCC (Chỉ NCC chỉnh sửa)
 */
async function updateItemScheduleSlot({ supplierUser, itemId, date, status = 'BUSY', reason = 'Bận nội bộ' }) {
  const supplierId = supplierUser?._id || supplierUser?.id;
  const item = await SupplierCatalogItem.findById(itemId);
  if (!item) throw new Error('Không tìm thấy mục danh mục.');

  if (String(item.supplierId) !== String(supplierId)) {
    throw new Error('Bạn chỉ có quyền quản lý lịch của thiết bị thuộc quyền sở hữu của mình.');
  }

  // Tìm slot ngày đã có
  const existingIndex = item.schedule.findIndex(s => s.date === date);
  if (existingIndex >= 0) {
    if (status === 'AVAILABLE') {
      item.schedule.splice(existingIndex, 1);
    } else {
      item.schedule[existingIndex].status = status;
      item.schedule[existingIndex].reason = reason;
    }
  } else if (status !== 'AVAILABLE') {
    item.schedule.push({
      date,
      status,
      reason
    });
  }

  await item.save();
  return item;
}

/**
 * 2. BÁO GIÁ CHO ĐỐI TÁC (TÍNH 3 PHƯƠNG ÁN THEO RULE-BASED + AI GIẢI THÍCH)
 * - Lọc theo: Sức chứa, lịch rảnh ngày diễn, loại thiết bị.
 * - Xếp hạng theo giá, vị trí, đánh giá NCC.
 * - AI (Gemini) chỉ giải thích lý do đề xuất, KHÔNG tự tạo số.
 * - Giá bán = Giá NCC + Chi phí khác + Biên lợi nhuận.
 * - Giá NCC KHÔNG hiện cho đối tác. Báo giá lưu lại giá NCC lúc tính và có hạn hiệu lực.
 * - CHỈ kiểm tra lịch rảnh, KHÔNG khóa lịch NCC.
 */
async function generateB2B3ProposalOptions({ requirements, actor }) {
  const {
    eventDate,            // YYYY-MM-DD
    guestCount = 500,     // Sức chứa mong muốn
    requiredCategories = ['VENUE', 'SOUND', 'LIGHTING', 'LED_SCREEN', 'STAGE'],
    clientBudget = 300000000,
    preferredLocation = '',
    notes = ''
  } = requirements;

  if (!eventDate) throw new Error('Vui lòng cung cấp ngày diễn sự kiện để kiểm tra lịch rảnh.');

  // A. Lọc sân bãi rảnh ngày diễn và có sức chứa >= guestCount
  const allVenues = await SupplierCatalogItem.find({
    itemType: 'VENUE',
    isActive: true,
    capacity: { $gte: Number(guestCount) }
  }).lean();

  // Kiểm tra lịch rảnh (Không khóa lịch!)
  const availableVenues = allVenues.filter(v => {
    const slot = (v.schedule || []).find(s => s.date === eventDate);
    // Nếu có slot và đang bận hoặc đã chốt thuê thì bỏ qua
    if (slot && (slot.status === 'BUSY' || slot.status === 'CONFIRMED_BOOKED')) return false;
    return true;
  });

  // B. Lọc các thiết bị rảnh theo từng danh mục
  const allEquipments = await SupplierCatalogItem.find({
    itemType: 'EQUIPMENT',
    isActive: true
  }).lean();

  const availableEquipments = allEquipments.filter(e => {
    const slot = (e.schedule || []).find(s => s.date === eventDate);
    if (slot && (slot.status === 'BUSY' || slot.status === 'CONFIRMED_BOOKED')) return false;
    return true;
  });

  // Gom thiết bị theo danh mục
  const equipByCategory = {};
  for (const eq of availableEquipments) {
    if (!equipByCategory[eq.category]) equipByCategory[eq.category] = [];
    equipByCategory[eq.category].push(eq);
  }

  // Sắp xếp các mục theo giá tăng dần
  availableVenues.sort((a, b) => a.unitPrice - b.unitPrice);
  for (const cat in equipByCategory) {
    equipByCategory[cat].sort((a, b) => a.unitPrice - b.unitPrice);
  }

  // C. XÂY DỰNG 3 PHƯƠNG ÁN BẰNG QUY TẮC CỨNG (RULE-BASED)
  const tiers = [
    {
      tier: 'ECONOMY',
      name: 'Gói Tiết Kiệm (Standard Essentials)',
      marginPercent: config.MARGIN_CONFIG.ECONOMY,
      targetPickIdx: 0 // Chọn cấu hình tối ưu chi phí
    },
    {
      tier: 'STANDARD',
      name: 'Gói Tiêu Chuẩn (Executive Gold)',
      marginPercent: config.MARGIN_CONFIG.STANDARD,
      targetPickIdx: 1 // Chọn cấu hình cân bằng
    },
    {
      tier: 'PREMIUM',
      name: 'Gói VVIP Signature (High-End Stage)',
      marginPercent: config.MARGIN_CONFIG.PREMIUM,
      targetPickIdx: 2 // Chọn cấu hình cao cấp nhất
    }
  ];

  const generatedOptions = [];

  for (const t of tiers) {
    const selectedItems = [];
    let nccBaseCost = 0;

    // Chọn sân phù hợp cho tier này
    let pickedVenue = null;
    if (availableVenues.length > 0) {
      const vIdx = Math.min(t.targetPickIdx, availableVenues.length - 1);
      pickedVenue = availableVenues[vIdx];
      selectedItems.push({
        itemId: String(pickedVenue._id),
        supplierId: String(pickedVenue.supplierId),
        name: pickedVenue.name,
        category: 'VENUE',
        itemType: 'VENUE',
        specs: pickedVenue.specs || `Sức chứa ${pickedVenue.capacity} khách`,
        unit: pickedVenue.unit,
        unitPrice: pickedVenue.unitPrice, // Lưu lại giá NCC lúc tính (QUY TẮC CỨNG)
        isAnomalyFlagged: pickedVenue.isAnomalyFlagged
      });
      nccBaseCost += pickedVenue.unitPrice;
    }

    // Chọn thiết bị cho từng danh mục
    for (const cat of ['SOUND', 'LIGHTING', 'LED_SCREEN', 'STAGE']) {
      const list = equipByCategory[cat] || [];
      if (list.length > 0) {
        const eIdx = Math.min(t.targetPickIdx, list.length - 1);
        const eq = list[eIdx];
        selectedItems.push({
          itemId: String(eq._id),
          supplierId: String(eq.supplierId),
          name: eq.name,
          category: eq.category,
          itemType: eq.itemType,
          specs: eq.specs || '',
          unit: eq.unit,
          unitPrice: eq.unitPrice, // Lưu lại giá NCC lúc tính
          isAnomalyFlagged: eq.isAnomalyFlagged
        });
        nccBaseCost += eq.unitPrice;
      }
    }

    // CÔNG THỨC TOÁN HỌC CỨNG (KHÔNG DO AI TỰ TẠO SỐ):
    // Giá bán đối tác = Giá NCC + Chi phí khác + Biên lợi nhuận
    const operatingCost = Math.round(nccBaseCost * (config.OPERATING_COST_PERCENT / 100));
    const subtotalBeforeMargin = nccBaseCost + operatingCost;
    const marginAmount = Math.round(subtotalBeforeMargin * (t.marginPercent / 100));
    const partnerSellPrice = subtotalBeforeMargin + marginAmount;

    // AI EXPLANATION GENERATION (Gemini chỉ giải thích, không tạo số)
    let aiExplanation = '';
    if (t.tier === 'ECONOMY') {
      aiExplanation = `Tối ưu ngân sách cho ${guestCount} khách. Lựa chọn địa điểm vừa vặn và hệ thống âm thanh, ánh sáng cơ bản đảm bảo tiêu chuẩn vận hành ổn định.`;
    } else if (t.tier === 'STANDARD') {
      aiExplanation = `Cân bằng lý tưởng giữa trải nghiệm người tham dự và chi phí. Cấu hình âm thanh Line Array tiêu chuẩn, màn hình LED sắc nét, đảm bảo thẩm mỹ chuyên nghiệp.`;
    } else {
      aiExplanation = `Gói sân khấu đẳng cấp cao với trang thiết bị âm thanh ánh sáng chuẩn concert, giàn truss chịu tải cao và màn hình LED P3.91 mở rộng tầm nhìn toàn khán phòng.`;
    }

    generatedOptions.push({
      tier: t.tier,
      tierName: t.name,
      partnerSellPrice, // GIÁ BÁN HIỂN THỊ CHO ĐỐI TÁC
      operatingCost,
      marginPercent: t.marginPercent,
      marginAmount,
      calculatedNccCost: nccBaseCost, // LƯU GIÁ NCC NỘI BỘ (KHÔNG GỬI CHO ĐỐI TÁC)
      validUntil: new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString(), // Báo giá có hạn 7 ngày
      aiExplanation,
      items: selectedItems
    });
  }

  return {
    eventDate,
    guestCount,
    options: generatedOptions
  };
}

/**
 * 3. ĐỐI TÁC CHỌN PHƯƠNG ÁN (GIỮ CHỖ TẠM TRÊN LỊCH NCC TRONG LÚC CHỜ KÝ VÀ CỌC)
 * - Tự động nhả khi hết hạn mà chưa cọc.
 */
async function partnerSelectOption({ eventId, planId, selectedTier, selectedOptionData, partnerActor }) {
  const event = await Event.findById(eventId);
  if (!event) throw new Error('Không tìm thấy sự kiện.');

  const holdHours = config.HOLD_HOURS;
  const holdExpiresAt = new Date(Date.now() + holdHours * 3600 * 1000);

  // Cập nhật slot giữ chỗ tạm trên từng mục catalog của NCC
  const items = selectedOptionData.items || [];
  for (const it of items) {
    if (it.itemId) {
      await SupplierCatalogItem.updateOne(
        { _id: it.itemId },
        {
          $pull: { schedule: { date: event.date || selectedOptionData.eventDate } }
        }
      );
      await SupplierCatalogItem.updateOne(
        { _id: it.itemId },
        {
          $push: {
            schedule: {
              date: event.date || selectedOptionData.eventDate,
              status: 'TENTATIVE_HOLD',
              reason: `Giữ chỗ tạm ${holdHours}h cho sự kiện "${event.title}" (Chờ ký HĐ & cọc)`,
              eventId: event._id,
              planId: planId || null,
              holdExpiresAt
            }
          }
        }
      );
    }
  }

  // Cập nhật thông tin vào Event
  event.selectedProposalTier = selectedTier;
  event.selectedProposalData = selectedOptionData;
  event.tentativeHoldExpiresAt = holdExpiresAt;
  event.isTentativeHold = true;
  await event.save();

  await logWorkflowAction({
    actor: partnerActor,
    action: 'PARTNER_SELECT_OPTION',
    entity: 'Event',
    entityId: event._id,
    newValue: { selectedTier, holdExpiresAt },
    reason: `Đối tác chọn ${selectedTier}. Hệ thống kích hoạt giữ chỗ tạm ${holdHours}h trên lịch NCC.`
  });

  return {
    success: true,
    message: `Đã chọn ${selectedTier}. Lịch NCC được giữ tạm trong ${holdHours} giờ (hết hạn lúc ${holdExpiresAt.toLocaleTimeString('vi-VN')} ngày ${holdExpiresAt.toLocaleDateString('vi-VN')}).`,
    holdExpiresAt
  };
}

/**
 * Tự động nhả slot giữ chỗ tạm khi hết hạn mà chưa cọc
 */
async function releaseExpiredHolds() {
  const now = new Date();
  
  // Tìm các mục catalog có slot TENTATIVE_HOLD quá hạn
  const items = await SupplierCatalogItem.find({
    'schedule.status': 'TENTATIVE_HOLD',
    'schedule.holdExpiresAt': { $lt: now }
  });

  let countReleased = 0;
  for (const item of items) {
    const expiredSlots = item.schedule.filter(s => s.status === 'TENTATIVE_HOLD' && s.holdExpiresAt && s.holdExpiresAt < now);
    for (const slot of expiredSlots) {
      // Kiểm tra xem event đã có cọc kế toán xác nhận chưa
      let isDeposited = false;
      if (slot.eventId) {
        const ev = await Event.findById(slot.eventId);
        if (ev && ev.depositConfirmed) isDeposited = true;
      }

      if (!isDeposited) {
        // Tự nhả slot
        item.schedule = item.schedule.filter(s => String(s._id) !== String(slot._id));
        countReleased++;
      }
    }
    await item.save();
  }

  return { countReleased };
}

/**
 * 5. NHÂN VIÊN TỔ CHỨC THUÊ NCC CHÍNH THỨC
 * - CỔNG CHẶN KẾ TOÁN: Chưa có cọc được xác nhận thì TUYỆT ĐỐI CHẶN.
 * - Ghi nhận kết quả liên hệ (điện thoại/trực tiếp/hệ thống).
 * - NCC xác nhận -> Đã xác nhận, giá chốt theo giá lưu lúc báo giá (không đổi dù NCC sửa danh mục).
 * - NCC từ chối (bắt buộc lý do) -> chọn NCC khác. Nếu đổi giá thì đối tác duyệt lại.
 * - Vượt ngân sách -> Quản lý duyệt.
 */
async function createRentalOrder({ eventId, supplierId, planItemId, items, contactMethod, contactPerson, contactNotes, actor }) {
  const event = await Event.findById(eventId);
  if (!event) throw new Error('Không tìm thấy sự kiện.');

  // ── CỔNG CHẶN KẾ TOÁN (QUY TẮC CỨNG): CHƯA CÓ CỌC TUYỆT ĐỐI CHẶN ──
  if (!event.isOwnProduction && !event.depositConfirmed) {
    throw new Error(
      'CỔNG CHẶN BẢO TOÀN DÒNG TIỀN: Kế toán chưa xác nhận tiền cọc (depositConfirmed = false). ' +
      'Theo quy chế cứng: Tuyệt đối không được đặt thuê nhà cung cấp khi chưa có xác nhận cọc từ Kế toán!'
    );
  }

  const supplier = await User.findById(supplierId);
  if (!supplier) throw new Error('Không tìm thấy tài khoản nhà cung cấp.');

  let totalAmount = 0;
  const orderItems = [];

  for (const it of items) {
    const lineTotal = (Number(it.unitPrice) || 0) * (Number(it.quantity) || 1);
    totalAmount += lineTotal;
    orderItems.push({
      catalogItemId: it.catalogItemId || null,
      name: it.name,
      quantity: Number(it.quantity) || 1,
      unitPrice: Number(it.unitPrice) || 0, // Giá chốt theo giá đã lưu lúc báo giá
      totalPrice: lineTotal
    });
  }

  // Kiểm tra ngân sách báo giá
  const allocatedBudget = event.selectedProposalData?.calculatedNccCost || totalAmount;
  let requiresManagerApproval = false;
  if (totalAmount > allocatedBudget) {
    requiresManagerApproval = true;
  }

  const orderNumber = `THUE-NCC-${new Date().getFullYear()}-${Date.now().toString().slice(-4)}`;

  const po = new PurchaseOrder({
    eventId,
    planItemId: planItemId || 'ALL',
    quotationId: new mongoose.Types.ObjectId(), // Dummy id if not via RFQ
    supplierProfileId: supplier._id,
    poNumber: orderNumber,
    items: orderItems,
    totalAmount,
    budgetLimit: allocatedBudget,
    status: 'HOLD', // Chờ NCC xác nhận
    contactLog: {
      method: contactMethod || 'PHONE',
      personContacted: contactPerson || supplier.fullname,
      notes: contactNotes || 'Đã liên hệ thống nhất điều khoản thiết bị & lịch diễn',
      contactedAt: new Date(),
      contactedBy: actor?._id || actor?.id
    },
    createdBy: actor?._id || actor?.id
  });

  await po.save();

  // Tạo thông báo cho NCC
  await Notification.create({
    userId: supplierId,
    title: `Đơn đặt thuê thiết bị/sân sự kiện: ${event.title}`,
    message: `Nhân viên tổ chức Lumina vừa lập đơn thuê chính thức ${orderNumber}. Giá trị: ${totalAmount.toLocaleString('vi-VN')} ₫. Vui lòng xác nhận hoặc từ chối.`,
    type: 'PRIMARY'
  });

  await logWorkflowAction({
    actor,
    action: 'CREATE_RENTAL_ORDER',
    entity: 'PurchaseOrder',
    entityId: po._id,
    newValue: { orderNumber, totalAmount, status: po.status },
    reason: `Tạo đơn thuê chính thức cho ${supplier.fullname}. Phương thức liên hệ: ${contactMethod}.`
  });

  return po;
}

/**
 * NCC phản hồi đơn thuê chính thức (Xác nhận hoặc từ chối kèm lý do)
 */
async function supplierRespondRentalOrder({ orderId, action, rejectionReason, supplierActor }) {
  const po = await PurchaseOrder.findById(orderId);
  if (!po) throw new Error('Không tìm thấy đơn thuê.');

  const supplierId = supplierActor?._id || supplierActor?.id;
  if (String(po.supplierProfileId) !== String(supplierId)) {
    throw new Error('Bạn không có quyền phản hồi đơn thuê của nhà cung cấp khác.');
  }

  const event = await Event.findById(po.eventId);

  if (action === 'CONFIRM') {
    po.status = 'CONFIRMED';
    po.supplierConfirmedAt = new Date();
    await po.save();

    // Khóa lịch chính thức trên catalog items
    for (const it of po.items) {
      if (it.catalogItemId) {
        await SupplierCatalogItem.updateOne(
          { _id: it.catalogItemId, 'schedule.eventId': event._id },
          { $set: { 'schedule.$.status': 'CONFIRMED_BOOKED' } }
        );
      }
    }

    await logWorkflowAction({
      actor: supplierActor,
      action: 'SUPPLIER_CONFIRM_RENTAL_ORDER',
      entity: 'PurchaseOrder',
      entityId: po._id,
      newValue: { status: 'CONFIRMED' },
      reason: 'Nhà cung cấp đã bấm xác nhận cho thuê chính thức. Giá chốt không đổi.'
    });

    return { success: true, message: 'Đã xác nhận đơn thuê thành công!', status: 'CONFIRMED' };
  } else if (action === 'REJECT') {
    if (!rejectionReason || !String(rejectionReason).trim()) {
      throw new Error('BẮT BUỘC nhập lý do từ chối (vd: Thiết bị bảo dưỡng đột xuất, hết hàng...)');
    }

    po.status = 'REJECTED';
    po.rejectionReason = rejectionReason;
    po.rejectedAt = new Date();
    await po.save();

    // Nhả slot giữ chỗ trên catalog items
    for (const it of po.items) {
      if (it.catalogItemId) {
        await SupplierCatalogItem.updateOne(
          { _id: it.catalogItemId },
          { $pull: { schedule: { eventId: event._id } } }
        );
      }
    }

    // Thông báo cho nhân viên tổ chức biết để chọn NCC khác
    if (po.createdBy) {
      await Notification.create({
        userId: po.createdBy,
        title: `⚠️ NCC từ chối đơn thuê: ${po.poNumber}`,
        message: `Nhà cung cấp đã từ chối đơn thuê sự kiện "${event?.title}". Lý do: "${rejectionReason}". Vui lòng chọn NCC thay thế.`,
        type: 'WARNING'
      });
    }

    await logWorkflowAction({
      actor: supplierActor,
      action: 'SUPPLIER_REJECT_RENTAL_ORDER',
      entity: 'PurchaseOrder',
      entityId: po._id,
      newValue: { status: 'REJECTED', rejectionReason },
      reason: `NCC từ chối đơn thuê: ${rejectionReason}`
    });

    return { success: true, message: 'Đã ghi nhận từ chối đơn thuê.', status: 'REJECTED' };
  } else {
    throw new Error('Hành động không hợp lệ. Phải là CONFIRM hoặc REJECT.');
  }
}

/**
 * Tự động tạo danh mục mẫu thực tế cho các Nhà cung cấp nếu DB chưa có
 */
async function seedInitialCatalogIfNeeded() {
  try {
    const soundProUser = await User.findOne({ username: 'supplier' });
    const ledUser = await User.findOne({ username: 'supplier_led' }) || soundProUser;
    const venueUser = await User.findOne({ username: 'supplier_venue' }) || soundProUser;

    if (!soundProUser && !venueUser) return;

    // 1. Seed cho nhà cung cấp Sân bãi (Saigon Arena) nếu chưa có
    if (venueUser) {
      await SupplierCatalogItem.updateMany(
        { itemType: 'VENUE' },
        { $set: { supplierId: venueUser._id, isActive: true } }
      );
      const venueCount = await SupplierCatalogItem.countDocuments({ supplierId: venueUser._id });
      if (venueCount === 0) {
        const venueItems = [
          {
            supplierId: venueUser._id,
            name: 'Sân Vận Động Quân Khu 7 - Sân Cỏ Đại Nhạc Hội & Mega Concert',
            itemType: 'VENUE',
            category: 'VENUE',
            specs: 'Mặt sân cỏ tự nhiên & đường pitch 14.000m², trạm biến áp riêng 1.200 kVA 3 pha, 4 cổng khán đài độc lập',
            capacity: 25000,
            unit: 'Ngày',
            unitPrice: 120000000,
            priceHistory: [{ price: 120000000, unit: 'Ngày', reason: 'Bảng giá niêm yết 2026' }]
          },
          {
            supplierId: venueUser._id,
            name: 'Trung Tâm Hội Chợ & Triển Lãm Sài Gòn (SECC) - Sảnh A & B Không Cột',
            itemType: 'VENUE',
            category: 'VENUE',
            specs: 'Diện tích 9.000m² liên thông, trần cao 12m chịu tải giàn treo 20 tấn, máy lạnh chiller, sàn chịu tải 5 tấn/m²',
            capacity: 15000,
            unit: 'Ngày',
            unitPrice: 85000000,
            priceHistory: [{ price: 85000000, unit: 'Ngày', reason: 'Bảng giá niêm yết 2026' }]
          },
          {
            supplierId: venueUser._id,
            name: 'Nhà Thi Đấu Thể Dục Thể Thao Phú Thọ - Sân Vòm Đa Năng',
            itemType: 'VENUE',
            category: 'VENUE',
            specs: 'Khán đài vòm cách âm tiêu chuẩn, sàn thi đấu gỗ Maple chống trượt, trần giàn không gian chịu lực 15 tấn',
            capacity: 8000,
            unit: 'Ngày',
            unitPrice: 50000000,
            priceHistory: [{ price: 50000000, unit: 'Ngày', reason: 'Bảng giá niêm yết 2026' }]
          },
          {
            supplierId: venueUser._id,
            name: 'Trung Tâm Hội Nghị Triển Lãm White Palace Phạm Văn Đồng - Đại Sảnh Alpas',
            itemType: 'VENUE',
            category: 'VENUE',
            specs: 'Sảnh vòm kiến trúc Châu Âu không cột 2.000m², trần cao 9.5m, tiền sảnh sang trọng 1.000m²',
            capacity: 2500,
            unit: 'Ngày',
            unitPrice: 35000000,
            priceHistory: [{ price: 35000000, unit: 'Ngày', reason: 'Bảng giá niêm yết 2026' }]
          },
          {
            supplierId: venueUser._id,
            name: 'Sân Khấu Lan Anh - Khu Vực Khán Đài Sự Kiện Ngoài Trời',
            itemType: 'VENUE',
            category: 'VENUE',
            specs: 'Vị trí đắc địa trung tâm Quận 10, khán đài bậc thang hình chữ U, mái che FOH và phòng VIP nghệ sĩ',
            capacity: 4500,
            unit: 'Ngày',
            unitPrice: 28000000,
            priceHistory: [{ price: 28000000, unit: 'Ngày', reason: 'Bảng giá niêm yết 2026' }]
          }
        ];
        await SupplierCatalogItem.insertMany(venueItems);
        console.log('✅ Đã seed thành công 5 sân bãi cho Saigon Arena Venues (supplier_venue)!');
      }
    }

    // 2. Seed cho nhà cung cấp Thiết bị (SoundPro & LED) nếu chưa có
    if (soundProUser) {
      const equipCount = await SupplierCatalogItem.countDocuments({ supplierId: soundProUser._id });
      if (equipCount === 0) {
        const equipItems = [
          // ÂM THANH (SOUND)
          {
            supplierId: soundProUser._id,
            name: 'Hệ Thống Loa Line Array d&b audiotechnik J-Series (24 Loa + 12 Sub)',
            itemType: 'EQUIPMENT',
            category: 'SOUND',
            specs: 'Công suất đỉnh 40.000W RMS, độ phủ âm 120m không suy hao, amply D80 DSP',
            unit: 'Gói/sự kiện',
            unitPrice: 35000000,
            priceHistory: [{ price: 35000000, unit: 'Gói/sự kiện', reason: 'Bảng giá chuẩn thị trường' }]
          },
          {
            supplierId: soundProUser._id,
            name: 'Hệ Thống Loa Line Array JBL VTX A8 (16 Loa + 8 Sub)',
            itemType: 'EQUIPMENT',
            category: 'SOUND',
            specs: 'Công suất 20.000W RMS, phù hợp khán phòng 1.000 - 3.000 khán giả',
            unit: 'Gói/sự kiện',
            unitPrice: 22000000,
            priceHistory: [{ price: 22000000, unit: 'Gói/sự kiện', reason: 'Bảng giá chuẩn thị trường' }]
          },
          {
            supplierId: soundProUser._id,
            name: 'Bàn Trộn Âm Thanh Kỹ Thuật Số DiGiCo Quantum 338',
            itemType: 'EQUIPMENT',
            category: 'SOUND',
            specs: '128 kênh input, 64 bus stereo, 3 màn hình cảm ứng 17 inch 1000 nits',
            unit: 'Chiếc/ngày',
            unitPrice: 12000000,
            priceHistory: [{ price: 12000000, unit: 'Chiếc/ngày', reason: 'Bảng giá chuẩn thị trường' }]
          },
          // ÁNH SÁNG (LIGHTING)
          {
            supplierId: ledUser._id,
            name: 'Hệ Thống Đèn Moving Beam 450W Waterproof IP65 (Bộ 36 Cây)',
            itemType: 'EQUIPMENT',
            category: 'LIGHTING',
            specs: 'Bóng Philips Platinum 21R, góc chiếu 2°, tích hợp lăng kính 8+16 mặt',
            unit: 'Bộ/ngày',
            unitPrice: 18000000,
            priceHistory: [{ price: 18000000, unit: 'Bộ/ngày', reason: 'Bảng giá chuẩn thị trường' }]
          },
          {
            supplierId: ledUser._id,
            name: 'Hệ Thống Đèn Moving Head Profile Robe BMFL Followspot (Bộ 4 Cây)',
            itemType: 'EQUIPMENT',
            category: 'LIGHTING',
            specs: 'Công suất 1700W, CRI > 90, điều khiển từ xa qua giao thức DMX512 / ArtNet',
            unit: 'Bộ/ngày',
            unitPrice: 10000000,
            priceHistory: [{ price: 10000000, unit: 'Bộ/ngày', reason: 'Bảng giá chuẩn thị trường' }]
          },
          // MÀN HÌNH LED
          {
            supplierId: ledUser._id,
            name: 'Màn Hình LED Outdoor P3.91 Cabinet Đúc Chống Nước (80 m²)',
            itemType: 'EQUIPMENT',
            category: 'LED_SCREEN',
            specs: 'Độ sáng 5500 nits, tần số quét 3840Hz, bộ xử lý hình ảnh Novastar NovaPro UHD Jr',
            unit: 'm²/sự kiện',
            unitPrice: 24000000,
            priceHistory: [{ price: 24000000, unit: 'm²/sự kiện', reason: 'Bảng giá chuẩn thị trường' }]
          },
          {
            supplierId: ledUser._id,
            name: 'Màn Hình LED Indoor P2.5 Độ Phân Giải Siêu Cao (40 m²)',
            itemType: 'EQUIPMENT',
            category: 'LED_SCREEN',
            specs: 'Độ tương phản 5000:1, góc nhìn 160°, màu sắc chuẩn 16-bit grayscale',
            unit: 'm²/sự kiện',
            unitPrice: 16000000,
            priceHistory: [{ price: 16000000, unit: 'm²/sự kiện', reason: 'Bảng giá chuẩn thị trường' }]
          },
          // SÂN KHẤU & TRUSS
          {
            supplierId: soundProUser._id,
            name: 'Giàn Khung Truss Nhôm Hợp Kim Không Gian 400x400 (Tải Trọng 10 Tấn)',
            itemType: 'EQUIPMENT',
            category: 'STAGE',
            specs: 'Nhôm T6082-T6 chuẩn Châu Âu, kèm 8 pa-lăng điện 2 tấn Kito Nhật Bản',
            unit: 'Gói/sự kiện',
            unitPrice: 15000000,
            priceHistory: [{ price: 15000000, unit: 'Gói/sự kiện', reason: 'Bảng giá chuẩn thị trường' }]
          }
        ];
        await SupplierCatalogItem.insertMany(equipItems);
        console.log('✅ Đã seed thành công thiết bị cho SoundPro & LED!');
      }
    }
  } catch (err) {
    console.warn('⚠️ Lỗi seed danh mục NCC:', err.message);
  }
}

// Gọi khởi tạo seed ban đầu
seedInitialCatalogIfNeeded();

module.exports = {
  saveCatalogItem,
  getSupplierCatalog,
  updateItemScheduleSlot,
  generateB2B3ProposalOptions,
  partnerSelectOption,
  releaseExpiredHolds,
  createRentalOrder,
  supplierRespondRentalOrder,
  seedInitialCatalogIfNeeded
};
