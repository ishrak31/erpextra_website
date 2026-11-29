// Real-time Desk notification toast whenever a visitor submits a Live Blueprint Summary request.
(function () {
	if (typeof frappe === "undefined") return;

	const attachListener = () => {
		if (!frappe.realtime || window.__erpextraBlueprintNotifyBound) return;
		window.__erpextraBlueprintNotifyBound = true;

		frappe.realtime.on("tailored_demo_new", (data) => {
			if (!data || !data.name) return;

			const who = frappe.utils.escape_html(
				data.company_name || data.full_name || data.email || "New Lead"
			);
			const sector = frappe.utils.escape_html(data.industry_label || "ERP Blueprint");
			const total = frappe.utils.escape_html(data.total || "");
			const docName = frappe.utils.escape_html(data.name);
			const href = `/app/tailored-demo/${encodeURIComponent(data.name)}`;

			frappe.show_alert(
				{
					message: `
						<div>
							<b>New Blueprint Request</b> (${docName})<br>
							${who} · ${sector}${total ? ` · <b>${total}</b>` : ""}<br>
							<a href="${href}" style="font-weight:600; text-decoration:underline;">Review &amp; Accept / Reject →</a>
						</div>
					`,
					indicator: "orange",
				},
				12
			);
		});
	};

	if (document.readyState === "loading") {
		document.addEventListener("DOMContentLoaded", attachListener);
	} else {
		attachListener();
	}
})();
