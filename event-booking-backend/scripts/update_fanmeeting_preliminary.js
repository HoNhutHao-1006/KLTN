const mongoose = require('mongoose');

async function updateProposal() {
  await mongoose.connect('mongodb://127.0.0.1:27017/eventbooking');
  const prop = await mongoose.connection.db.collection('eventproposals').findOne({ title: /Fan meeting/i });
  if (prop) {
    const preliminaryPlan = {
      concept: prop.description || 'Hồ sơ Fan meeting họp mặt 5.000 khán giả tại Khu Đô Thị Sala Park, Quận 2',
      targetDate: prop.expectedDate || '2027-01-26',
      location: prop.expectedLocation || 'Khu Đô Thị Sala - Công Viên Sala Park (Đại Lộ Mai Chí Thọ), Quận 2',
      guestCount: prop.guestCount || 5000,
      eventType: prop.eventType || 'PUBLIC',
      milestones: [
        { phase: 'T-15 Ngày', task: 'Khảo sát thực địa Khu Đô Thị Sala, đo đạc mặt bằng, kiểm tra trạm biến áp và nộp hồ sơ xin cấp phép biểu diễn.' },
        { phase: 'T-7 Ngày', task: 'Chốt layout mặt bằng chi tiết, duyệt thiết kế visual 3D sân khấu chữ T, cấu hình âm thanh Line Array & ánh sáng DMX.' },
        { phase: 'T-1 Ngày (08:00 - 22:00)', task: 'Thi công lắp dựng khung giàn Truss nhôm, sân khấu chính, màn hình LED P3 và hệ thống âm thanh biểu diễn.' },
        { phase: 'Ngày D (09:00 - 13:00)', task: 'Tổng duyệt kỹ thuật (Soundcheck / Rehearsal), căn chỉnh độ trễ âm học và khớp kịch bản visual với nghệ sĩ.' },
        { phase: 'Ngày D (16:30 - 18:30)', task: 'Mở cửa đón khách, vận hành luồng check-in mã QR tự động, hướng dẫn khán đài và bảo đảm an ninh trật tự.' },
        { phase: 'Ngày D (19:00 - 22:30)', task: 'Chương trình Fan meeting diễn chính thức theo Live Rundown kịch bản và giám sát an toàn hiện trường.' },
        { phase: 'Ngày D+1 (23:00 - 06:00)', task: 'Tháo dỡ thiết bị an toàn, vệ sinh môi trường và bàn giao hoàn trả nguyên trạng mặt bằng công viên.' }
      ],
      venueLayout: 'Mặt bằng Sala Park quy mô tiếp đón 5.000 người. Bố trí 01 Sân khấu trung tâm chữ T (16x12m), khu kỹ thuật FOH cách 25m, 04 cổng soát vé QR và 03 lối thoát hiểm khẩn cấp độc lập.',
      technicalConfig: 'Hệ thống âm thanh biểu diễn Line Array JBL VTX chuyên dụng 24 tops, 32 đèn Moving Beam 450W + Profile DMX, màn hình LED P3 36m² cabin nhôm đúc chịu gió.',
      staffingAllocation: {
        management: '01 Giám Đốc Sự Kiện (Event Director) + 02 Điều Phối Hiện Trường (Stage Manager)',
        technical: '08 Kỹ sư âm thanh, ánh sáng & visual (FOH Engineers)',
        security: '50 Nhân viên an ninh trật tự & bảo vệ hiện trường phân luồng',
        checkin: '20 Nhân sự lễ tân kiểm soát vé check-in QR',
        medical: '01 Đội y tế lưu động túc trực + 02 Nhân sự an toàn PCCC'
      },
      contingencyPlan: 'Trang bị 01 Máy phát điện dự phòng 250kVA tự động đóng ngắt ATS trong 10 giây; phương án bạt dù cơ động chống mưa cho khu kỹ thuật FOH.'
    };

    const updatedQuotationPlans = {
      ...prop.quotationPlans,
      preliminaryPlan
    };

    await mongoose.connection.db.collection('eventproposals').updateOne(
      { _id: prop._id },
      { $set: { quotationPlans: updatedQuotationPlans } }
    );
    console.log('Updated Fan meeting proposal with preliminaryPlan successfully!');
  }
  process.exit(0);
}

updateProposal().catch(err => {
  console.error(err);
  process.exit(1);
});
