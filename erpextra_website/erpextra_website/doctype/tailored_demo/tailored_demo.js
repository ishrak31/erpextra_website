// Copyright (c) 2026, Akash and contributors
// For license information, please see license.txt

frappe.ui.form.on("Tailored Demo", {
	refresh(frm) {
		if (frm.is_new()) return;

		render_status_banner(frm);
		add_review_actions(frm);
		add_whatsapp_action(frm);
	},
});

function render_status_banner(frm) {
	frm.dashboard.clear_headline();
	const status = frm.doc.status || "Pending Review";

	if (status === "Pending Review") {
		frm.dashboard.set_headline_alert(
			__("Pending Review — inspect the requested industry, modules, and estimate, then Accept or Reject."),
			"orange"
		);
		return;
	}

	const reviewer = frappe.utils.escape_html(frm.doc.reviewed_by || "Admin");
	const reviewedOn = frm.doc.reviewed_on
		? frappe.datetime.str_to_user(frm.doc.reviewed_on)
		: "";
	const notesHtml = frm.doc.review_notes
		? `<br><span class="text-muted">${__("Note")}: ${frappe.utils.escape_html(frm.doc.review_notes)}</span>`
		: "";

	if (status === "Accepted") {
		frm.dashboard.set_headline_alert(
			`${__("Accepted")} by <b>${reviewer}</b>${reviewedOn ? ` on ${reviewedOn}` : ""}${notesHtml}`,
			"green"
		);
	} else if (status === "Rejected") {
		frm.dashboard.set_headline_alert(
			`${__("Rejected")} by <b>${reviewer}</b>${reviewedOn ? ` on ${reviewedOn}` : ""}${notesHtml}`,
			"red"
		);
	}
}

function add_review_actions(frm) {
	const status = frm.doc.status || "Pending Review";

	if (status === "Pending Review") {
		const acceptBtn = frm.add_custom_button(__("Accept"), () => {
			open_decision_dialog(frm, "Accepted");
		});
		acceptBtn.addClass("btn-primary");

		const rejectBtn = frm.add_custom_button(__("Reject"), () => {
			open_decision_dialog(frm, "Rejected");
		});
		rejectBtn.addClass("btn-danger");
	} else {
		frm.add_custom_button(__("Reopen for Review"), () => {
			submit_review_decision(frm, "Pending Review", "Reopened for review");
		}, __("Review Actions"));
	}
}

function add_whatsapp_action(frm) {
	const raw = (frm.doc.whatsapp_number || "").trim();
	const digits = raw.replace(/[^0-9]/g, "");
	if (!digits) return;

	frm.add_custom_button(__("Open WhatsApp"), () => {
		const who = frm.doc.full_name || "there";
		const sector = frm.doc.industry_label || frm.doc.industry || "ERPExtra";
		const text = encodeURIComponent(
			`Hello ${who}, regarding your ERPExtra blueprint request (${frm.doc.name}) for ${sector}.`
		);
		window.open(`https://wa.me/${digits}?text=${text}`, "_blank", "noopener,noreferrer");
	}, __("Contact"));
}

function open_decision_dialog(frm, decision) {
	const isReject = decision === "Rejected";
	const summaryHtml = `
		<div style="margin-bottom: 12px; padding: 10px 12px; border: 1px solid var(--border-color); border-radius: 6px; font-size: 13px;">
			<div><b>${__("Company")}:</b> ${frappe.utils.escape_html(frm.doc.company_name || "—")}</div>
			<div><b>${__("Contact")}:</b> ${frappe.utils.escape_html(frm.doc.full_name || "—")} (${frappe.utils.escape_html(frm.doc.email || "")})</div>
			<div><b>${__("Industry")}:</b> ${frappe.utils.escape_html(frm.doc.industry_label || frm.doc.industry || "Custom")}</div>
			<div><b>${__("Modules")}:</b> ${frm.doc.total_items || 0} · <b>${frappe.utils.escape_html(frm.doc.total || "")}</b></div>
		</div>
	`;

	const dialog = new frappe.ui.Dialog({
		title: isReject ? __("Reject Blueprint Request") : __("Accept Blueprint Request"),
		fields: [
			{
				fieldtype: "HTML",
				fieldname: "summary",
				options: summaryHtml,
			},
			{
				fieldtype: "Small Text",
				fieldname: "review_notes",
				label: isReject ? __("Rejection Reason") : __("Review Notes (Optional)"),
				reqd: isReject ? 1 : 0,
				description: isReject
					? __("Required. Explain briefly why this request is being rejected.")
					: __("Optional internal handoff note or assigned architect."),
			},
		],
		primary_action_label: isReject ? __("Confirm Reject") : __("Confirm Accept"),
		primary_action(values) {
			dialog.hide();
			submit_review_decision(frm, decision, values.review_notes || "");
		},
	});

	dialog.show();
}

function submit_review_decision(frm, decision, reviewNotes) {
	frappe.call({
		method: "erpextra_website.erpextra_website.doctype.tailored_demo.tailored_demo.review_tailored_demo",
		type: "POST",
		args: {
			name: frm.doc.name,
			decision,
			review_notes: reviewNotes,
		},
		freeze: true,
		freeze_message: __("Updating request status..."),
		callback(r) {
			if (!r.exc) {
				const indicator =
					decision === "Accepted" ? "green" : decision === "Rejected" ? "red" : "orange";
				frappe.show_alert({
					message: __("Blueprint request {0} marked as {1}", [frm.doc.name, decision]),
					indicator,
				});
				frm.reload_doc();
			}
		},
	});
}
