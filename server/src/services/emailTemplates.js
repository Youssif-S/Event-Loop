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
