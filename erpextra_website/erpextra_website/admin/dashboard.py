"""Dashboard aggregations and permission-aware global search."""

import re
from decimal import Decimal

import frappe
from frappe.utils import add_days, now_datetime

from .common import (
	MANAGED_ADMIN_ROLES,
	compute_permissions,
	get_user_roles,
	require_admin_access,
)

TRACKED_DOCTYPES = (
	"Web Page",
	"ERPEXTRA Industry",
	"ERPEXTRA Industry Group",
	"EPPEXTRA Modules for Demo",
	"Contact Us",
	"Tailored Demo",
	"Website Settings",
	"ERPEXTRA Site Setting",
)

MONEY_NUM_RE = re.compile(r"[^0-9.\-]")


def _parse_money_value(raw: str | None) -> Decimal:
	if not raw:
		return Decimal("0")
	cleaned = MONEY_NUM_RE.sub("", str(raw))
	try:
		return Decimal(cleaned) if cleaned else Decimal("0")
	except Exception:
		return Decimal("0")


def _safe_csrf_token() -> str:
	try:
		if getattr(frappe.local, "session_obj", None):
			return frappe.sessions.get_csrf_token()
	except Exception:
		pass
	return getattr(getattr(frappe.local, "session", None), "csrf_token", "") or ""


def get_session_info():
	"""Return current authenticated user, roles, and exact permission matrix."""
	user = frappe.session.user
	if not user or user == "Guest":
		return {
			"authenticated": False,
			"has_access": False,
			"user": None,
			"roles": [],
			"permissions": {},
			"csrf_token": _safe_csrf_token(),
		}

	roles = sorted(get_user_roles(user) & set(MANAGED_ADMIN_ROLES))
	perms = compute_permissions(user)
	has_access = bool(roles)
	user_doc = frappe.db.get_value(
		"User",
		user,
		["name", "full_name", "email", "user_image"],
		as_dict=True,
	) or {"name": user, "full_name": user, "email": user, "user_image": ""}

	return {
		"authenticated": True,
		"has_access": has_access,
		"user": user_doc,
		"roles": roles,
		"permissions": perms,
		"csrf_token": _safe_csrf_token(),
	}


def get_dashboard_summary():
	require_admin_access("dashboard", "read")
	perms = compute_permissions()

	now = now_datetime()
	since_7d = add_days(now, -7)
	since_30d = add_days(now, -30)

	data = {
		"leads": None,
		"content": None,
		"recent_activity": [],
		"system": {
			"site": frappe.local.site,
			"frappe_version": frappe.__version__,
			"app_version": frappe.get_attr("erpextra_website.__version__") or "0.0.1",
			"youtube_configured": bool(
				getattr(frappe.conf, "youtube_data_api_key", None)
				or getattr(frappe.conf, "youtube_api_key", None)
			),
			"two_factor_enabled": bool(frappe.db.get_single_value("System Settings", "enable_two_factor_auth")),
		},
	}

	if perms["leads"]["read"]:
		contact_7d = frappe.db.count("Contact Us", {"creation": [">=", since_7d]})
		contact_30d = frappe.db.count("Contact Us", {"creation": [">=", since_30d]})
		demo_7d = frappe.db.count("Tailored Demo", {"creation": [">=", since_7d]})
		demo_30d = frappe.db.count("Tailored Demo", {"creation": [">=", since_30d]})

		statuses = ("New", "Contacted", "Qualified", "Won", "Lost", "Spam")
		by_status = {s: 0 for s in statuses}
		for dt in ("Contact Us", "Tailored Demo"):
			rows = frappe.get_all(dt, fields=["status", {"COUNT": "name", "as": "cnt"}], group_by="status")
			for row in rows:
				key = row.status or "New"
				by_status[key] = by_status.get(key, 0) + int(row.cnt or 0)

		demo_rows = frappe.get_all(
			"Tailored Demo",
			filters={"status": ["!=", "Spam"]},
			fields=["currency", "total", "status"],
			limit_page_length=500,
		)
		pipeline_by_currency: dict[str, Decimal] = {}
		for r in demo_rows:
			cur = (r.currency or "USD").upper()
			pipeline_by_currency[cur] = pipeline_by_currency.get(cur, Decimal("0")) + _parse_money_value(r.total)

		data["leads"] = {
			"new_7d": contact_7d + demo_7d,
			"new_30d": contact_30d + demo_30d,
			"contact_total": frappe.db.count("Contact Us"),
			"demo_total": frappe.db.count("Tailored Demo"),
			"unactioned_new": by_status["New"],
			"by_status": by_status,
			"demo_pipeline": [
				{"currency": cur, "amount": float(val)}
				for cur, val in sorted(pipeline_by_currency.items())
			],
		}

	if perms["pages"]["read"] or perms["catalog"]["read"]:
		pages_published = frappe.db.count("Web Page", {"published": 1})
		pages_draft = frappe.db.count("Web Page", {"published": 0})
		ind_published = frappe.db.count("ERPEXTRA Industry", {"published": 1})
		ind_draft = frappe.db.count("ERPEXTRA Industry", {"published": 0})
		modules_total = frappe.db.count("EPPEXTRA Modules for Demo")
		groups_total = frappe.db.count("ERPEXTRA Industry Group")
		media_total = frappe.db.count("File", {"is_folder": 0})

		data["content"] = {
			"pages_published": pages_published,
			"pages_unpublished": pages_draft,
			"industries_published": ind_published,
			"industries_unpublished": ind_draft,
			"industry_groups": groups_total,
			"demo_modules": modules_total,
			"media_files": media_total,
		}

	if perms["audit"]["read"] or perms["pages"]["read"]:
		versions = frappe.get_all(
			"Version",
			filters={"ref_doctype": ["in", list(TRACKED_DOCTYPES)]},
			fields=["name", "ref_doctype", "docname", "owner", "creation"],
			order_by="creation desc",
			limit_page_length=10,
		)
		data["recent_activity"] = [
			{
				"name": v.name,
				"doctype": v.ref_doctype,
				"docname": v.docname,
				"user": v.owner,
				"creation": str(v.creation),
			}
			for v in versions
		]

	return {"ok": True, "data": data}


def global_search(query: str = ""):
	"""Permission-scoped quick search for the admin ⌘K palette."""
	require_admin_access("dashboard", "read")
	q = (query or "").strip()
	if len(q) < 2:
		return {"ok": True, "data": {"results": []}}

	like = f"%{q}%"
	perms = compute_permissions()
	results = []

	if perms["pages"]["read"]:
		pages = frappe.get_all(
			"Web Page",
			or_filters={"title": ["like", like], "route": ["like", like], "name": ["like", like]},
			fields=["name", "title", "route", "published"],
			limit_page_length=6,
		)
		for p in pages:
			results.append(
				{
					"category": "Page",
					"title": p.title or p.name,
					"subtitle": f"/{p.route or ''}",
					"badge": "Published" if p.published else "Draft",
					"to": f"/admin/pages/{p.name}",
				}
			)

	if perms["catalog"]["read"]:
		industries = frappe.get_all(
			"ERPEXTRA Industry",
			or_filters={"title": ["like", like], "slug": ["like", like], "synonyms": ["like", like]},
			fields=["name", "title", "slug", "coverage", "published"],
			limit_page_length=6,
		)
		for ind in industries:
			results.append(
				{
					"category": "Industry",
					"title": ind.title,
					"subtitle": f"/industries/{ind.slug}",
					"badge": ind.coverage,
					"to": f"/admin/catalog/industries/{ind.name}",
				}
			)

		modules = frappe.get_all(
			"EPPEXTRA Modules for Demo",
			or_filters={"module_name": ["like", like], "module_type": ["like", like]},
			fields=["name", "module_name", "module_type"],
			limit_page_length=5,
		)
		for mod in modules:
			results.append(
				{
					"category": "Demo Module",
					"title": mod.module_name or mod.name,
					"subtitle": mod.module_type or "",
					"badge": "Pricing",
					"to": "/admin/catalog/modules",
				}
			)

	if perms["leads"]["read"]:
		demos = frappe.get_all(
			"Tailored Demo",
			or_filters={"full_name": ["like", like], "company_name": ["like", like], "email": ["like", like], "name": ["like", like]},
			fields=["name", "full_name", "company_name", "email", "status"],
			limit_page_length=5,
		)
		for d in demos:
			results.append(
				{
					"category": "Demo Lead",
					"title": d.full_name or d.email,
					"subtitle": d.company_name or d.email,
					"badge": d.status or "New",
					"to": f"/admin/leads?type=demo&id={d.name}",
				}
			)

		contacts = frappe.get_all(
			"Contact Us",
			or_filters={"first_name": ["like", like], "last_name": ["like", like], "work_email": ["like", like], "company": ["like", like], "subject": ["like", like]},
			fields=["name", "first_name", "last_name", "work_email", "company", "status"],
			limit_page_length=5,
		)
		for c in contacts:
			full = f"{c.first_name or ''} {c.last_name or ''}".strip() or c.work_email or c.name
			results.append(
				{
					"category": "Contact Lead",
					"title": full,
					"subtitle": c.company or c.work_email or "",
					"badge": c.status or "New",
					"to": f"/admin/leads?type=contact&id={c.name}",
				}
			)

	if perms["media"]["read"]:
		files = frappe.get_all(
			"File",
			filters={"is_folder": 0},
			or_filters={"file_name": ["like", like], "file_url": ["like", like]},
			fields=["name", "file_name", "file_url"],
			limit_page_length=4,
		)
		for f in files:
			results.append(
				{
					"category": "Media",
					"title": f.file_name or f.name,
					"subtitle": f.file_url or "",
					"badge": "File",
					"to": "/admin/media",
				}
			)

	return {"ok": True, "data": {"results": results[:20]}}
