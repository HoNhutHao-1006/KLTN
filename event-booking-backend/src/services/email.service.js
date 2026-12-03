const nodemailer = require('nodemailer');
const os = require('os');

function getLocalIpAddress() {
    const interfaces = os.networkInterfaces();
    // Try to find common local network subnets first
    for (const name of Object.keys(interfaces)) {
        for (const iface of interfaces[name]) {
            if (iface.family === 'IPv4' && !iface.internal) {
                if (iface.address.startsWith('192.168.') || iface.address.startsWith('10.') || iface.address.startsWith('172.')) {
                    return iface.address;
                }
            }
        }
    }
    // Fallback to any non-internal IPv4
    for (const name of Object.keys(interfaces)) {
        for (const iface of interfaces[name]) {
            if (iface.family === 'IPv4' && !iface.internal) {
                return iface.address;
            }
        }
    }
    return 'localhost';
}

// Configure transporter — uses env vars or fallback to Ethereal test account
let transporter = null;

async function getTransporter() {
    if (transporter) return transporter;

    if (process.env.SMTP_HOST) {
        transporter = nodemailer.createTransport({
            host: process.env.SMTP_HOST,
            port: parseInt(process.env.SMTP_PORT || '587'),
            secure: process.env.SMTP_SECURE === 'true',
            auth: {
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASS
            }
        });
    } else if (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) {
        transporter = nodemailer.createTransport({
            service: 'gmail',
            auth: {
                user: process.env.GMAIL_USER,
                pass: process.env.GMAIL_APP_PASSWORD
            }
        });
    } else {
        // Fallback: create Ethereal test account
        const testAccount = await nodemailer.createTestAccount();
        transporter = nodemailer.createTransport({
            host: 'smtp.ethereal.email',
            port: 587,
            secure: false,
            auth: { user: testAccount.user, pass: testAccount.pass }
        });
        console.log('[Email] Using Ethereal test account:', testAccount.user);
    }
    return transporter;
}

function generateVerificationCode() {
    return Math.floor(100000 + Math.random() * 900000).toString();
}

async function sendVerificationEmail(toEmail, code, fullname) {
    const t = await getTransporter();
    const htmlBody = `
    <!DOCTYPE html>
    <html>
    <head><meta charset="UTF-8"></head>
    <body style="margin:0;padding:0;background:#0B0B0F;font-family:'Segoe UI',Arial,sans-serif;">
      <div style="max-width:500px;margin:40px auto;background:#16161E;border-radius:20px;border:1px solid rgba(0,240,255,0.2);overflow:hidden;">
        <div style="background:linear-gradient(135deg,#00F0FF,#FF00E5);padding:30px;text-align:center;">
          <h1 style="color:#fff;margin:0;font-size:28px;letter-spacing:2px;">LUMINA EMS</h1>
          <p style="color:rgba(255,255,255,0.9);margin:8px 0 0;font-size:14px;">Xác Thực Tài Khoản</p>
        </div>
        <div style="padding:35px 30px;text-align:center;">
          <p style="color:#ccc;font-size:16px;margin:0 0 8px;">Xin chào <strong style="color:#fff;">${fullname || 'bạn'}</strong>,</p>
          <p style="color:#999;font-size:14px;margin:0 0 30px;">Mã xác nhận đăng ký tài khoản của bạn:</p>
          <div style="background:rgba(0,240,255,0.08);border:2px solid #00F0FF;border-radius:16px;padding:24px;margin:0 auto 25px;max-width:280px;">
            <div style="font-size:42px;font-weight:900;letter-spacing:12px;color:#00F0FF;font-family:monospace;">${code}</div>
          </div>
          <p style="color:#666;font-size:13px;margin:0 0 6px;">Mã có hiệu lực trong <strong style="color:#F59E0B;">10 phút</strong></p>
          <p style="color:#555;font-size:12px;margin:0;">Nếu bạn không yêu cầu, vui lòng bỏ qua email này.</p>
        </div>
        <div style="background:rgba(0,0,0,0.3);padding:18px;text-align:center;border-top:1px solid rgba(255,255,255,0.06);">
          <p style="color:#444;font-size:12px;margin:0;">© 2026 Lumina EMS. All Rights Reserved.</p>
        </div>
      </div>
    </body>
    </html>`;

    const info = await t.sendMail({
        from: `"Lumina EMS" <${process.env.GMAIL_USER || process.env.SMTP_USER || 'noreply@lumina.vn'}>`,
        to: toEmail,
        subject: `[Lumina EMS] Mã xác nhận: ${code}`,
        html: htmlBody
    });

    // Log preview URL for Ethereal
    if (info.messageId && !process.env.GMAIL_USER && !process.env.SMTP_HOST) {
        console.log('[Email] Preview URL:', nodemailer.getTestMessageUrl(info));
    }
    return info;
}

async function sendEventInvitationEmail(toEmail, { guestName, eventTitle, eventDescription, eventDate, eventLocation, senderName, senderPhone, senderEmail, qrCode, eventId }) {
    const t = await getTransporter();
    const rawClientUrl = process.env.CLIENT_URL || process.env.FRONTEND_URL || '';
    const primaryClientUrl = rawClientUrl ? rawClientUrl.split(',')[0].trim().replace(/\/+$/, '') : `http://${getLocalIpAddress()}:5173`;
    const rsvpUrl = `${primaryClientUrl}/?rsvp=${eventId}`;
    const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${qrCode}`;

    const htmlBody = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Thư Mời Tham Dự Sự Kiện</title>
    </head>
    <body style="margin:0;padding:0;background-color:#f4f6f8;font-family:'Segoe UI',Arial,sans-serif;-webkit-font-smoothing:antialiased;">
      <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color:#f4f6f8;padding: 40px 0;">
        <tr>
          <td align="center">
            <table border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width:600px;background-color:#ffffff;border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,0.05);border:1px solid #e1e8ed;overflow:hidden;">
              <!-- Header Banner -->
              <tr>
                <td align="center" style="background:linear-gradient(135deg,#1e3c72 0%,#2a5298 100%);padding:40px 30px;color:#ffffff;">
                  <h1 style="margin:0;font-size:26px;font-weight:700;letter-spacing:1px;font-family:'Outfit','Segoe UI',sans-serif;">LUMINA EMS</h1>
                  <p style="margin:10px 0 0 0;font-size:14px;color:rgba(255,255,255,0.85);text-transform:uppercase;letter-spacing:2px;">THƯ MỜI TRÂN TRỌNG</p>
                </td>
              </tr>
              <!-- Content Body -->
              <tr>
                <td style="padding:40px 30px;color:#333333;font-size:15px;line-height:1.6;">
                  <p style="margin:0 0 20px 0;font-size:16px;">Kính gửi Anh/Chị <strong style="color:#1e3c72;font-size:17px;">${guestName}</strong>,</p>
                  
                  <p style="margin:0 0 20px 0;">Thay mặt ban tổ chức, chúng tôi trân trọng kính mời Anh/Chị tham dự sự kiện chuyên đề:</p>
                  
                  <h2 style="margin:0 0 20px 0;font-size:20px;color:#111111;font-weight:700;line-height:1.4;font-family:'Outfit','Segoe UI',sans-serif;">${eventTitle}</h2>
                  
                  ${eventDescription ? `
                  <div style="background-color:#f8fafc;border-left:4px solid #1e3c72;padding:15px 20px;margin:20px 0;border-radius:0 8px 8px 0;color:#555555;font-style:italic;">
                    ${eventDescription.replace(/\n/g, '<br/>')}
                  </div>
                  ` : ''}
                  
                  <div style="background-color:#f1f5f9;border-radius:10px;padding:20px;margin:25px 0;">
                    <h3 style="margin:0 0 12px 0;font-size:15px;color:#1e3c72;text-transform:uppercase;letter-spacing:1px;">📅 Thông Tin Sự Kiện</h3>
                    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="font-size:14px;color:#444444;">
                      <tr>
                        <td width="30" valign="top" style="padding-bottom:10px;">📅</td>
                        <td style="padding-bottom:10px;"><strong>Thời gian:</strong> ${eventDate}</td>
                      </tr>
                      <tr>
                        <td width="30" valign="top">📍</td>
                        <td><strong>Địa điểm:</strong> ${eventLocation}</td>
                      </tr>
                    </table>
                  </div>

                  <!-- QR Code section -->
                  <table border="0" cellpadding="0" cellspacing="0" width="100%" style="margin:30px 0;background-color:#ffffff;border:1px dashed #cbd5e1;border-radius:10px;padding:20px;text-align:center;">
                    <tr>
                      <td align="center">
                        <img src="${qrImageUrl}" alt="Mã QR Check-in" width="150" height="150" style="display:block;border:5px solid #ffffff;box-shadow:0 4px 10px rgba(0,0,0,0.1);" />
                        <p style="margin:15px 0 0 0;font-size:13px;color:#64748b;font-weight:600;">MÃ QR CHECK-IN CỦA BẠN</p>
                        <p style="margin:4px 0 0 0;font-size:12px;color:#94a3b8;">Vui lòng xuất trình mã này tại quầy đón tiếp để check-in vào sự kiện.</p>
                      </td>
                    </tr>
                  </table>

                  <!-- RSVP CTA Button -->
                  <table border="0" cellpadding="0" cellspacing="0" width="100%" style="margin:30px 0;text-align:center;">
                    <tr>
                      <td align="center">
                        <a href="${rsvpUrl}" target="_blank" style="background:linear-gradient(135deg,#1e3c72 0%,#2a5298 100%);color:#ffffff;padding:14px 30px;border-radius:8px;text-decoration:none;display:inline-block;font-weight:700;font-size:15px;box-shadow:0 4px 15px rgba(30,60,114,0.3);letter-spacing:0.5px;">XÁC NHẬN THAM DỰ (RSVP)</a>
                      </td>
                    </tr>
                    <tr>
                      <td align="center" style="padding-top:10px;">
                        <span style="font-size:12px;color:#94a3b8;">(Vui lòng nhấn nút trên để xác nhận tham dự trước ngày sự kiện diễn ra)</span>
                      </td>
                    </tr>
                  </table>
                  
                  <p style="margin:25px 0 0 0;">Rất mong được đón tiếp Anh/Chị tại sự kiện.</p>
                  
                  <!-- Signature -->
                  <table border="0" cellpadding="0" cellspacing="0" width="100%" style="margin-top:35px;padding-top:20px;border-top:1px solid #f1f5f9;font-size:14px;color:#64748b;">
                    <tr>
                      <td>
                        Trân trọng,<br/>
                        <strong style="color:#1e3c72;font-size:15px;">${senderName}</strong><br/>
                        ${senderPhone ? `📞 Hotline: ${senderPhone}<br/>` : ''}
                        ${senderEmail ? `📧 Email: ${senderEmail}` : ''}
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>
              <!-- Footer Footer -->
              <tr>
                <td align="center" style="background-color:#f8fafc;padding:20px 30px;border-top:1px solid #e2e8f0;color:#94a3b8;font-size:12px;">
                  <p style="margin:0 0 5px 0;">Email này được gửi tự động bởi hệ thống quản lý sự kiện <strong>Lumina EMS</strong>.</p>
                  <p style="margin:0;">© 2026 Lumina EMS. Mọi quyền được bảo lưu.</p>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>`;

    const info = await t.sendMail({
        from: `"Lumina EMS" <${process.env.GMAIL_USER || process.env.SMTP_USER || 'noreply@lumina.vn'}>`,
        to: toEmail,
        subject: `[Lời mời] Trân trọng kính mời tham dự: ${eventTitle}`,
        html: htmlBody
    });

    return info;
}

/**
 * Gửi email cấp tài khoản nhân viên mới
 */
async function sendNewStaffAccountEmail(toEmail, { fullname, username, roleTitle, temporaryPassword, loginUrl }) {
    const t = await getTransporter();
    const rawClientUrl = process.env.CLIENT_URL || process.env.FRONTEND_URL || '';
    const portalUrl = loginUrl || (rawClientUrl ? rawClientUrl.split(',')[0].trim().replace(/\/+$/, '') : 'http://localhost:5173');

    const htmlBody = `
    <!DOCTYPE html>
    <html>
    <head><meta charset="UTF-8"></head>
    <body style="margin:0;padding:0;background:#090A0F;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
      <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background:#090A0F;padding:30px 10px;">
        <tr>
          <td align="center">
            <table border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width:580px;background:#11131B;border-radius:18px;border:1px solid rgba(245,158,11,0.25);overflow:hidden;box-shadow:0 12px 40px rgba(0,0,0,0.6);">
              <!-- Banner Header -->
              <tr>
                <td style="background:linear-gradient(135deg, #F59E0B 0%, #D97706 50%, #92400E 100%);padding:36px 30px;text-align:center;">
                  <h1 style="color:#FFFFFF;margin:0;font-size:26px;font-weight:900;letter-spacing:1.5px;text-transform:uppercase;">LUMINA EMS</h1>
                  <p style="color:#FFF8E7;margin:8px 0 0;font-size:14px;font-weight:600;">HỆ THỐNG QUẢN LÝ VÀ ĐIỀU HÀNH SỰ KIỆN</p>
                </td>
              </tr>
              <!-- Content Body -->
              <tr>
                <td style="padding:36px 32px;color:#F8FAFC;">
                  <h2 style="margin:0 0 12px 0;font-size:20px;color:#F59E0B;font-weight:800;">Chào mừng bạn gia nhập đội ngũ LUMINA!</h2>
                  <p style="font-size:15px;line-height:1.6;color:#CBD5E1;margin:0 0 24px 0;">
                    Xin chào <strong>${fullname || 'Nhân sự'}</strong>,<br/>
                    Phòng Nhân sự đã tạo và kích hoạt hồ sơ làm việc cho bạn tại hệ thống Lumina EMS với vị trí: <strong style="color:#38BDF8;">${roleTitle || 'Nhân sự sự kiện'}</strong>.
                  </p>

                  <!-- Card thông tin tài khoản -->
                  <div style="background:#181B26;border-radius:14px;border:1.5px dashed rgba(245,158,11,0.4);padding:24px;margin-bottom:28px;">
                    <h3 style="margin:0 0 16px 0;font-size:14px;color:#F59E0B;text-transform:uppercase;letter-spacing:1px;font-weight:800;">🔐 Thông Tin Đăng Nhập Của Bạn</h3>
                    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="font-size:14px;color:#F8FAFC;">
                      <tr>
                        <td width="140" style="padding:8px 0;color:#94A3B8;font-weight:600;">Tên đăng nhập:</td>
                        <td style="padding:8px 0;font-weight:800;color:#38BDF8;font-family:monospace;font-size:15px;">${username || toEmail}</td>
                      </tr>
                      <tr>
                        <td width="140" style="padding:8px 0;color:#94A3B8;font-weight:600;">Email đăng nhập:</td>
                        <td style="padding:8px 0;font-weight:700;color:#F8FAFC;">${toEmail}</td>
                      </tr>
                      <tr>
                        <td width="140" style="padding:8px 0;color:#94A3B8;font-weight:600;">Mật khẩu tạm thời:</td>
                        <td style="padding:8px 0;">
                          <span style="display:inline-block;background:rgba(245,158,11,0.18);border:1px solid #F59E0B;color:#FBBF24;font-family:monospace;font-size:17px;font-weight:900;padding:4px 14px;border-radius:8px;letter-spacing:1px;">
                            ${temporaryPassword}
                          </span>
                        </td>
                      </tr>
                    </table>
                  </div>

                  <!-- CTA Button -->
                  <table border="0" cellpadding="0" cellspacing="0" width="100%" style="margin-bottom:24px;text-align:center;">
                    <tr>
                      <td align="center">
                        <a href="${portalUrl}" target="_blank" style="background:linear-gradient(135deg,#F59E0B 0%,#D97706 100%);color:#090A0F;padding:14px 34px;border-radius:10px;text-decoration:none;display:inline-block;font-weight:900;font-size:15px;box-shadow:0 4px 15px rgba(245,158,11,0.35);letter-spacing:0.5px;">
                          🚀 ĐĂNG NHẬP HỆ THỐNG NGAY
                        </a>
                      </td>
                    </tr>
                  </table>

                  <p style="font-size:13px;line-height:1.6;color:#94A3B8;margin:0;">
                    ⚠️ <em>Lưu ý bảo mật:</em> Vì lý do an toàn, vui lòng đăng nhập và đổi mật khẩu mới trong lần truy cập đầu tiên. Không chia sẻ mật khẩu này cho bất kỳ ai.
                  </p>
                </td>
              </tr>
              <!-- Footer -->
              <tr>
                <td align="center" style="background:#0D0E15;padding:20px 30px;border-top:1px solid rgba(255,255,255,0.08);color:#64748B;font-size:12px;">
                  <p style="margin:0 0 4px 0;">Phòng Quản Trị Nhân Sự & Lực Lượng Hiện Trường — <strong>Lumina EMS</strong></p>
                  <p style="margin:0;">Hotline hỗ trợ kỹ thuật: 0941.437.611 • Email: lumina102.event@gmail.com</p>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>`;

    const info = await t.sendMail({
        from: `"Ban Quản Trị Nhân Sự Lumina EMS" <${process.env.GMAIL_USER || 'lumina102.event@gmail.com'}>`,
        to: toEmail,
        subject: `[Lumina EMS] Thông báo cấp tài khoản nhân sự mới — ${fullname || 'Nhân viên'}`,
        html: htmlBody
    });

    console.log(`[Email] Đã gửi thông tin tài khoản cho nhân viên: ${toEmail} (ID: ${info.messageId})`);
    return info;
}

/**
 * Gửi email xác nhận đặt vé thành công kèm mã vé E-ticket QR
 */
async function sendTicketOrderConfirmationEmail(toEmail, { customerName, eventTitle, eventDate, eventLocation, orderId, zoneName, seatLabels, quantity, totalAmount, qrCode }) {
    const t = await getTransporter();
    const publicBase = (process.env.PAYMENT_PUBLIC_BASE_URL || 'https://lumina-ems.id.vn').replace(/\/$/, '');
    const ticketPayload = qrCode || orderId;
    const verifyUrl = `${publicBase}/?ticket=${encodeURIComponent(ticketPayload)}`;
    const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=12&ecc=M&data=${encodeURIComponent(verifyUrl)}`;
    const formattedAmount = (Number(totalAmount) || 0).toLocaleString('vi-VN') + ' VNĐ';

    const htmlBody = `
    <!DOCTYPE html>
    <html>
    <head><meta charset="UTF-8"></head>
    <body style="margin:0;padding:0;background:#090A0F;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
      <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background:#090A0F;padding:30px 10px;">
        <tr>
          <td align="center">
            <table border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width:580px;background:#11131B;border-radius:18px;border:1px solid rgba(16,185,129,0.3);overflow:hidden;box-shadow:0 12px 40px rgba(0,0,0,0.6);">
              <!-- Banner Header Thành Công -->
              <tr>
                <td style="background:linear-gradient(135deg, #059669 0%, #10B981 50%, #047857 100%);padding:36px 30px;text-align:center;">
                  <div style="font-size:36px;margin-bottom:8px;">🎟️</div>
                  <h1 style="color:#FFFFFF;margin:0;font-size:24px;font-weight:900;letter-spacing:1px;text-transform:uppercase;">XÁC NHẬN ĐẶT VÉ THÀNH CÔNG</h1>
                  <p style="color:#ECFDF5;margin:8px 0 0;font-size:14px;font-weight:600;">LUMINA EMS • VÉ ĐIỆN TỬ E-TICKET CHÍNH THỨC</p>
                </td>
              </tr>
              <!-- Content Body -->
              <tr>
                <td style="padding:32px;color:#F8FAFC;">
                  <p style="font-size:15px;line-height:1.6;color:#CBD5E1;margin:0 0 20px 0;">
                    Xin chào <strong style="color:#FFFFFF;">${customerName || 'Quý khách'}</strong>,<br/>
                    Giao dịch đặt vé của bạn đã được thanh toán và xác thực thành công. Dưới đây là thông tin chi tiết vé điện tử của bạn:
                  </p>

                  <!-- Card thông tin sự kiện & vé -->
                  <div style="background:#181B26;border-radius:14px;border:1px solid rgba(16,185,129,0.3);padding:22px;margin-bottom:24px;">
                    <h3 style="margin:0 0 14px 0;font-size:17px;color:#10B981;font-weight:800;">🎵 ${eventTitle || 'Sự kiện âm nhạc'}</h3>
                    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="font-size:13.5px;color:#F8FAFC;line-height:1.8;">
                      <tr>
                        <td width="130" style="color:#94A3B8;">Mã đơn vé:</td>
                        <td style="font-family:monospace;font-weight:800;color:#F59E0B;">#${String(orderId).slice(-8).toUpperCase()}</td>
                      </tr>
                      <tr>
                        <td style="color:#94A3B8;">Thời gian diễn:</td>
                        <td style="font-weight:700;">${eventDate || 'Theo thông báo ban tổ chức'}</td>
                      </tr>
                      <tr>
                        <td style="color:#94A3B8;">Địa điểm:</td>
                        <td style="font-weight:700;">${eventLocation || 'Sân Vận Động Quân Khu 7, TP.HCM'}</td>
                      </tr>
                      <tr>
                        <td style="color:#94A3B8;">Khu vực / Hạng vé:</td>
                        <td style="font-weight:800;color:#38BDF8;">${zoneName || 'Vé Tiêu Chuẩn'}</td>
                      </tr>
                      ${seatLabels ? `
                      <tr>
                        <td style="color:#94A3B8;">Vị trí ghế:</td>
                        <td style="font-weight:800;color:#FBBF24;">${seatLabels}</td>
                      </tr>` : ''}
                      <tr>
                        <td style="color:#94A3B8;">Số lượng:</td>
                        <td style="font-weight:700;">${quantity || 1} vé</td>
                      </tr>
                      <tr style="border-top:1px dashed #334155;">
                        <td style="color:#94A3B8;padding-top:8px;">Tổng tiền đã trả:</td>
                        <td style="font-weight:900;color:#10B981;font-size:16px;padding-top:8px;">${formattedAmount}</td>
                      </tr>
                    </table>
                  </div>

                  <!-- QR Code soát vé -->
                  <table border="0" cellpadding="0" cellspacing="0" width="100%" style="margin:24px 0;background:#FFFFFF;border-radius:14px;padding:24px;text-align:center;">
                    <tr>
                      <td align="center">
                        <img src="${qrImageUrl}" alt="Mã QR Soát Vé" width="180" height="180" style="display:block;border:6px solid #FFFFFF;border-radius:8px;" />
                        <div style="margin:12px 0 0 0;font-size:14px;color:#0F172A;font-weight:900;font-family:monospace;letter-spacing:1px;">
                          ${qrCode || orderId}
                        </div>
                        <p style="margin:6px 0 14px 0;font-size:12px;color:#64748B;">
                          Xuất trình mã QR này tại cổng soát vé hoặc dùng camera điện thoại quét để mở vé điện tử.
                        </p>
                        <a href="${verifyUrl}" target="_blank" style="display:inline-block;background:#059669;color:#FFFFFF;padding:10px 22px;border-radius:8px;text-decoration:none;font-weight:800;font-size:13px;">
                          🎟️ Mở Vé Điện Tử Trực Tuyến
                        </a>
                      </td>
                    </tr>
                  </table>

                  <p style="font-size:13px;line-height:1.6;color:#94A3B8;margin:0;">
                    💡 <em>Lưu ý vào cổng:</em> Mã QR chỉ có hiệu lực check-in 01 lần duy nhất cho số lượng vé đã mua. Vui lòng bảo mật không chia sẻ ảnh chụp màn hình mã QR này lên mạng xã hội.
                  </p>
                </td>
              </tr>
              <!-- Footer -->
              <tr>
                <td align="center" style="background:#0D0E15;padding:20px 30px;border-top:1px solid rgba(255,255,255,0.08);color:#64748B;font-size:12px;">
                  <p style="margin:0 0 4px 0;">Cổng Đặt Vé Trực Tuyến An Toàn — <strong>Lumina EMS</strong></p>
                  <p style="margin:0;">Tổng đài hỗ trợ soát vé: 0941.437.611 • Email: lumina102.event@gmail.com</p>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>`;

    const plainText = [
      `XAC NHAN DAT VE THANH CONG - LUMINA EMS`,
      `Xin chao ${customerName || 'Quy khach'},`,
      `Su kien: ${eventTitle || 'Su kien Lumina EMS'}`,
      `Ma don ve: #${String(orderId).slice(-8).toUpperCase()}`,
      `Thoi gian: ${eventDate || 'Theo thong bao ban to chuc'}`,
      `Dia diem: ${eventLocation || 'TP.HCM'}`,
      `Khu vuc: ${zoneName || 'Ve Tieu Chuan'}${seatLabels ? ' - Ghe: ' + seatLabels : ''}`,
      `So luong: ${quantity || 1} ve - Tong tien: ${formattedAmount}`,
      `Ma QR soat ve: ${ticketPayload}`,
      `Link mo ve dien tu: ${verifyUrl}`
    ].join('\n');

    const info = await t.sendMail({
        from: `"Cổng Vé Lumina EMS" <${process.env.GMAIL_USER || 'lumina102.event@gmail.com'}>`,
        replyTo: process.env.GMAIL_USER || 'lumina102.event@gmail.com',
        to: toEmail,
        subject: `[Vé Điện Tử Lumina] ${eventTitle || 'Sự kiện'} (#${String(orderId).slice(-6).toUpperCase()})`,
        text: plainText,
        html: htmlBody
    });

    console.log(`[Email] Đã gửi xác nhận đặt vé cho khách hàng: ${toEmail} (Mã đơn: ${orderId})`);
    return info;
}

module.exports = { 
    generateVerificationCode, 
    sendVerificationEmail, 
    sendEventInvitationEmail,
    sendNewStaffAccountEmail,
    sendTicketOrderConfirmationEmail
};
