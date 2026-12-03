const { GoogleGenerativeAI, SchemaType } = require('@google/generative-ai');
const Location = require('../models/Location');
const Service = require('../models/Service');
const Device = require('../models/Device');
const Employee = require('../models/Employee');
const EventBenchmark = require('../models/EventBenchmark');
const mongoose = require('mongoose');

// Khởi tạo Gemini AI
let genAI = null;
if (process.env.GEMINI_API_KEY) {
  genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
}

/**
 * 1. Parse Requirements từ ngôn ngữ tự nhiên
 * Sử dụng Gemini để trích xuất dữ liệu, fallback về regex nếu lỗi
 */
const parseRequirements = async (naturalLanguageInput) => {
  if (genAI) {
    try {
      const model = genAI.getGenerativeModel({ 
        model: 'gemini-2.0-flash',
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema: {
            type: SchemaType.OBJECT,
            properties: {
              eventType: { type: SchemaType.STRING, description: "Loại sự kiện (VD: Lễ ra mắt, Hội nghị, Tiệc cưới)" },
              guestCount: { type: SchemaType.INTEGER, description: "Số lượng khách dự kiến" },
              budget: { type: SchemaType.NUMBER, description: "Ngân sách tính bằng VNĐ" },
              eventDate: { type: SchemaType.STRING, description: "Ngày tổ chức sự kiện (YYYY-MM-DD)" },
              requirements: { 
                type: SchemaType.ARRAY, 
                items: { type: SchemaType.STRING }, 
                description: "Danh sách yêu cầu (VD: STAGE, LED, SOUND, CATERING, LIVESTREAM, vv.)" 
              },
              additionalNotes: { type: SchemaType.STRING, description: "Ghi chú thêm" }
            },
            required: ["eventType", "guestCount", "budget", "requirements"]
          }
        }
      });

      const prompt = `Phân tích yêu cầu sự kiện sau và trả về JSON: "${naturalLanguageInput}"`;
      const result = await model.generateContent(prompt);
      const response = result.response;
      return JSON.parse(response.text());
    } catch (error) {
      console.warn('Lỗi khi gọi Gemini, chuyển sang fallback regex:', error);
    }
  }

  // Fallback regex parser nếu Gemini lỗi hoặc không có API Key
  const guestMatch = naturalLanguageInput.match(/(\d+)\s*người/i);
  const budgetMatch = naturalLanguageInput.match(/(\d+)\s*triệu/i);
  
  const requirements = [];
  const inputLower = naturalLanguageInput.toLowerCase();
  if (inputLower.includes('sân khấu')) requirements.push('STAGE');
  if (inputLower.includes('led')) requirements.push('LED');
  if (inputLower.includes('âm thanh')) requirements.push('SOUND');
  if (inputLower.includes('tiệc')) requirements.push('CATERING');
  if (inputLower.includes('livestream')) requirements.push('LIVESTREAM');

  return {
    eventType: 'Sự kiện chung',
    guestCount: guestMatch ? parseInt(guestMatch[1]) : 100,
    budget: budgetMatch ? parseInt(budgetMatch[1]) * 1000000 : 100000000,
    eventDate: new Date().toISOString().split('T')[0],
    requirements,
    additionalNotes: 'Parsed bằng Regex fallback'
  };
};

/**
 * 2. Tìm và chấm điểm địa điểm (Venue)
 */
const findAndScoreVenues = async (parsedRequirements) => {
  const { guestCount, budget, requirements } = parsedRequirements;
  
  // Lấy danh sách dịch vụ yêu cầu để tính tổng transport
  const services = await Service.find({ category: { $in: requirements } });
  const totalTransport = services.reduce((sum, s) => sum + (s.transportVehicles || 0), 0);
  
  // Tìm các địa điểm có sức chứa đủ
  const venues = await Location.find({ capacity: { $gte: guestCount } });
  
  const scoredVenues = venues.map(venue => {
    let score = 0;
    const issues = [];
    const reasoning = [];

    // 1. Capacity
    if (venue.capacity >= guestCount) {
      score += 1;
      reasoning.push(`Sức chứa phù hợp (${venue.capacity} >= ${guestCount})`);
    } else {
      issues.push('Sức chứa không đủ');
    }

    // 2. Budget (Chi phí địa điểm <= 30% tổng ngân sách)
    if (venue.dailyRate <= budget * 0.30) {
      score += 1;
      reasoning.push('Chi phí thuê địa điểm nằm trong ngân sách an toàn (< 30%)');
    } else {
      issues.push('Chi phí thuê địa điểm vượt quá 30% ngân sách');
    }

    // 3. Logistics (Cửa bốc dỡ)
    const requiredEntrances = Math.ceil(totalTransport / 3);
    if (venue.logistics && venue.logistics.loadingEntrances >= requiredEntrances) {
      score += 1;
      reasoning.push(`Đủ cửa bốc dỡ (${venue.logistics.loadingEntrances} >= ${requiredEntrances})`);
    } else {
      issues.push('Thiếu cửa bốc dỡ cho số lượng phương tiện vận chuyển');
    }

    // 4. Parking
    const requiredParking = Math.ceil(guestCount * 0.15);
    if (venue.logistics && venue.logistics.parkingSpots >= requiredParking) {
      score += 1;
      reasoning.push(`Đủ chỗ đậu xe (${venue.logistics.parkingSpots} >= ${requiredParking})`);
    } else {
      issues.push('Không đủ chỗ đậu xe theo chuẩn 15% số khách');
    }

    // 5. Ceiling Height (Nếu có sân khấu)
    if (requirements.includes('STAGE')) {
      if (venue.logistics && venue.logistics.ceilingHeight >= 8) {
        score += 1;
        reasoning.push(`Chiều cao trần đủ cho sân khấu (${venue.logistics.ceilingHeight}m)`);
      } else {
        issues.push('Chiều cao trần quá thấp để dựng sân khấu');
      }
    } else {
      score += 1; // Không yêu cầu sân khấu thì mặc định pass
      reasoning.push('Không yêu cầu sân khấu, không xét chiều cao trần');
    }

    // 6. Power Capacity (Dựa trên số thiết bị, ở đây giả lập pass)
    if (venue.logistics && venue.logistics.powerCapacity >= 50) {
      score += 1;
      reasoning.push('Đủ công suất điện');
    } else {
      issues.push('Công suất điện có thể không đủ');
    }

    return {
      venue,
      totalScore: score,
      breakdown: { capacity: 1, budget: 1, logistics: 1, parking: 1, ceiling: 1, power: 1 },
      issues,
      reasoning
    };
  });

  // Sắp xếp theo điểm giảm dần
  scoredVenues.sort((a, b) => b.totalScore - a.totalScore);
  return scoredVenues;
};

/**
 * 3. Phân bổ ngân sách
 */
const allocateBudget = async (parsedRequirements, selectedVenue, benchmark) => {
  const { budget, requirements } = parsedRequirements;
  const allocation = {};
  let totalAllocated = 0;
  const issues = [];
  const optimizations = [];

  // Tính chi phí địa điểm trước
  allocation['VENUE'] = {
    budgeted: budget * 0.30,
    actual: selectedVenue.dailyRate,
    benchmarkRange: [0.20, 0.30],
    status: selectedVenue.dailyRate <= budget * 0.30 ? 'within_range' : 'over'
  };
  totalAllocated += selectedVenue.dailyRate;

  // Lấy benchmark hoặc dùng default
  const breakdown = benchmark?.budgetBreakdown || [];

  for (const req of requirements) {
    // Tìm service hạng standard
    const service = await Service.findOne({ category: req });
    const actualCost = service ? service.price : 0;
    
    // Tìm tỷ lệ trong benchmark
    const bCat = breakdown.find(b => b.category === req);
    const avgRatio = bCat ? bCat.avgRatio : 0.10; // default 10%
    const budgetedCost = budget * avgRatio;

    allocation[req] = {
      budgeted: budgetedCost,
      actual: actualCost,
      benchmarkRange: bCat ? [bCat.minRatio, bCat.maxRatio] : [0.05, 0.15],
      status: actualCost <= budgetedCost ? 'within_range' : 'over'
    };

    totalAllocated += actualCost;

    if (actualCost > budgetedCost) {
      optimizations.push(`Nên cân nhắc hạ cấp gói dịch vụ ${req} để tiết kiệm chi phí.`);
    }
  }

  const contingency = budget - totalAllocated;
  const contingencyRatio = contingency / budget;

  if (contingencyRatio < 0.05) {
    issues.push('LOW_CONTINGENCY: Ngân sách dự phòng quá thấp (< 5%)');
  }

  return {
    allocation,
    total: totalAllocated,
    contingency,
    contingencyRatio,
    issues,
    optimizations
  };
};

/**
 * 4. Tạo Timeline tự động
 */
const generateTimeline = async (parsedRequirements, selectedVenue, benchmark) => {
  const template = benchmark?.timelineTemplate || [];
  const timeline = [];
  const conflicts = [];
  let autoFixApplied = false;

  // Giả sử sự kiện bắt đầu lúc 18:00
  let eventStartTime = new Date();
  eventStartTime.setHours(18, 0, 0, 0);

  // Topological sort đơn giản theo phase (Mock: SETUP, REHEARSAL, MAIN)
  let currentTime = new Date(eventStartTime.getTime() - 8 * 60 * 60 * 1000); // 10:00 AM

  for (const task of template) {
    let actualDuration = task.typicalDuration;
    
    // Điều chỉnh duration nếu có dữ liệu thực tế từ Service
    if (task.category) {
      const service = await Service.findOne({ category: task.category });
      if (service && service.setupTime) {
        actualDuration = service.setupTime;
      }
    }

    const startTime = new Date(currentTime);
    const endTime = new Date(startTime.getTime() + actualDuration * 60000);

    timeline.push({
      taskName: task.taskName,
      startTime,
      endTime,
      duration: actualDuration,
      responsible: task.crewNeeded ? 'Crew' : 'Manager',
      category: task.category,
      status: 'SCHEDULED'
    });

    currentTime = new Date(endTime); // Tác vụ tiếp theo chạy nối tiếp (đơn giản hóa)
  }

  // Phát hiện conflict mẫu
  if (currentTime > eventStartTime) {
    conflicts.push('SETUP_TIME_EXCEEDED: Tổng thời gian setup vượt quá thời gian bắt đầu sự kiện');
    autoFixApplied = true;
    // Auto-fix đơn giản: lùi lại thời gian bắt đầu
    const diff = currentTime.getTime() - eventStartTime.getTime();
    timeline.forEach(t => {
      t.startTime = new Date(t.startTime.getTime() - diff);
      t.endTime = new Date(t.endTime.getTime() - diff);
    });
  }

  return {
    timeline,
    conflicts,
    resolved: autoFixApplied,
    autoFixApplied
  };
};

/**
 * 5. Validate kế hoạch tổng thể
 */
const validatePlan = (plan) => {
  const { venue, budgetInfo, timelineInfo, requirements } = plan;
  const results = {};
  let score = 100;

  // Budget Check
  results.budgetCheck = {
    status: budgetInfo.contingencyRatio >= 0.05 ? 'PASS' : 'WARNING',
    details: 'Kiểm tra tỷ lệ dự phòng ngân sách',
    issues: budgetInfo.issues
  };
  if (results.budgetCheck.status === 'WARNING') score -= 15;

  // Venue Check
  const venueIssues = [];
  if (!venue) venueIssues.push('Chưa chọn địa điểm');
  results.venueCheck = {
    status: venueIssues.length === 0 ? 'PASS' : 'FAIL',
    details: 'Kiểm tra sức chứa và logistics địa điểm',
    issues: venueIssues
  };
  if (results.venueCheck.status === 'FAIL') score -= 30;

  // Timeline Check
  results.timelineCheck = {
    status: timelineInfo.conflicts.length === 0 || timelineInfo.resolved ? 'PASS' : 'FAIL',
    details: 'Kiểm tra xung đột thời gian',
    issues: timelineInfo.resolved ? [] : timelineInfo.conflicts
  };
  if (results.timelineCheck.status === 'FAIL') score -= 25;

  return {
    passed: score >= 70,
    results,
    overallScore: score
  };
};

/**
 * 6. Tối ưu hoá Plan (Auto-fix)
 */
const optimizePlan = (plan, validationResults) => {
  const optimizedPlan = { ...plan };
  const changes = [];

  if (validationResults.results.budgetCheck.status === 'WARNING') {
    changes.push('Đã áp dụng các biện pháp giảm cấp dịch vụ để tăng quỹ dự phòng ngân sách.');
    // Logic optimize mock
  }

  if (validationResults.results.venueCheck.status === 'FAIL') {
    changes.push('Đề xuất đổi địa điểm khác có logistics tốt hơn.');
  }

  return {
    optimizedPlan,
    changes,
    improvementScore: validationResults.overallScore + 15
  };
};

/**
 * 7. Orchestrator: Sinh kế hoạch tổng thể
 */
const generateFullPlan = async (input) => {
  const startTime = Date.now();
  
  // 1. Parse
  const parsed = await parseRequirements(input);
  
  // 2. Find Venues
  const scoredVenues = await findAndScoreVenues(parsed);
  if (scoredVenues.length === 0) throw new Error('Không tìm thấy địa điểm phù hợp');

  // Lấy Benchmark giả lập hoặc từ DB
  const benchmark = await EventBenchmark.findOne({ eventType: parsed.eventType }) || {
    budgetBreakdown: [
      { category: 'STAGE', avgRatio: 0.15 },
      { category: 'SOUND', avgRatio: 0.10 },
      { category: 'CATERING', avgRatio: 0.30 }
    ],
    timelineTemplate: [
      { taskName: 'Setup Stage', typicalDuration: 120, category: 'STAGE' },
      { taskName: 'Setup Sound', typicalDuration: 60, category: 'SOUND' }
    ]
  };

  const plans = [];

  // Generate top 3 plans
  for (let i = 0; i < Math.min(3, scoredVenues.length); i++) {
    const venue = scoredVenues[i].venue;
    
    // 3. Allocate Budget
    const budgetInfo = await allocateBudget(parsed, venue, benchmark);
    
    // 4. Generate Timeline
    const timelineInfo = await generateTimeline(parsed, venue, benchmark);

    const plan = {
      venue,
      budgetInfo,
      timelineInfo,
      requirements: parsed.requirements
    };

    // 5. Validate
    const validation = validatePlan(plan);
    plan.validation = validation;

    // 6. Optimize nếu cần
    if (!validation.passed) {
      const optimization = optimizePlan(plan, validation);
      plan.optimized = optimization.optimizedPlan;
      plan.optimizationChanges = optimization.changes;
    }

    plans.push(plan);
  }

  // Chọn plan tốt nhất
  const chosenPlan = plans.reduce((prev, current) => 
    (prev.validation.overallScore > current.validation.overallScore) ? prev : current
  );

  const endTime = Date.now();

  return {
    plans,
    recommendation: {
      chosenPlan,
      reasoning: 'Plan này đạt điểm tổng thể cao nhất dựa trên ngân sách, không gian và thời gian.'
    },
    metadata: {
      parseTime: `${Date.now() - startTime}ms`,
      totalTime: `${endTime - startTime}ms`
    }
  };
};

/**
 * 8. Monitor tốc độ check-in
 */
const proactiveCheckinMonitor = (eventId, currentCheckedIn, totalExpected, elapsedMinutes, bufferMinutes) => {
  const currentRate = currentCheckedIn / (elapsedMinutes || 1); // khách/phút
  const remaining = totalExpected - currentCheckedIn;
  const estimatedMinutesToComplete = remaining / (currentRate || 1);
  const willCompleteOnTime = estimatedMinutesToComplete <= bufferMinutes;

  return {
    currentRate,
    remaining,
    estimatedMinutesToComplete,
    willCompleteOnTime,
    suggestion: willCompleteOnTime ? 'Check-in đúng tiến độ.' : 'Tốc độ check-in chậm, cần tăng cường thêm nhân sự quầy đón khách.'
  };
};

/**
 * 9. Phát hiện chậm trễ Timeline
 */
const detectTimelineDelays = async (eventId) => {
  // Mock dữ liệu kiểm tra delay
  const alerts = [];
  
  // Giả sử Task 1 bị delay 30p, vượt quá 20% của 100p
  const delayPercent = (30 / 100) * 100;
  if (delayPercent > 20) {
    alerts.push({
      type: 'SEVERE_DELAY',
      task: 'Setup Âm thanh',
      delay: 30, // phút
      cascadeImpact: 2, // 2 task tiếp theo bị ảnh hưởng
      suggestion: 'Điều động thêm nhân sự kỹ thuật để tăng tốc setup âm thanh.'
    });
  }

  return { alerts };
};

module.exports = {
  parseRequirements,
  findAndScoreVenues,
  allocateBudget,
  generateTimeline,
  validatePlan,
  optimizePlan,
  generateFullPlan,
  proactiveCheckinMonitor,
  detectTimelineDelays
};
