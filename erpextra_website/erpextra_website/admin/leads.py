"""Unified Leads Inbox API for Contact Us and Tailored Demo."""

import csv
import io

import frappe
from frappe import _

from .common import (
	AdminAPIError,
	check_optimistic_concurrency,
	check_rate_limit,
	paginate_params,
	parse_json_arg,
	require_admin_access,
	require_doc_permission,
	sanitize_rich_text,
)

VALID_LEAD_STATUSES = ("New", "Contacted", "Qualified", "Won", "Lost", "Spam")
LEAD_TYPE_TO_DOCTYPE = {
	"contact": "Contact Us",
	"demo": "Tailored Demo",
}


def _csv_safe(value) -> str:
	text = str(value or "")
	if text and text[0] in ("=", "+", "-", "@", "\t", "\r"):
		return f"'{text}"
	return text


def _split_csv_list(raw: str | None) -> list[str]:
	if not raw:
		return []
	return [p.strip() for p in str(raw).split(",") if p.strip()]


def _serialize_contact_row(row) -> dict:
	full_name = f"{row.first_name or ''} {row.last_name or ''}".strip() or row.work_email or row.name
	return {
		"lead_type": "contact",
		"doctype": "Contact Us",
		"name": row.name,
		"contact_name": full_name,
		"company": row.company or "",
		"email": row.work_email or "",
		"phone": "",
		"category": row.query_type or "General Inquiry",
		"summary": row.subject or (row.message or "")[:90],
		"estimate": "",
		"status": row.status or "New",
		"assigned_to": row.assigned_to or "",
		"next_follow_up": str(row.next_follow_up) if row.next_follow_up else "",
		"source_page": row.source_page or "",
		"creation": str(row.creation),
		"modified": str(row.modified),
	}


def _serialize_demo_row(row) -> dict:
	return {
		"lead_type": "demo",
		"doctype": "Tailored Demo",
		"name": row.name,
		"contact_name": row.full_name or row.email or row.name,
		"company": row.company_name or "",
		"email": row.email or "",
		"phone": row.whatsapp_number or "",
		"category": row.industry_label or row.industry or "Tailored Demo",
		"summary": f"{row.total_items or 0} modules · {row.estimated_week or ''}".strip(" ·"),
		"estimate": row.total or "",
		"status": row.status or "New",
		"assigned_to": row.assigned_to or "",
		"next_follow_up": str(row.next_follow_up) if row.next_follow_up else "",
		"source_page": row.source_page or "",
		"creation": str(row.creation),
		"modified": str(row.modified),
	}


def _fetch_filtered_leads(filters: dict, search: str) -> list[dict]:
	lead_type = (filters.get("lead_type") or "all").lower()
	status = (filters.get("status") or "").strip()
	assigned_to = (filters.get("assigned_to") or "").strip()
	date_from = (filters.get("date_from") or "").strip()
	date_to = (filters.get("date_to") or "").strip()
	q = (search or "").strip().lower()

	rows: list[dict] = []

	common_filters = {}
	if status and status in VALID_LEAD_STATUSES:
		common_filters["status"] = status
	if assigned_to == "__unassigned__":
		common_filters["assigned_to"] = ["in", ["", None]]
	elif assigned_to:
		common_filters["assigned_to"] = assigned_to
	if date_from and date_to:
		common_filters["creation"] = ["between", [f"{date_from} 00:00:00", f"{date_to} 23:59:59"]]
	elif date_from:
		common_filters["creation"] = [">=", f"{date_from} 00:00:00"]
	elif date_to:
		common_filters["creation"] = ["<=", f"{date_to} 23:59:59"]

	if lead_type in ("all", "contact"):
		require_doc_permission("Contact Us", "read")
		contacts = frappe.get_list(
			"Contact Us",
			filters=common_filters,
			fields=[
				"name",
				"query_type",
				"first_name",
				"last_name",
				"work_email",
				"company",
				"subject",
				"message",
				"status",
				"assigned_to",
				"next_follow_up",
				"source_page",
				"creation",
				"modified",
			],
			order_by="creation desc",
			limit_page_length=500,
		)
		for c in contacts:
			item = _serialize_contact_row(c)
			if q:
				hay = f"{item['contact_name']} {item['company']} {item['email']} {item['summary']} {c.message or ''} {item['name']}".lower()
				if q not in hay:
					continue
			rows.append(item)

	if lead_type in ("all", "demo"):
		require_doc_permission("Tailored Demo", "read")
		demos = frappe.get_list(
			"Tailored Demo",
			filters=common_filters,
			fields=[
				"name",
				"full_name",
				"company_name",
				"email",
				"whatsapp_number",
				"industry",
				"industry_label",
				"company_size",
				"total_items",
				"estimated_week",
				"currency",
				"total",
				"items",
				"status",
				"assigned_to",
				"next_follow_up",
				"source_page",
				"creation",
				"modified",
			],
			order_by="creation desc",
			limit_page_length=500,
		)
		for d in demos:
			item = _serialize_demo_row(d)
			if q:
				hay = f"{item['contact_name']} {item['company']} {item['email']} {item['category']} {d.items or ''} {item['name']}".lower()
				if q not in hay:
					continue
			rows.append(item)

	return rows


def list_leads(filters=None, search="", order_by="creation desc", page=1, page_size=25):
	require_admin_access("leads", "read")
	parsed_filters = parse_json_arg(filters, {})
	page_num, ps, offset = paginate_params(page, page_size)

	rows = _fetch_filtered_leads(parsed_filters, search)

	# Safe sort
	sort_parts = (order_by or "creation desc").strip().split()
	sort_field = sort_parts[0] if sort_parts else "creation"
	sort_dir = (sort_parts[1].lower() if len(sort_parts) > 1 else "desc") == "desc"
	allowed_sort = {"creation", "contact_name", "company", "status", "next_follow_up", "lead_type"}
	if sort_field not in allowed_sort:
		sort_field = "creation"
		sort_dir = True

	rows.sort(key=lambda r: str(r.get(sort_field) or "").lower(), reverse=sort_dir)

	total = len(rows)
	paged = rows[offset : offset + ps]

	staff = frappe.get_all(
		"User",
		filters={"enabled": 1, "user_type": "System User", "name": ["not in", ["Guest"]]},
		fields=["name", "full_name", "email"],
		order_by="full_name asc",
		limit_page_length=100,
	)

	return {
		"ok": True,
		"data": {
			"rows": paged,
			"total": total,
			"page": page_num,
			"page_size": ps,
			"staff": staff,
			"statuses": list(VALID_LEAD_STATUSES),
		},
	}


def get_lead(lead_type: str, name: str):
	require_admin_access("leads", "read")
	dt = LEAD_TYPE_TO_DOCTYPE.get((lead_type or "").lower())
	if not dt:
		raise AdminAPIError("validation", _("Invalid lead type."), status_code=422)

	doc = frappe.get_doc(dt, name)
	require_doc_permission(doc, "read")

	if dt == "Contact Us":
		detail = {
			"lead_type": "contact",
			"doctype": dt,
			"name": doc.name,
			"query_type": doc.query_type or "",
			"first_name": doc.first_name or "",
			"last_name": doc.last_name or "",
			"contact_name": f"{doc.first_name or ''} {doc.last_name or ''}".strip() or doc.work_email or doc.name,
			"email": doc.work_email or "",
			"company": doc.company or "",
			"subject": doc.subject or "",
			"message": doc.message or "",
			"status": doc.status or "New",
			"assigned_to": doc.assigned_to or "",
			"next_follow_up": str(doc.next_follow_up) if doc.next_follow_up else "",
			"source_page": doc.source_page or "",
			"internal_notes": doc.internal_notes or "",
			"creation": str(doc.creation),
			"modified": str(doc.modified),
			"modified_by": doc.modified_by or "",
		}
	else:
		detail = {
			"lead_type": "demo",
			"doctype": dt,
			"name": doc.name,
			"full_name": doc.full_name or "",
			"contact_name": doc.full_name or doc.email or doc.name,
			"company": doc.company_name or "",
			"email": doc.email or "",
			"whatsapp_number": doc.whatsapp_number or "",
			"industry": doc.industry or "",
			"industry_label": doc.industry_label or "",
			"company_size": doc.company_size or "",
			"total_items": doc.total_items or 0,
			"estimated_week": doc.estimated_week or "",
			"currency": doc.currency or "USD",
			"items": doc.items or "",
			"items_list": _split_csv_list(doc.items),
			"focus_areas": doc.focus_areas or "",
			"focus_areas_list": _split_csv_list(doc.focus_areas),
			"estimated_module_price": doc.estimated_module_price or "",
			"estimated_implementation_cost": doc.estimated_implementation_cost or "",
			"total": doc.total or "",
			"status": doc.status or "New",
			"assigned_to": doc.assigned_to or "",
			"next_follow_up": str(doc.next_follow_up) if doc.next_follow_up else "",
			"source_page": doc.source_page or "",
			"internal_notes": doc.internal_notes or "",
			"creation": str(doc.creation),
			"modified": str(doc.modified),
			"modified_by": doc.modified_by or "",
		}

	return {"ok": True, "data": detail}


def update_lead(lead_type: str, name: str, data=None, modified: str | None = None):
	"""Update workflow fields only; customer inquiry & Tailored Demo quote stay immutable."""
	require_admin_access("leads", "write")
	dt = LEAD_TYPE_TO_DOCTYPE.get((lead_type or "").lower())
	if not dt:
		raise AdminAPIError("validation", _("Invalid lead type."), status_code=422)

	payload = parse_json_arg(data, {})
	doc = frappe.get_doc(dt, name)
	require_doc_permission(doc, "write")
	check_optimistic_concurrency(doc, modified)

	if "status" in payload:
		status = str(payload["status"] or "").strip()
		if status not in VALID_LEAD_STATUSES:
			raise AdminAPIError(
				"validation",
				_("Invalid lead status."),
				status_code=422,
				field_errors={"status": _("Must be one of: {0}").format(", ".join(VALID_LEAD_STATUSES))},
			)
		doc.status = status

	if "assigned_to" in payload:
		assignee = str(payload["assigned_to"] or "").strip()
		if assignee and not frappe.db.exists("User", {"name": assignee, "enabled": 1}):
			raise AdminAPIError(
				"validation",
				_("Assigned user does not exist or is disabled."),
				status_code=422,
				field_errors={"assigned_to": _("Select an active user.")},
			)
		doc.assigned_to = assignee or None

	if "next_follow_up" in payload:
		doc.next_follow_up = payload["next_follow_up"] or None

	if "internal_notes" in payload:
		doc.internal_notes = sanitize_rich_text(payload["internal_notes"])

	doc.save()
	frappe.db.commit()
	return get_lead(lead_type, doc.name)


def bulk_update_leads(items=None, status: str = "", assigned_to=None):
	require_admin_access("leads", "write")
	check_rate_limit("leads_bulk", limit=20, window_seconds=60)
	parsed_items = parse_json_arg(items, [])
	if not isinstance(parsed_items, list) or not parsed_items:
		raise AdminAPIError("validation", _("Select at least one lead."), status_code=422)
	if len(parsed_items) > 100:
		raise AdminAPIError("validation", _("Cannot update more than 100 leads at once."), status_code=422)

	if status and status not in VALID_LEAD_STATUSES:
		raise AdminAPIError("validation", _("Invalid lead status."), status_code=422)

	if assigned_to and assigned_to != "__clear__" and not frappe.db.exists("User", {"name": assigned_to, "enabled": 1}):
		raise AdminAPIError("validation", _("Assigned user not found."), status_code=422)

	updated = 0
	for entry in parsed_items:
		dt = LEAD_TYPE_TO_DOCTYPE.get((entry.get("lead_type") or "").lower())
		name = entry.get("name")
		if not dt or not name or not frappe.db.exists(dt, name):
			continue
		doc = frappe.get_doc(dt, name)
		require_doc_permission(doc, "write")
		if status:
			doc.status = status
		if assigned_to == "__clear__":
			doc.assigned_to = None
		elif assigned_to:
			doc.assigned_to = assigned_to
		doc.save()
		updated += 1

	frappe.db.commit()
	return {"ok": True, "data": {"updated": updated}}


def delete_lead(lead_type: str, name: str):
	require_admin_access("leads", "delete")
	dt = LEAD_TYPE_TO_DOCTYPE.get((lead_type or "").lower())
	if not dt:
		raise AdminAPIError("validation", _("Invalid lead type."), status_code=422)

	doc = frappe.get_doc(dt, name)
	require_doc_permission(doc, "delete")
	doc.delete()
	frappe.db.commit()
	return {"ok": True, "data": {"deleted": name}}


def export_leads_csv(filters=None, search=""):
	require_admin_access("leads", "export")
	check_rate_limit("leads_export", limit=10, window_seconds=60)
	parsed_filters = parse_json_arg(filters, {})
	rows = _fetch_filtered_leads(parsed_filters, search)
	rows.sort(key=lambda r: str(r.get("creation") or ""), reverse=True)

	buf = io.StringIO()
	writer = csv.writer(buf)
	writer.writerow(
		[
			"ID",
			"Type",
			"Contact Name",
			"Company",
			"Email",
			"Phone / WhatsApp",
			"Category / Industry",
			"Summary",
			"Estimate",
			"Status",
			"Assigned To",
			"Next Follow Up",
			"Source Page",
			"Created",
		]
	)
	for r in rows:
		writer.writerow(
			[
				_csv_safe(r["name"]),
				_csv_safe("Tailored Demo" if r["lead_type"] == "demo" else "Contact Us"),
				_csv_safe(r["contact_name"]),
				_csv_safe(r["company"]),
				_csv_safe(r["email"]),
				_csv_safe(r["phone"]),
				_csv_safe(r["category"]),
				_csv_safe(r["summary"]),
				_csv_safe(r["estimate"]),
				_csv_safe(r["status"]),
				_csv_safe(r["assigned_to"]),
				_csv_safe(r["next_follow_up"]),
				_csv_safe(r["source_page"]),
				_csv_safe(r["creation"]),
			]
		)

	return {
		"ok": True,
		"data": {
			"filename": f"erpextra-leads-{frappe.utils.today()}.csv",
			"content": buf.getvalue(),
			"row_count": len(rows),
		},
	}
