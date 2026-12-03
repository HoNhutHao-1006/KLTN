import React, { useState, useEffect } from 'react';
import { fetchGraphQL } from '../../api/axiosClient';
import { 
  Calendar, Clock, MapPin, AlertTriangle, CheckCircle, XCircle, 
  UserCheck, Download, Filter, Search, ArrowLeft, RefreshCw, 
  ExternalLink, ShieldAlert, Award, FileSpreadsheet, Eye, ChevronRight
} from 'lucide-react';

export default function AttendanceTracker({ defaultStaffId = null, currentUser }) {
  const [activeView, setActiveView] = useState(defaultStaffId ? 'detail' : 'summary'); // 'summary' | 'detail'
  const [selectedStaffId, setSelectedStaffId] = useState(defaultStaffId);
  const [selectedStaffName, setSelectedStaffName] = useState('');
  
  // Filters
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('all');
  const [fromDate, setFromDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 14);
    return d.toISOString().split('T')[0];
  });
  const [toDate, setToDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [searchKeyword, setSearchKeyword] = useState('');

  // Data states
  const [summaryData, setSummaryData] = useState(null);
  const [historyData, setHistoryData] = useState(null);
  const [loading, setLoading] = useState(false);

  // Modal map state
  const [showMapModal, setShowMapModal] = useState(false);
  const [mapDetail, setMapDetail] = useState(null);

  useEffect(() => {
    loadEvents();
  }, []);

  useEffect(() => {
    if (activeView === 'summary') {
      loadSummaryData();
    } else if (activeView === 'detail' && selectedStaffId) {
      loadHistoryData(selectedStaffId);
    }
  }, [activeView, selectedStaffId, selectedEventId, fromDate, toDate]);

  const loadEvents = async () => {
    try {
      const res = await fetchGraphQL(`
        query {
          getAllEvents(page: 1, limit: 30) {
            id
            title
            date
            location
          }
        }
      `);
      if (res?.getAllEvents) {
        setEvents(res.getAllEvents);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const loadSummaryData = async () => {
    setLoading(true);
    try {
      const res = await fetchGraphQL(`
        query GetAdminSum($eventId: ID, $fromDate: String, $toDate: String) {
          getAdminTimesheetSummary(eventId: $eventId, fromDate: $fromDate, toDate: $toDate) {
            totalEmployees
            totalShifts
            overallCompletionRate
            abnormalCount
            rows {
              staffId
              staffName
              employeeCode
              department
              position
              totalShifts
              workedDays
              fullDays
              missingCheckoutDays
              lateDays
              absentDays
              abnormalLocationDays
              totalWorkHours
              completionRate
            }
          }
        }
      `, {
        eventId: selectedEventId === 'all' ? null : selectedEventId,
        fromDate,
        toDate
      });

      if (res?.getAdminTimesheetSummary) {
        setSummaryData(res.getAdminTimesheetSummary);
      }
    } catch (err) {
      console.error('Lỗi tải tổng hợp chấm công:', err);
    }
    setLoading(false);
  };

  const loadHistoryData = async (staffId) => {
    setLoading(true);
    try {
      const res = await fetchGraphQL(`
        query GetHist($staffId: ID, $eventId: ID, $fromDate: String, $toDate: String) {
          getStaffAttendanceHistory(staffId: $staffId, eventId: $eventId, fromDate: $fromDate, toDate: $toDate) {
            staffId
            staffName
            employeeCode
            department
            summary {
              totalShifts
              workedDays
              fullDays
              missingCheckoutDays
              lateDays
              absentDays
              abnormalLocationDays
              totalWorkHours
              completionRate
            }
            rows {
              date
              staffId
              staffName
              employeeCode
              department
              eventId
              eventTitle
              shiftName
              scheduledStartTime
              scheduledEndTime
              checkInTime
              checkOutTime
              totalHours
              checkInAddress
              checkOutAddress
              checkInCoords { latitude longitude }
              checkOutCoords { latitude longitude }
              isAbnormalLocation
              distanceFromVenue
              status
              statusLabel
              statusColor
            }
          }
        }
      `, {
        staffId,
        eventId: selectedEventId === 'all' ? null : selectedEventId,
        fromDate,
        toDate
      });

      if (res?.getStaffAttendanceHistory) {
        setHistoryData(res.getStaffAttendanceHistory);
        setSelectedStaffName(res.getStaffAttendanceHistory.staffName);
      }
    } catch (err) {
      console.error('Lỗi tải chi tiết lịch sử:', err);
    }
    setLoading(false);
  };

  // Export CSV Excel
  const handleExportCSV = () => {
    if (!summaryData || !summaryData.rows) return;

    let csvContent = 'data:text/csv;charset=utf-8,\uFEFF';
    csvContent += 'Mã NV,Họ Tên,Phòng Ban,Tổng Ca Phân Công,Đầy Đủ,Thiếu Check-out,Trễ Giờ,Vắng,Vị Trí Bất Thường,Tổng Giờ Làm,% Hoàn Thành\n';

    summaryData.rows.forEach(r => {
      csvContent += `"${r.employeeCode}","${r.staffName}","${r.department}",${r.totalShifts},${r.fullDays},${r.missingCheckoutDays},${r.lateDays},${r.absentDays},${r.abnormalLocationDays},${r.totalWorkHours},"${r.completionRate}%"\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Bang_Tong_Hop_Cham_Cong_${fromDate}_den_${toDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getStatusBadge = (status, label, color) => {
    switch (status) {
      case 'FULL':
        return <span className="badge success" style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#10B981', borderColor: '#10B981' }}>✅ {label}</span>;
      case 'MISSING_CHECKOUT':
        return <span className="badge error" style={{ background: 'rgba(239, 68, 68, 0.15)', color: '#EF4444', borderColor: '#EF4444' }}>⚠️ {label}</span>;
      case 'LATE':
        return <span className="badge warning" style={{ background: 'rgba(245, 158, 11, 0.15)', color: '#F59E0B', borderColor: '#F59E0B' }}>⏱️ {label}</span>;
      case 'ABSENT':
        return <span className="badge error" style={{ background: 'rgba(239, 68, 68, 0.15)', color: '#EF4444', borderColor: '#EF4444' }}>❌ {label}</span>;
      case 'ABNORMAL_LOCATION':
        return <span className="badge error" style={{ background: 'rgba(239, 68, 68, 0.2)', color: '#EF4444', borderColor: '#EF4444' }}>📍 {label}</span>;
      case 'UPCOMING':
        return <span className="badge info">📅 {label}</span>;
      default:
        return <span className="badge">{label}</span>;
    }
  };

  const filteredSummaryRows = (summaryData?.rows || []).filter(r => {
    if (!searchKeyword) return true;
    const kw = searchKeyword.toLowerCase();
    return r.staffName.toLowerCase().includes(kw) || r.employeeCode.toLowerCase().includes(kw);
  });

  return (
    <div className="curtain-reveal" style={{ paddingBottom: 60 }}>
      {/* ═══ HEADER BAR ═══ */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20, flexWrap: 'wrap', gap: 14 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {activeView === 'detail' && (
              <button 
                className="btn outline" 
                onClick={() => setActiveView('summary')}
                style={{ padding: '6px 12px', marginRight: 4 }}
                title="Quay lại bảng tổng hợp"
              >
                <ArrowLeft size={16} /> Bảng Tổng Hợp
              </button>
            )}
            <div style={{ width: 42, height: 42, borderRadius: 12, background: 'linear-gradient(135deg, var(--spotlight), var(--limelight))', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#000', boxShadow: '0 4px 14px rgba(2, 132, 199, 0.3)' }}>
              <UserCheck size={22} />
            </div>
            <div>
              <h2 className="page-title" style={{ margin: 0 }}>
                {activeView === 'summary' ? 'Bảng Theo Dõi Ngày Giờ Làm Việc & Điểm Danh Nhân Sự' : `Lịch Sử Điểm Danh Chi Tiết: ${selectedStaffName}`}
              </h2>
              <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                Tích hợp nhận diện khuôn mặt + Tọa độ GPS &amp; Reverse Geocoding • Cảnh báo vị trí bất thường (hơn 500m) &amp; Thiếu check-out.
              </div>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {activeView === 'summary' && (
            <button className="btn" onClick={handleExportCSV} style={{ padding: '8px 16px' }}>
              <Download size={16} /> Xuất Báo Cáo Excel (CSV)
            </button>
          )}
          <button className="btn outline" onClick={() => activeView === 'summary' ? loadSummaryData() : loadHistoryData(selectedStaffId)} style={{ padding: '8px 14px' }}>
            <RefreshCw size={16} /> Làm Mới
          </button>
        </div>
      </div>

      {/* ═══ FILTER BAR (DÙNG CHUNG) ═══ */}
      <div className="placard" style={{ marginBottom: 20, padding: '14px 18px', display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Filter size={16} color="var(--spotlight)" />
          <span style={{ fontSize: '0.84rem', fontWeight: 700 }}>Bộ Lọc:</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <label style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Sự kiện:</label>
          <select 
            className="form-control" 
            style={{ width: 220, padding: '6px 10px', fontSize: '0.82rem' }}
            value={selectedEventId}
            onChange={e => setSelectedEventId(e.target.value)}
          >
            <option value="all">-- Tất cả sự kiện --</option>
            {events.map(ev => (
              <option key={ev.id} value={ev.id}>{ev.title}</option>
            ))}
          </select>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <label style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Từ ngày:</label>
          <input 
            type="date" 
            className="form-control" 
            style={{ width: 140, padding: '6px 10px', fontSize: '0.82rem' }}
            value={fromDate}
            onChange={e => setFromDate(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <label style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Đến ngày:</label>
          <input 
            type="date" 
            className="form-control" 
            style={{ width: 140, padding: '6px 10px', fontSize: '0.82rem' }}
            value={toDate}
            onChange={e => setToDate(e.target.value)}
          />
        </div>

        {activeView === 'summary' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 1, minWidth: 200 }}>
            <Search size={15} color="var(--text-muted)" />
            <input 
              className="form-control" 
              placeholder="Tìm theo tên hoặc mã nhân viên..."
              value={searchKeyword}
              onChange={e => setSearchKeyword(e.target.value)}
              style={{ padding: '6px 12px', fontSize: '0.82rem' }}
            />
          </div>
        )}
      </div>

      {/* ══════════════════════════════════════════════════════════
          PHẦN 3: BẢNG TỔNG HỢP CHO ADMIN (ADMIN TIMESHEET SUMMARY)
      ══════════════════════════════════════════════════════════ */}
      {activeView === 'summary' && (
        <>
          {/* STATS TILES */}
          <div className="grid-cards" style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginBottom: 20 }}>
            <div className="placard">
              <div className="placard-phase-bar" style={{ background: 'var(--spotlight)' }} />
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.76rem', fontWeight: 600 }}>Tổng Nhân Sự Vận Hành</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--text-headline)', margin: '4px 0' }}>
                {summaryData?.totalEmployees || 0}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Được phân công ca trực</div>
            </div>

            <div className="placard">
              <div className="placard-phase-bar" style={{ background: 'var(--daylight)' }} />
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.76rem', fontWeight: 600 }}>Tổng Ca Làm Việc</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--daylight)', margin: '4px 0' }}>
                {summaryData?.totalShifts || 0}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Trong khoảng thời gian chọn</div>
            </div>

            <div className="placard">
              <div className="placard-phase-bar" style={{ background: 'var(--limelight)' }} />
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.76rem', fontWeight: 600 }}>Tỷ Lệ Hoàn Thành Ca</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--limelight)', margin: '4px 0' }}>
                {summaryData?.overallCompletionRate || 0}%
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--limelight)' }}>Đầy đủ & đúng giờ</div>
            </div>

            <div className="placard">
              <div className="placard-phase-bar" style={{ background: '#EF4444' }} />
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.76rem', fontWeight: 600 }}>Cảnh Báo Vị Trí Bất Thường</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#EF4444', margin: '4px 0' }}>
                {summaryData?.abnormalCount || 0}
              </div>
              <div style={{ fontSize: '0.75rem', color: '#EF4444' }}>Điểm danh cách sự kiện hơn 500m</div>
            </div>
          </div>

          {/* MAIN SUMMARY TABLE */}
          <div className="placard">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ margin: 0, fontSize: '1.15rem' }}>Bảng Tổng Hợp Chấm Công & Giờ Làm Việc Toàn Bộ Nhân Sự</h3>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                💡 Click vào tên nhân sự để mở trang xem lịch sử chi tiết từng ngày.
              </div>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid var(--border-default)', background: 'var(--ground)', color: 'var(--text-secondary)', fontSize: '0.82rem' }}>
                    <th style={{ padding: '12px 14px' }}>Mã NV</th>
                    <th style={{ padding: '12px 14px' }}>Họ Tên Nhân Sự</th>
                    <th style={{ padding: '12px 14px' }}>Phòng Ban</th>
                    <th style={{ padding: '12px 14px', textAlign: 'center' }}>Số Ca Làm</th>
                    <th style={{ padding: '12px 14px', textAlign: 'center', color: '#10B981' }}>Đầy Đủ</th>
                    <th style={{ padding: '12px 14px', textAlign: 'center', color: '#EF4444' }}>Thiếu Check-out</th>
                    <th style={{ padding: '12px 14px', textAlign: 'center', color: '#F59E0B' }}>Trễ Giờ</th>
                    <th style={{ padding: '12px 14px', textAlign: 'center', color: '#EF4444' }}>Vắng</th>
                    <th style={{ padding: '12px 14px', textAlign: 'center', color: '#EF4444' }}>Vị Trí Lạ</th>
                    <th style={{ padding: '12px 14px', textAlign: 'right' }}>Tổng Giờ Làm</th>
                    <th style={{ padding: '12px 14px', textAlign: 'center' }}>% Hoàn Thành</th>
                    <th style={{ padding: '12px 14px', textAlign: 'center' }}>Chi Tiết</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSummaryRows.map(row => (
                    <tr 
                      key={row.staffId} 
                      style={{ borderBottom: '1px solid var(--border-subtle)', cursor: 'pointer' }}
                      className="table-row-hover"
                      onClick={() => {
                        setSelectedStaffId(row.staffId);
                        setActiveView('detail');
                      }}
                    >
                      <td style={{ padding: '14px', fontWeight: 700, fontSize: '0.85rem' }}>
                        <span className="tag">{row.employeeCode}</span>
                      </td>
                      <td style={{ padding: '14px' }}>
                        <div style={{ fontWeight: 800, color: 'var(--spotlight)', fontSize: '0.96rem' }}>
                          {row.staffName}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{row.position}</div>
                      </td>
                      <td style={{ padding: '14px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                        {row.department}
                      </td>
                      <td style={{ padding: '14px', textAlign: 'center', fontWeight: 700 }}>
                        {row.totalShifts}
                      </td>
                      <td style={{ padding: '14px', textAlign: 'center', fontWeight: 700, color: '#10B981' }}>
                        {row.fullDays}
                      </td>
                      <td style={{ padding: '14px', textAlign: 'center', fontWeight: 700, color: row.missingCheckoutDays > 0 ? '#EF4444' : 'var(--text-muted)' }}>
                        {row.missingCheckoutDays}
                      </td>
                      <td style={{ padding: '14px', textAlign: 'center', fontWeight: 700, color: row.lateDays > 0 ? '#F59E0B' : 'var(--text-muted)' }}>
                        {row.lateDays}
                      </td>
                      <td style={{ padding: '14px', textAlign: 'center', fontWeight: 700, color: row.absentDays > 0 ? '#EF4444' : 'var(--text-muted)' }}>
                        {row.absentDays}
                      </td>
                      <td style={{ padding: '14px', textAlign: 'center', fontWeight: 700, color: row.abnormalLocationDays > 0 ? '#EF4444' : 'var(--text-muted)' }}>
                        {row.abnormalLocationDays > 0 ? `⚠️ ${row.abnormalLocationDays}` : '0'}
                      </td>
                      <td style={{ padding: '14px', textAlign: 'right', fontWeight: 700 }} className="mono-amount">
                        {row.totalWorkHours}h
                      </td>
                      <td style={{ padding: '14px', textAlign: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'center' }}>
                          <span style={{ fontWeight: 800, fontSize: '0.88rem', color: row.completionRate >= 85 ? '#10B981' : row.completionRate >= 70 ? '#F59E0B' : '#EF4444' }}>
                            {row.completionRate}%
                          </span>
                        </div>
                      </td>
                      <td style={{ padding: '14px', textAlign: 'center' }}>
                        <button 
                          className="btn outline" 
                          style={{ padding: '5px 10px', fontSize: '0.78rem' }}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedStaffId(row.staffId);
                            setActiveView('detail');
                          }}
                        >
                          <Eye size={13} /> Xem
                        </button>
                      </td>
                    </tr>
                  ))}

                  {filteredSummaryRows.length === 0 && !loading && (
                    <tr>
                      <td colSpan={12} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>
                        Không tìm thấy nhân sự phù hợp với bộ lọc hiện tại.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* ══════════════════════════════════════════════════════════
          PHẦN 2: TRANG LỊCH SỬ ĐIỂM DANH CHO TỪNG NHÂN SỰ
      ══════════════════════════════════════════════════════════ */}
      {activeView === 'detail' && (
        <>
          {/* STAFF PROFILE BANNER */}
          {historyData && (
            <div className="placard" style={{ marginBottom: 20, background: 'linear-gradient(135deg, rgba(2, 132, 199, 0.05), rgba(16, 185, 129, 0.05))', border: '1px solid var(--border-default)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-headline)' }}>
                      {historyData.staffName}
                    </span>
                    <span className="tag tag-info">{historyData.employeeCode}</span>
                    <span className="tag">{historyData.department}</span>
                  </div>
                  <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                    Dữ liệu chấm công từ <strong>{fromDate}</strong> đến <strong>{toDate}</strong> • Tính toán tự động theo ca trực phân công.
                  </div>
                </div>

                {/* Individual Summary Metrics */}
                <div style={{ display: 'flex', gap: 16, background: 'var(--ground)', padding: '10px 18px', borderRadius: 10 }}>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Tổng ca</div>
                    <div style={{ fontWeight: 800, fontSize: '1.1rem' }}>{historyData.summary?.totalShifts || 0}</div>
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '0.7rem', color: '#10B981' }}>Đầy đủ</div>
                    <div style={{ fontWeight: 800, fontSize: '1.1rem', color: '#10B981' }}>{historyData.summary?.fullDays || 0}</div>
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '0.7rem', color: '#EF4444' }}>Thiếu C/O</div>
                    <div style={{ fontWeight: 800, fontSize: '1.1rem', color: '#EF4444' }}>{historyData.summary?.missingCheckoutDays || 0}</div>
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '0.7rem', color: '#F59E0B' }}>Trễ giờ</div>
                    <div style={{ fontWeight: 800, fontSize: '1.1rem', color: '#F59E0B' }}>{historyData.summary?.lateDays || 0}</div>
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '0.7rem', color: '#EF4444' }}>Vắng</div>
                    <div style={{ fontWeight: 800, fontSize: '1.1rem', color: '#EF4444' }}>{historyData.summary?.absentDays || 0}</div>
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '0.7rem', color: 'var(--spotlight)' }}>Tổng giờ làm</div>
                    <div style={{ fontWeight: 800, fontSize: '1.1rem', color: 'var(--spotlight)' }} className="mono-amount">{historyData.summary?.totalWorkHours || 0}h</div>
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '0.7rem', color: 'var(--limelight)' }}>% Hoàn thành</div>
                    <div style={{ fontWeight: 800, fontSize: '1.1rem', color: 'var(--limelight)' }}>{historyData.summary?.completionRate || 0}%</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* DAILY ATTENDANCE MATRIX TABLE */}
          <div className="placard">
            <h3 style={{ margin: '0 0 16px', fontSize: '1.15rem' }}>
              📅 Nhật Ký Điểm Danh Theo Từng Ngày (Daily Attendance & Location Log)
            </h3>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid var(--border-default)', background: 'var(--ground)', color: 'var(--text-secondary)', fontSize: '0.82rem' }}>
                    <th style={{ padding: '12px 14px' }}>Ngày</th>
                    <th style={{ padding: '12px 14px' }}>Sự Kiện & Ca Làm Việc</th>
                    <th style={{ padding: '12px 14px' }}>Giờ Check-in</th>
                    <th style={{ padding: '12px 14px' }}>Giờ Check-out</th>
                    <th style={{ padding: '12px 14px', textAlign: 'center' }}>Tổng Giờ Làm</th>
                    <th style={{ padding: '12px 14px' }}>Vị Trí Điểm Danh Lúc Chụp Ảnh</th>
                    <th style={{ padding: '12px 14px', textAlign: 'center' }}>Trạng Thái</th>
                  </tr>
                </thead>
                <tbody>
                  {(historyData?.rows || []).map((row, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                      {/* Ngày */}
                      <td style={{ padding: '14px', fontWeight: 700, fontSize: '0.88rem' }}>
                        {new Date(row.date).toLocaleDateString('vi-VN', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' })}
                      </td>

                      {/* Sự kiện & Ca */}
                      <td style={{ padding: '14px' }}>
                        <div style={{ fontWeight: 700, color: 'var(--text-headline)', fontSize: '0.9rem' }}>
                          {row.eventTitle}
                        </div>
                        <div style={{ fontSize: '0.76rem', color: 'var(--spotlight)', marginTop: 2 }}>
                          {row.shiftName} ({row.scheduledStartTime} - {row.scheduledEndTime})
                        </div>
                      </td>

                      {/* Giờ Check-in */}
                      <td style={{ padding: '14px' }}>
                        {row.checkInTime ? (
                          <div style={{ fontWeight: 700, color: 'var(--limelight)', fontSize: '0.95rem' }} className="mono-amount">
                            {row.checkInTime}
                          </div>
                        ) : (
                          <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>—</span>
                        )}
                      </td>

                      {/* Giờ Check-out */}
                      <td style={{ padding: '14px' }}>
                        {row.checkOutTime ? (
                          <div style={{ fontWeight: 700, color: 'var(--daylight)', fontSize: '0.95rem' }} className="mono-amount">
                            {row.checkOutTime}
                          </div>
                        ) : (
                          <span style={{ color: row.checkInTime ? '#EF4444' : 'var(--text-muted)', fontSize: '0.85rem', fontWeight: row.checkInTime ? 700 : 400 }}>
                            {row.checkInTime ? '⚠️ Chưa check-out' : '—'}
                          </span>
                        )}
                      </td>

                      {/* Tổng Giờ Làm */}
                      <td style={{ padding: '14px', textAlign: 'center', fontWeight: 800 }} className="mono-amount">
                        {row.totalHours > 0 ? `${row.totalHours}h` : '0h'}
                      </td>

                      {/* Vị trí điểm danh */}
                      <td style={{ padding: '14px', maxWidth: 300 }}>
                        {row.checkInAddress ? (
                          <div>
                            <div style={{ fontSize: '0.82rem', color: 'var(--text-headline)', lineHeight: 1.4, display: 'flex', alignItems: 'flex-start', gap: 6 }}>
                              <MapPin size={14} color={row.isAbnormalLocation ? '#EF4444' : 'var(--spotlight)'} style={{ flexShrink: 0, marginTop: 2 }} />
                              <span>{row.checkInAddress}</span>
                            </div>

                            {row.isAbnormalLocation && (
                              <div style={{ fontSize: '0.75rem', color: '#EF4444', fontWeight: 700, marginTop: 4, display: 'flex', alignItems: 'center', gap: 4 }}>
                                <AlertTriangle size={13} /> Cách sự kiện {row.distanceFromVenue}m (Lệch &gt;500m)
                              </div>
                            )}

                            <button 
                              className="btn outline"
                              style={{ padding: '3px 8px', fontSize: '0.72rem', marginTop: 6 }}
                              onClick={() => {
                                setMapDetail(row);
                                setShowMapModal(true);
                              }}
                            >
                              📍 Xem Chi Tiết Tọa Độ & Bản Đồ
                            </button>
                          </div>
                        ) : (
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                            Không có dữ liệu vị trí
                          </span>
                        )}
                      </td>

                      {/* Trạng Thái */}
                      <td style={{ padding: '14px', textAlign: 'center' }}>
                        {getStatusBadge(row.status, row.statusLabel, row.statusColor)}
                      </td>
                    </tr>
                  ))}

                  {(!historyData?.rows || historyData.rows.length === 0) && !loading && (
                    <tr>
                      <td colSpan={7} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>
                        Không có dữ liệu ca làm việc hoặc điểm danh nào trong khoảng thời gian này.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* ══════════════════════════════════════════════════════════
          MODAL XEM CHI TIẾT VỊ TRÍ & BẢN ĐỒ (GEO-LOCATION MODAL)
      ══════════════════════════════════════════════════════════ */}
      {showMapModal && mapDetail && (
        <div className="modal-overlay" onClick={() => setShowMapModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 540 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ margin: 0, fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: 8, color: 'var(--spotlight)' }}>
                <MapPin size={22} /> Chi Tiết Vị Trí Điểm Danh GPS
              </h3>
              <button className="btn outline" onClick={() => setShowMapModal(false)} style={{ padding: '4px 8px' }}>✕</button>
            </div>

            <div style={{ background: 'var(--ground)', padding: 14, borderRadius: 8, marginBottom: 16 }}>
              <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{mapDetail.staffName} • {mapDetail.eventTitle}</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 2 }}>
                Ngày: {mapDetail.date} • Ca: {mapDetail.shiftName}
              </div>
            </div>

            {/* Abnormal Alert if any */}
            {mapDetail.isAbnormalLocation && (
              <div style={{ padding: '12px 14px', borderRadius: 8, background: 'rgba(239, 68, 68, 0.15)', border: '1px solid rgba(239, 68, 68, 0.4)', color: '#EF4444', marginBottom: 16, fontSize: '0.86rem', display: 'flex', alignItems: 'center', gap: 10 }}>
                <ShieldAlert size={24} style={{ flexShrink: 0 }} />
                <div>
                  <strong>CẢNH BÁO VỊ TRÍ BẤT THƯỜNG:</strong><br />
                  Tọa độ điểm danh cách địa điểm sự kiện <strong>{mapDetail.distanceFromVenue}m</strong> (Quy định cho phép: tối đa 500m). Nghi ngờ điểm danh hộ từ xa!
                </div>
              </div>
            )}

            {/* Coordinates and Address Info */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 18 }}>
              <div>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Địa chỉ Check-in:</span>
                <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-headline)', marginTop: 2 }}>
                  {mapDetail.checkInAddress || 'Không có dữ liệu'}
                </div>
              </div>

              {mapDetail.checkInCoords && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, background: 'var(--panel)', padding: 10, borderRadius: 6 }}>
                  <div>
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Vĩ độ (Latitude):</span>
                    <div className="mono-amount" style={{ fontWeight: 700 }}>{mapDetail.checkInCoords.latitude}</div>
                  </div>
                  <div>
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Kinh độ (Longitude):</span>
                    <div className="mono-amount" style={{ fontWeight: 700 }}>{mapDetail.checkInCoords.longitude}</div>
                  </div>
                </div>
              )}

              {mapDetail.checkOutAddress && (
                <div>
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Địa chỉ Check-out:</span>
                  <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-headline)', marginTop: 2 }}>
                    {mapDetail.checkOutAddress}
                  </div>
                </div>
              )}
            </div>

            {/* Visual Mini Map / External link */}
            {mapDetail.checkInCoords ? (
              <div style={{ marginBottom: 16 }}>
                <div style={{ height: 180, borderRadius: 8, overflow: 'hidden', border: '1px solid var(--border-subtle)', position: 'relative' }}>
                  <iframe 
                    title="OpenStreetMap"
                    width="100%" 
                    height="100%" 
                    frameBorder="0" 
                    scrolling="no" 
                    marginHeight="0" 
                    marginWidth="0" 
                    src={`https://www.openstreetmap.org/export/embed.html?bbox=${mapDetail.checkInCoords.longitude - 0.008}%2C${mapDetail.checkInCoords.latitude - 0.008}%2C${mapDetail.checkInCoords.longitude + 0.008}%2C${mapDetail.checkInCoords.latitude + 0.008}&layer=mapnik&marker=${mapDetail.checkInCoords.latitude}%2C${mapDetail.checkInCoords.longitude}`}
                    style={{ border: 0 }}
                  />
                </div>
                <div style={{ textAlign: 'right', marginTop: 6 }}>
                  <a 
                    href={`https://www.google.com/maps?q=${mapDetail.checkInCoords.latitude},${mapDetail.checkInCoords.longitude}`}
                    target="_blank" 
                    rel="noreferrer"
                    style={{ fontSize: '0.8rem', color: 'var(--spotlight)', display: 'inline-flex', alignItems: 'center', gap: 4, textDecoration: 'none' }}
                  >
                    Mở Google Maps vệ tinh <ExternalLink size={12} />
                  </a>
                </div>
              </div>
            ) : (
              <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-muted)', background: 'var(--ground)', borderRadius: 8, marginBottom: 16 }}>
                Không có dữ liệu tọa độ GPS cho bản ghi này (nhân viên không cấp quyền GPS lúc điểm danh).
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button className="btn" onClick={() => setShowMapModal(false)}>Đóng</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
