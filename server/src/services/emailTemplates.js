export function getPaymentReceiptTemplate(vendorName, details) {
	// ...basic defensive parsing...
	const paidAtRaw = details?.paidAt || details?.paidAtISO || details?.paymentDate || new Date().toISOString();
	let paidAtText = 'N/A';
	try {
		const d = new Date(paidAtRaw);
		if (!isNaN(d.getTime())) {
			paidAtText = d.toLocaleString('en-US', {
				year: 'numeric', month: 'long', day: 'numeric',
				hour: '2-digit', minute: '2-digit'
			});
		}
	} catch (e) {
		paidAtText = String(paidAtRaw);
	}

	const receipt = details?.receiptNumber || details?.receiptId || 'N/A';
	const amount = typeof details?.amount === 'number' ? `${details.amount} EGP` : (details?.amount || 'N/A');
	const eventName = details?.eventName || (details?.applicationType === 'platform' ? 'Platform Booth' : 'Bazaar');
	const boothSize = details?.boothSize || '-';
	const location = details?.location || '-';
	const method = details?.paymentMethod || 'Simulated Payment';
	const duration = details?.duration ? `${details.duration} week(s)` : '';

	return `
		<!doctype html>
		<html>
		<head>
		  <meta charset="utf-8" />
		  <meta name="viewport" content="width=device-width,initial-scale=1" />
		  <style>
			body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial; color:#111827; background:#f3f4f6; padding:20px; }
			.container { max-width:600px; margin:0 auto; background:#ffffff; border-radius:8px; overflow:hidden; box-shadow:0 6px 18px rgba(0,0,0,0.06); }
			.header { background:linear-gradient(90deg,#4f46e5,#06b6d4); color:#fff; padding:24px; text-align:center; }
			.content { padding:24px; }
			.row { display:flex; justify-content:space-between; margin:8px 0; }
			.label { color:#6b7280; font-size:14px; }
			.value { color:#111827; font-weight:600; font-size:14px; }
			.total { font-size:20px; font-weight:800; color:#065f46; margin-top:12px; }
			.footer { background:#f9fafb; padding:16px; text-align:center; color:#6b7280; font-size:13px; }
			.badge { display:inline-block; padding:6px 10px; border-radius:6px; background:#eef2ff; color:#3730a3; font-weight:700; }
		  </style>
		</head>
		<body>
		  <div class="container">
			<div class="header">
			  <h2>Payment Receipt</h2>
			  <div style="margin-top:6px;">Receipt #: <span class="badge">${receipt}</span></div>
			</div>
			<div class="content">
			  <p style="margin:0 0 12px;">Hello <strong>${escapeHtml(vendorName || 'Valued Vendor')}</strong>,</p>
			  <p style="margin:0 0 16px;color:#374151;">Thank you for your payment. Below are the details of your transaction.</p>

			  <div class="row"><div class="label">Event</div><div class="value">${escapeHtml(eventName)}</div></div>
			  <div class="row"><div class="label">Booth Size</div><div class="value">${escapeHtml(boothSize)}</div></div>
			  ${duration ? `<div class="row"><div class="label">Duration</div><div class="value">${escapeHtml(duration)}</div></div>` : ''}
			  <div class="row"><div class="label">Location</div><div class="value">${escapeHtml(location)}</div></div>
			  <div class="row"><div class="label">Payment Method</div><div class="value">${escapeHtml(method)}</div></div>
			  <div class="row" style="border-top:1px solid #e6e6e6;padding-top:12px;margin-top:12px;">
				<div class="label">Amount Paid</div>
				<div class="total">${escapeHtml(amount)}</div>
			  </div>

			  <div style="margin-top:18px;color:#6b7280;font-size:13px;">
				<div>Paid on: ${escapeHtml(paidAtText)}</div>
			  </div>

			  <div style="margin-top:20px;">
				<p style="margin:0;color:#374151;">If you have any questions, reply to this email or contact Events Office.</p>
			  </div>
			</div>
			<div class="footer">
			  © ${new Date().getFullYear()} Event Loop — This is an automated receipt.
			</div>
		  </div>
		</body>
		</html>
	`;
}

export function getVendorVisitorQrTemplate(vendorName, eventInfo = {}, attendees = []) {
	const eventTitle = escapeHtml(eventInfo.title || 'Upcoming Event');
	const eventLocation = escapeHtml(eventInfo.location || 'On Campus');
	const eventDate = eventInfo.dateText ? escapeHtml(eventInfo.dateText) : formatDate(eventInfo.startAt);
	const intro = `QR codes for your registered visitors are now ready. Please share these with your guests; they will need to present them at the entry gates.`;

	const attendeesHtml = attendees.map((attendee, idx) => {
		const name = escapeHtml(attendee.name || `Visitor ${idx + 1}`);
		const idNumber = escapeHtml(attendee.idNumber || 'Not Provided');
		const cid = escapeHtml(attendee.cid);
		return `
			<tr>
				<td style="padding:12px 16px; border-bottom:1px solid #e5e7eb;">
					<div style="font-weight:600; color:#111827;">${name}</div>
					<div style="font-size:12px; color:#6b7280;">National ID: ${idNumber}</div>
				</td>
				<td align="right" style="padding:12px 16px; border-bottom:1px solid #e5e7eb;">
					<img src="cid:${cid}" alt="QR code for ${name}" width="120" height="120" style="border:1px solid #d1d5db; border-radius:8px;" />
				</td>
			</tr>
		`;
	}).join('');

	return `
	<!doctype html>
	<html>
	<head>
	  <meta charset="utf-8" />
	  <meta name="viewport" content="width=device-width, initial-scale=1" />
	  <style>
		body { font-family: "Segoe UI", Tahoma, Geneva, Verdana, sans-serif; background:#f3f4f6; color:#111827; margin:0; padding:0; }
		.container { max-width:640px; margin:0 auto; background:#ffffff; border-radius:12px; overflow:hidden; box-shadow:0 15px 40px rgba(15, 23, 42, 0.08); }
		.header { background:linear-gradient(135deg,#2563eb,#1d4ed8); color:#ffffff; padding:28px 32px; }
		.section { padding:24px 32px; }
		.event-card { background:#f8fafc; border-radius:10px; padding:16px 20px; margin-top:16px; }
		.event-card div { margin:4px 0; }
		.attendees-table { width:100%; border-collapse:collapse; margin-top:24px; }
		.footer { padding:20px 32px; background:#f9fafb; color:#6b7280; font-size:13px; text-align:center; }
	  </style>
	</head>
	<body>
	  <div class="container">
		<div class="header">
		  <h2 style="margin:0; font-size:24px;">Visitor QR Codes Ready</h2>
		  <p style="margin:8px 0 0; font-size:15px;">${eventTitle}</p>
		</div>
		<div class="section">
		  <p style="margin:0; font-size:15px; color:#1f2937;">Hello <strong>${escapeHtml(vendorName)}</strong>,</p>
		  <p style="margin:16px 0 0; line-height:1.6;">${intro}</p>

		  <div class="event-card">
			<div><strong>Event:</strong> ${eventTitle}</div>
			<div><strong>Date:</strong> ${eventDate}</div>
			<div><strong>Location:</strong> ${eventLocation}</div>
		  </div>

		  <table class="attendees-table">
			<tbody>
			  ${attendeesHtml}
			</tbody>
		  </table>

		  <div style="margin-top:20px; font-size:13px; color:#4b5563;">
			<p style="margin:0 0 8px;">Each QR code is unique and tied to the visitor specified above. Please instruct your visitors to keep the QR code handy for scanning at the entrance.</p>
			<p style="margin:0;">If you need to resend or regenerate any QR codes, contact the Events Office.</p>
		  </div>
		</div>
		<div class="footer">
		  © ${new Date().getFullYear()} Event Loop — Automated message
		</div>
	  </div>
	</body>
	</html>
	`;
}

export function getIndividualVisitorQrTemplate(attendeeName, vendorName, eventInfo = {}, qrCid) {
	const safeName = escapeHtml(attendeeName || 'Guest');
	const vendorDisplay = escapeHtml(vendorName || 'your organizer');
	const eventTitle = escapeHtml(eventInfo.title || 'Upcoming Event');
	const eventLocation = escapeHtml(eventInfo.location || 'On Campus');
	const eventDate = eventInfo.dateText ? escapeHtml(eventInfo.dateText) : formatDate(eventInfo.startAt);
	const qrSrc = qrCid ? `cid:${escapeHtml(qrCid)}` : '';

	return `
	<!doctype html>
	<html>
	<head>
	  <meta charset="utf-8" />
	  <meta name="viewport" content="width=device-width, initial-scale=1" />
	  <style>
		body { font-family: "Segoe UI", Tahoma, Geneva, Verdana, sans-serif; background:#f8fafc; color:#111827; margin:0; padding:0; }
		.container { max-width:560px; margin:0 auto; background:#ffffff; border-radius:12px; overflow:hidden; box-shadow:0 15px 40px rgba(15, 23, 42, 0.08); }
		.header { background:linear-gradient(135deg,#22d3ee,#2563eb); color:#ffffff; padding:28px 32px; text-align:center; }
		.section { padding:24px 32px; }
		.qr-wrapper { text-align:center; margin:24px 0; }
		.qr-wrapper img { border:1px solid #d1d5db; border-radius:10px; width:220px; max-width:100%; }
		.footer { padding:18px 32px; background:#f1f5f9; color:#475569; font-size:13px; text-align:center; }
	  </style>
	</head>
	<body>
	  <div class="container">
		<div class="header">
		  <h2 style="margin:0; font-size:24px;">Your Entry QR Code</h2>
		  <p style="margin:6px 0 0; font-size:15px;">${eventTitle}</p>
		</div>
		<div class="section">
		  <p style="margin:0; font-size:15px; color:#1f2937;">Hello <strong>${safeName}</strong>,</p>
		  <p style="margin:16px 0 0; line-height:1.6;">${escapeHtml(vendorDisplay)} has registered you as a visitor for <strong>${eventTitle}</strong>. Present the QR code below at the entrance. Security may also ask for a photo ID that matches your name.</p>

		  <div class="qr-wrapper">
			${qrSrc ? `<img src="${qrSrc}" alt="QR code for ${safeName}" />` : ''}
		  </div>

		  <div style="background:#f8fafc; border-radius:10px; padding:16px 20px; font-size:14px; line-height:1.6;">
			<div><strong>Event:</strong> ${eventTitle}</div>
			<div><strong>Date & Time:</strong> ${eventDate}</div>
			<div><strong>Location:</strong> ${eventLocation}</div>
		  </div>

		  <p style="margin:18px 0 0; font-size:13px; color:#4b5563;">Keep this QR code handy. Do not share it with others—each code is unique. For questions, please reach out to the vendor or Events Office.</p>
		</div>
		<div class="footer">
		  © ${new Date().getFullYear()} Event Loop — Automated message
		</div>
	  </div>
	</body>
	</html>
	`;
}

function formatDate(dateValue) {
	if (!dateValue) return 'TBA';
	try {
		const date = new Date(dateValue);
		if (isNaN(date.getTime())) return 'TBA';
		return date.toLocaleString('en-US', {
			year: 'numeric',
			month: 'long',
			day: 'numeric',
			hour: '2-digit',
			minute: '2-digit'
		});
	} catch (err) {
		return 'TBA';
	}
}

// small helper to avoid injection in template
function escapeHtml(str) {
	if (str === null || str === undefined) return '';
	return String(str)
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&#39;');
}
