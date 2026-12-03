import React, { useState, useEffect } from 'react';
import { fetchGraphQL } from '../../api/axiosClient';
import { 
  Clock, CheckSquare, Play, FastForward, AlertTriangle, Sparkles, 
  ShieldCheck, Volume2, Sun, Tv, Mic, CheckCircle, RefreshCw, 
  Plus, Building, UserCheck, CheckCheck, Lock, Unlock, Flame
} from 'lucide-react';

export default function LiveRundownAndChecklist({ currentUser }) {
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [activeTab, setActiveTab] = useState('rundown'); // 'rundown' or 'checklist'
  const [rundown, setRundown] = useState(null);
  const [checklist, setChecklist] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activePhase, setActivePhase] = useState('ALL');
  const [activeDept, setActiveDept] = useState('ALL');
  
  // Stopwatch for active cue
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);

  useEffect(() => {
    loadEvents();
  }, []);

  useEffect(() => {
    if (selectedEventId) {
      loadRundownAndChecklist(selectedEventId);
    }
  }, [selectedEventId]);

  useEffect(() => {
    let interval = null;
    if (isTimerRunning) {
      interval = setInterval(() => {
        setTimerSeconds(s => s + 1);
      }, 1000);
    } else {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [isTimerRunning]);

  const loadEvents = async () => {
    try {
      const res = await fetchGraphQL(`query {
        getAllEvents { id title date location eventType status }
      }`);
      const list = (res.getAllEvents || []).filter(e => e.eventType === 'PRIVATE' || e.status === 'Approved');
      setEvents(list.length > 0 ? list : res.getAllEvents || []);
      if (list.length > 0) setSelectedEventId(list[0].id);
      else if (res.getAllEvents?.length > 0) setSelectedEventId(res.getAllEvents[0].id);
    } catch (e) {
      console.error(e);
    }
  };

  const loadRundownAndChecklist = async (eventId) => {
    setLoading(true);
    try {
      const [rRes, cRes] = await Promise.all([
        fetchGraphQL(`query {
          getLiveRundown(eventId: "${eventId}") {
            id eventId cues {
              order startTime durationMinutes activityTitle phase picName
              audioCue lightingCue screenCue status actualStartTime notes
            }
          }
        }`),
        fetchGraphQL(`query {
          getOperationalChecklist(eventId: "${eventId}") {
            id eventId isDoorOpenApproved approvedBy items {
              id phase department taskTitle assigneeName isDone isCritical checkedAt
            }
          }
        }`)
      ]);

      if (rRes.getLiveRundown) {
        setRundown(rRes.getLiveRundown);
        // Check if there is an in-progress cue to run timer
        const currentRunning = (rRes.getLiveRundown.cues || []).find(c => c.status === 'IN_PROGRESS');
        if (currentRunning) {
          setIsTimerRunning(true);
        }
      }

      if (cRes.getOperationalChecklist) {
        setChecklist(cRes.getOperationalChecklist);
      }
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  const handleStartCue = async (cueOrder) => {
    try {
      const nowTime = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
      const updatedCues = (rundown.cues || []).map(c => {
        if (c.order === cueOrder) {
          return { ...c, status: 'IN_PROGRESS', actualStartTime: nowTime };
        }
        if (c.status === 'IN_PROGRESS') {
          return { ...c, status: 'DONE' };
        }
        return c;
      });

      setRundown({ ...rundown, cues: updatedCues });
      setTimerSeconds(0);
      setIsTimerRunning(true);

      await fetchGraphQL(`mutation {
        updateLiveRundownCue(eventId: "${selectedEventId}", cueOrder: ${cueOrder}, status: "IN_PROGRESS", actualStartTime: "${nowTime}") {
          id
        }
      }`);
    } catch (e) {
      alert('❌ Lỗi cập nhật phân đoạn: ' + e.message);
    }
  };

  const handleFinishCue = async (cueOrder) => {
    try {
      const cueIndex = (rundown.cues || []).findIndex(c => c.order === cueOrder);
      const updatedCues = [...rundown.cues];
      updatedCues[cueIndex].status = 'DONE';
      
      // Auto advance to next if available
      if (cueIndex + 1 < updatedCues.length) {
        const nowTime = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
        updatedCues[cueIndex + 1].status = 'IN_PROGRESS';
        updatedCues[cueIndex + 1].actualStartTime = nowTime;
        setTimerSeconds(0);
      } else {
        setIsTimerRunning(false);
      }

      setRundown({ ...rundown, cues: updatedCues });

      const cleanJson = JSON.stringify(updatedCues).replace(/"/g, '\\"');
      await fetchGraphQL(`mutation {
        saveLiveRundown(eventId: "${selectedEventId}", cuesJson: "${cleanJson}") {
          id
        }
      }`);
    } catch (e) {
      alert('❌ Lỗi chuyển tiếp phân đoạn: ' + e.message);
    }
  };

  const handleToggleChecklist = async (phase, taskTitle, currentDone) => {
    try {
      const updatedItems = (checklist.items || []).map(item => {
        if (item.phase === phase && item.taskTitle === taskTitle) {
          return { ...item, isDone: !currentDone, checkedAt: !currentDone ? new Date().toISOString() : null };
        }
        return item;
      });

      setChecklist({ ...checklist, items: updatedItems });

      await fetchGraphQL(`mutation {
        toggleChecklistItem(eventId: "${selectedEventId}", phase: "${phase}", taskTitle: "${taskTitle.replace(/"/g, '\\"')}", isDone: ${!currentDone}) {
          id
        }
      }`);
    } catch (e) {
      alert('❌ Lỗi cập nhật checklist: ' + e.message);
    }
  };

  const handleApproveDoorOpen = async () => {
    try {
      const res = await fetchGraphQL(`mutation {
        approveDoorOpen(eventId: "${selectedEventId}", approvedBy: "${currentUser?.fullname || 'Chỉ Huy Trưởng Hiện Trường'}") {
          id isDoorOpenApproved approvedBy
        }
      }`);
      if (res.approveDoorOpen) {
        setChecklist({ ...checklist, isDoorOpenApproved: true, approvedBy: res.approveDoorOpen.approvedBy });
        alert('🎉 ĐÃ CẤP LỆNH MỞ CỔNG ĐÓN KHÁCH THÀNH CÔNG!\n\nTất cả quầy Check-in QR & Lễ tân sảnh đã nhận được tín hiệu sẵn sàng.');
      }
    } catch (e) {
      alert('❌ Lỗi duyệt mở cổng: ' + e.message);
    }
  };

  const handleAIAutoGenerate = async () => {
    setLoading(true);
    try {
      await fetchGraphQL(`mutation {
        generateAIRundownAndChecklist(eventId: "${selectedEventId}", eventType: "PRIVATE", guestCount: 150)
      }`);
      await loadRundownAndChecklist(selectedEventId);
      alert('✨ AI đã tạo lại toàn bộ Kịch Bản Chuẩn (Rundown Minute-by-Minute) và Bộ Checklist Hiện Trường 3 Giai Đoạn!');
    } catch (e) {
      alert('❌ Lỗi sinh AI: ' + e.message);
    }
    setLoading(false);
  };

  // Helper formats
  const formatTimer = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const currentRunningCue = (rundown?.cues || []).find(c => c.status === 'IN_PROGRESS');
  const checklistItems = checklist?.items || [];
  const totalChecklistCount = checklistItems.length;
  const doneChecklistCount = checklistItems.filter(i => i.isDone).length;
  const checklistProgress = totalChecklistCount > 0 ? Math.round((doneChecklistCount / totalChecklistCount) * 100) : 0;
  
  const phase2Items = checklistItems.filter(i => i.phase === 'PHASE_2_READINESS');
  const isPhase2Ready = phase2Items.length > 0 && phase2Items.every(i => i.isDone);

  return (
    <div className="curtain-reveal" style={{ padding: '0 4px' }}>
      {/* ═══ TOP CONTROL BAR ═══ */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 className="page-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 10 }}>
            <Clock color="var(--daylight)" size={28} /> Master Live Rundown & Operational Dynamic Checklist
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', margin: '4px 0 0' }}>
            Phòng Điều Hành Trực Tiếp (Show Caller Studio) • Kịch bản chạy từng phút & Kiểm soát bàn giao hiện trường 3 giai đoạn.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <select 
            className="input" 
            style={{ minWidth: 240, background: 'rgba(255,255,255,0.05)', color: '#fff', border: '1px solid var(--border-color)', borderRadius: 8, padding: '8px 12px' }}
            value={selectedEventId} 
            onChange={e => setSelectedEventId(e.target.value)}
          >
            {events.map(ev => (
              <option key={ev.id} value={ev.id} style={{ background: '#12141A' }}>
                {ev.title} ({ev.date})
              </option>
            ))}
          </select>

          <button 
            className="btn" 
            style={{ background: 'linear-gradient(135deg, #0284C7, #0369A1)', color: '#FFFFFF', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6 }}
            onClick={handleAIAutoGenerate}
          >
            <Sparkles size={16} /> AI Tối Ưu Kịch Bản
          </button>

          <button className="btn outline" onClick={() => loadRundownAndChecklist(selectedEventId)}>
            <RefreshCw size={16} />
          </button>
        </div>
      </div>

      {/* ═══ TAB SWITCHER ═══ */}
      <div style={{ display: 'flex', gap: 12, borderBottom: '1px solid var(--border-color)', paddingBottom: 12, marginBottom: 20 }}>
        <button 
          onClick={() => setActiveTab('rundown')}
          style={{
            background: activeTab === 'rundown' ? 'rgba(2, 132, 199, 0.15)' : 'transparent',
            border: activeTab === 'rundown' ? '1px solid #00F0FF' : '1px solid transparent',
            color: activeTab === 'rundown' ? '#00F0FF' : 'var(--text-muted)',
            padding: '10px 20px', borderRadius: 8, fontWeight: 700, cursor: 'pointer',
            display: 'flex', alignItems: 'center', gap: 8
          }}
        >
          <Play size={18} /> ⏱️ Master Live Rundown (Show Caller)
        </button>

        <button 
          onClick={() => setActiveTab('checklist')}
          style={{
            background: activeTab === 'checklist' ? 'rgba(16,185,129,0.15)' : 'transparent',
            border: activeTab === 'checklist' ? '1px solid #10B981' : '1px solid transparent',
            color: activeTab === 'checklist' ? '#10B981' : 'var(--text-muted)',
            padding: '10px 20px', borderRadius: 8, fontWeight: 700, cursor: 'pointer',
            display: 'flex', alignItems: 'center', gap: 8
          }}
        >
          <CheckSquare size={18} /> 📋 Operational Checklist 3 Giai Đoạn ({checklistProgress}%)
        </button>
      </div>

      {/* ═══════════════════════════════════════════════════════
          TAB 1: MASTER LIVE RUNDOWN (SHOW CALLER STUDIO)
      ════════════════════════════════════════════════════════ */}
      {activeTab === 'rundown' && (
        <div>
          {/* LIVE BROADCAST CONTROLLER BAR */}
          <div className="panel" style={{ 
            padding: '18px 24px', marginBottom: 20, 
            background: 'linear-gradient(135deg, rgba(2, 132, 199, 0.08), rgba(255,0,229,0.05))', 
            border: '2px solid rgba(2, 132, 199, 0.4)',
            display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16
          }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                <span className="badge red" style={{ animation: 'pulse 1.5s infinite', display: 'flex', alignItems: 'center', gap: 4 }}>
                  <Flame size={14} /> LIVE ON-AIR
                </span>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Phân đoạn đang diễn ra:</span>
              </div>
              <h3 style={{ margin: 0, fontSize: '1.3rem', color: '#fff', fontWeight: 800 }}>
                {currentRunningCue ? `${currentRunningCue.order}. ${currentRunningCue.activityTitle}` : 'Chưa kích hoạt phân đoạn nào (Sẵn sàng mở màn)'}
              </h3>
              {currentRunningCue && (
                <div style={{ fontSize: '0.85rem', color: 'var(--daylight)', marginTop: 4 }}>
                  👤 Phụ trách: <strong>{currentRunningCue.picName}</strong> • Dự kiến: <strong>{currentRunningCue.durationMinutes} phút</strong> (Bắt đầu lúc: {currentRunningCue.actualStartTime})
                </div>
              )}
            </div>

            {/* LIVE STOPWATCH */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1px' }}>Thời Lượng Live</div>
                <div style={{ fontSize: '2.4rem', fontWeight: 900, fontFamily: 'monospace', color: '#FFD700', textShadow: '0 0 15px rgba(255,215,0,0.5)' }}>
                  {formatTimer(timerSeconds)}
                </div>
              </div>

              {currentRunningCue && (
                <button 
                  className="btn" 
                  style={{ background: '#10B981', color: '#fff', fontWeight: 800, padding: '12px 20px', fontSize: '1rem', display: 'flex', alignItems: 'center', gap: 8, boxShadow: '0 0 20px rgba(16,185,129,0.4)' }}
                  onClick={() => handleFinishCue(currentRunningCue.order)}
                >
                  <FastForward size={20} /> Next Cue (Chuyển Tiếp)
                </button>
              )}
            </div>
          </div>

          {/* RUNDOWN CUES TABLE */}
          <div className="panel" style={{ padding: 0, overflow: 'hidden' }}>
            <table className="data-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: 'rgba(255,255,255,0.03)', borderBottom: '1px solid var(--border-color)', textAlign: 'left' }}>
                  <th style={{ padding: '14px 16px', width: 60 }}>#</th>
                  <th style={{ padding: '14px 16px', width: 90 }}>Giờ Bắt Đầu</th>
                  <th style={{ padding: '14px 16px', width: 90 }}>Thời Lượng</th>
                  <th style={{ padding: '14px 16px' }}>Nội Dung Tiết Mục / Hoạt Động</th>
                  <th style={{ padding: '14px 16px' }}>Cues Hiện Trường (Audio • Light • Visual)</th>
                  <th style={{ padding: '14px 16px', width: 140 }}>Trạng Thái</th>
                  <th style={{ padding: '14px 16px', width: 150, textAlign: 'right' }}>Thao Tác</th>
                </tr>
              </thead>
              <tbody>
                {(rundown?.cues || []).map((cue) => {
                  const isRunning = cue.status === 'IN_PROGRESS';
                  const isDone = cue.status === 'DONE';

                  return (
                    <tr 
                      key={cue.order} 
                      style={{ 
                        borderBottom: '1px solid var(--border-color)',
                        background: isRunning ? 'rgba(2, 132, 199, 0.06)' : (isDone ? 'rgba(255,255,255,0.01)' : 'transparent'),
                        transition: 'background 0.2s'
                      }}
                    >
                      <td style={{ padding: '14px 16px', fontWeight: 800, color: isRunning ? '#00F0FF' : 'var(--text-muted)' }}>
                        #{cue.order}
                      </td>
                      <td style={{ padding: '14px 16px', fontWeight: 700, color: 'var(--daylight)' }}>
                        {cue.startTime}
                      </td>
                      <td style={{ padding: '14px 16px', color: '#ccc' }}>
                        {cue.durationMinutes} phút
                      </td>
                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontWeight: 800, fontSize: '0.95rem', color: isRunning ? '#00F0FF' : '#fff' }}>
                          {cue.activityTitle}
                        </div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 2, display: 'flex', alignItems: 'center', gap: 6 }}>
                          <Mic size={13} color="#FF00E5" /> PIC: <strong>{cue.picName}</strong> • Phân kỳ: <span className="badge blue" style={{ fontSize: '0.65rem' }}>{cue.phase}</span>
                        </div>
                      </td>
                      <td style={{ padding: '14px 16px', fontSize: '0.8rem' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: '#F59E0B' }}>
                            <Volume2 size={13} /> <span>{cue.audioCue}</span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: '#FFD700' }}>
                            <Sun size={13} /> <span>{cue.lightingCue}</span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: 'var(--daylight)' }}>
                            <Tv size={13} /> <span>{cue.screenCue}</span>
                          </div>
                        </div>
                      </td>
                      <td style={{ padding: '14px 16px' }}>
                        {isRunning && <span className="badge red" style={{ animation: 'pulse 1.5s infinite' }}>● ĐANG DIỄN RA</span>}
                        {isDone && <span className="badge success">✔ ĐÃ XONG</span>}
                        {cue.status === 'NOT_STARTED' && <span className="badge warning">⏳ CHỜ CHẠY</span>}
                      </td>
                      <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                        {!isRunning && !isDone && (
                          <button 
                            className="btn" 
                            style={{ padding: '6px 12px', fontSize: '0.8rem', background: '#00F0FF', color: '#000', fontWeight: 800 }}
                            onClick={() => handleStartCue(cue.order)}
                          >
                            <Play size={14} /> Chạy Cue
                          </button>
                        )}
                        {isRunning && (
                          <button 
                            className="btn" 
                            style={{ padding: '6px 12px', fontSize: '0.8rem', background: '#10B981', color: '#fff', fontWeight: 800 }}
                            onClick={() => handleFinishCue(cue.order)}
                          >
                            <CheckCheck size={14} /> Xong
                          </button>
                        )}
                        {isDone && (
                          <span style={{ fontSize: '0.8rem', color: '#10B981', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 4 }}>
                            <CheckCircle size={15} /> Hoàn tất
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════
          TAB 2: OPERATIONAL CHECKLIST 3 GIAI ĐOẠN
      ════════════════════════════════════════════════════════ */}
      {activeTab === 'checklist' && (
        <div>
          {/* SIGN-OFF DOOR OPEN BANNER */}
          <div className="panel" style={{ 
            padding: 20, marginBottom: 20, 
            background: checklist?.isDoorOpenApproved ? 'rgba(16,185,129,0.08)' : 'rgba(245,158,11,0.06)',
            border: checklist?.isDoorOpenApproved ? '2px solid #10B981' : '2px solid #F59E0B',
            display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16
          }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                {checklist?.isDoorOpenApproved ? (
                  <span className="badge success" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Unlock size={14} /> ĐÃ MỞ CỔNG CHÍNH THỨC
                  </span>
                ) : (
                  <span className="badge warning" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Lock size={14} /> CỔNG ĐANG KHÓA (CHỜ SIGN-OFF)
                  </span>
                )}
                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Tiến độ tổng thể:</span>
              </div>
              <h3 style={{ margin: 0, color: '#fff', fontSize: '1.2rem' }}>
                Tiến Độ Kiểm Tra Vận Hành: <strong style={{ color: 'var(--daylight)' }}>{doneChecklistCount}/{totalChecklistCount} hạng mục ({checklistProgress}%)</strong>
              </h3>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 4 }}>
                {checklist?.isDoorOpenApproved ? (
                  <span>✅ Đã được phê duyệt mở cửa bởi: <strong style={{ color: '#10B981' }}>{checklist.approvedBy}</strong></span>
                ) : (
                  <span>⚠️ Yêu cầu hoàn tất 100% các mục ở Phase 2 (Pre-show Readiness) để cấp quyền mở cổng đón khách.</span>
                )}
              </div>
            </div>

            {/* ACTION BUTTON */}
            {!checklist?.isDoorOpenApproved && (
              <button 
                className="btn" 
                style={{ 
                  background: isPhase2Ready ? '#10B981' : '#4B5563', 
                  color: '#fff', fontWeight: 800, padding: '12px 22px', fontSize: '1rem',
                  display: 'flex', alignItems: 'center', gap: 8,
                  cursor: isPhase2Ready ? 'pointer' : 'not-allowed'
                }}
                disabled={!isPhase2Ready}
                onClick={handleApproveDoorOpen}
              >
                <ShieldCheck size={20} /> Phê Duyệt Mở Cổng Đón Khách
              </button>
            )}
          </div>

          {/* PHASE & DEPT FILTERS */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
            <div style={{ display: 'flex', gap: 8 }}>
              {[
                { id: 'ALL', label: 'Tất Cả Giai Đoạn' },
                { id: 'PHASE_1_SETUP', label: 'Phase 1: Setup D-24h' },
                { id: 'PHASE_2_READINESS', label: 'Phase 2: Readiness D-2h' },
                { id: 'PHASE_3_SHOWTIME', label: 'Phase 3: Showtime & Teardown' },
              ].map(p => (
                <button 
                  key={p.id}
                  onClick={() => setActivePhase(p.id)}
                  style={{
                    padding: '6px 14px', borderRadius: 6, fontSize: '0.8rem', fontWeight: 700,
                    background: activePhase === p.id ? 'rgba(2, 132, 199, 0.2)' : 'rgba(255,255,255,0.03)',
                    border: activePhase === p.id ? '1px solid #00F0FF' : '1px solid var(--border-color)',
                    color: activePhase === p.id ? '#00F0FF' : 'var(--text-muted)',
                    cursor: 'pointer'
                  }}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <select 
              value={activeDept} 
              onChange={e => setActiveDept(e.target.value)}
              style={{ background: 'rgba(255,255,255,0.05)', color: '#fff', border: '1px solid var(--border-color)', borderRadius: 6, padding: '6px 10px', fontSize: '0.8rem' }}
            >
              <option value="ALL">Tất cả bộ phận</option>
              <option value="STAGE_TECH">Sân Khấu & Kỹ Thuật</option>
              <option value="AUDIO_LIGHT">Âm Thanh & Ánh Sáng</option>
              <option value="RECEPTION_SECURITY">Lễ Tân & An Ninh</option>
              <option value="FB_CATERING">Ẩm Thực F&B</option>
              <option value="MEDIA_LIVE">Media & Livestream</option>
            </select>
          </div>

          {/* CHECKLIST ITEMS LIST */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {checklistItems
              .filter(item => activePhase === 'ALL' || item.phase === activePhase)
              .filter(item => activeDept === 'ALL' || item.department === activeDept)
              .map((item, idx) => (
                <div 
                  key={idx}
                  onClick={() => handleToggleChecklist(item.phase, item.taskTitle, item.isDone)}
                  style={{
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    padding: '14px 18px', borderRadius: 10,
                    background: item.isDone ? 'rgba(16,185,129,0.04)' : 'rgba(255,255,255,0.02)',
                    border: item.isDone ? '1px solid rgba(16,185,129,0.3)' : '1px solid var(--border-color)',
                    cursor: 'pointer', transition: 'all 0.15s ease'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    <div style={{ 
                      width: 24, height: 24, borderRadius: 6, 
                      background: item.isDone ? '#10B981' : 'rgba(255,255,255,0.1)', 
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      color: '#fff', border: item.isDone ? 'none' : '1px solid var(--border-color)'
                    }}>
                      {item.isDone && <CheckCircle size={16} />}
                    </div>

                    <div>
                      <div style={{ 
                        fontWeight: 700, fontSize: '0.95rem', color: item.isDone ? '#bbb' : '#fff',
                        textDecoration: item.isDone ? 'line-through' : 'none'
                      }}>
                        {item.taskTitle}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 2, display: 'flex', gap: 8 }}>
                        <span>🏢 {item.department}</span>
                        <span>• 👤 {item.assigneeName}</span>
                        {item.isCritical && <span style={{ color: '#EF4444', fontWeight: 700 }}>• [BẮT BUỘC]</span>}
                      </div>
                    </div>
                  </div>

                  <div>
                    {item.isDone ? (
                      <span className="badge success" style={{ fontSize: '0.75rem' }}>Đã Kiểm Tra</span>
                    ) : (
                      <span className="badge warning" style={{ fontSize: '0.75rem' }}>Chưa Xong</span>
                    )}
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}
