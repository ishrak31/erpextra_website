"""Web Page CRUD, Web Template schema inspection, block editor saves, and preview tokens."""

import json

import frappe
from frappe import _

from erpextra_website.utils.spa_resolver import clear_spa_routes_cache

from .common import (
	AdminAPIError,
	check_optimistic_concurrency,
	paginate_params,
	parse_json_arg,
	require_admin_access,
	require_doc_permission,
	sign_preview_token,
	validate_route_slug,
	validate_safe_url,
)

PROTECTED_HOME_ROUTES = frozenset({"erpextra"})


def _parse_block_values(raw) -> dict:
	if not raw:
		return {}
	if isinstance(raw, dict):
		return raw
	try:
		parsed = frappe.parse_json(raw)
		return parsed if isinstance(parsed, dict) else {}
	except Exception:
		return {}


def _serialize_template(doc) -> dict:
	"""Convert Web Template fields into root_fields + Table Break groups for schema-driven forms."""
	root_fields = []
	tables = []
	current_table = None

	for f in doc.fields or []:
		if f.fieldtype == "Table Break":
			current_table = {
				"fieldname": f.fieldname,
				"label": f.label or f.fieldname,
				"fields": [],
			}
			tables.append(current_table)
			continue
		if f.fieldtype in ("Section Break", "Column Break"):
			if f.fieldtype == "Section Break":
				current_table = None
			continue

		spec = {
			"fieldname": f.fieldname,
			"label": f.label or f.fieldname,
			"fieldtype": f.fieldtype,
			"options": f.options or "",
			"reqd": bool(f.reqd),
			"default": f.default or "",
		}
		if current_table is not None:
			current_table["fields"].append(spec)
		else:
			root_fields.append(spec)

	return {
		"name": doc.name,
		"module": doc.module or "",
		"type": doc.type or "Section",
		"is_custom": doc.module == "Erpextra Website",
		"root_fields": root_fields,
		"tables": tables,
	}


def list_web_templates():
	require_admin_access("pages", "read")
	names = frappe.get_all(
		"Web Template",
		filters={"type": ["in", ["Section", "Component", ""]]},
		fields=["name", "module", "type"],
		order_by="name asc",
		limit_page_length=200,
	)
	templates = []
	for row in names:
		doc = frappe.get_cached_doc("Web Template", row.name)
		templates.append(_serialize_template(doc))

	# Custom Erpextra Website templates first, then alphabetical
	templates.sort(key=lambda t: (0 if t["is_custom"] else 1, t["name"].lower()))
	return {"ok": True, "data": {"templates": templates}}


def list_pages(filters=None, search="", order_by="modified desc", page=1, page_size=25):
	require_admin_access("pages", "read")
	require_doc_permission("Web Page", "read")

	parsed_filters = parse_json_arg(filters, {})
	page_num, ps, offset = paginate_params(page, page_size)

	db_filters = {}
	published = parsed_filters.get("published")
	if published in (0, 1, "0", "1", True, False):
		db_filters["published"] = int(bool(int(published))) if str(published) in ("0", "1") else int(bool(published))

	or_filters = None
	q = (search or "").strip()
	if q:
		like = f"%{q}%"
		or_filters = {"title": ["like", like], "route": ["like", like], "name": ["like", like]}

	allowed_orders = {
		"modified desc",
		"modified asc",
		"title asc",
		"title desc",
		"route asc",
		"route desc",
		"published desc",
		"published asc",
	}
	safe_order = order_by if order_by in allowed_orders else "modified desc"

	all_matches = frappe.get_list(
		"Web Page",
		filters=db_filters,
		or_filters=or_filters,
		fields=["name", "title", "route", "published", "content_type", "meta_title", "meta_description", "modified", "modified_by"],
		order_by=safe_order,
		limit_page_length=500,
	)
	total = len(all_matches)
	paged = all_matches[offset : offset + ps]

	# Count blocks per page in one query (avoid N+1)
	block_counts = {}
	if paged:
		names = [p.name for p in paged]
		counts = frappe.get_all(
			"Web Page Block",
			filters={"parent": ["in", names], "parenttype": "Web Page"},
			fields=["parent", {"COUNT": "name", "as": "cnt"}],
			group_by="parent",
		)
		block_counts = {c.parent: int(c.cnt or 0) for c in counts}

	rows = [
		{
			"name": p.name,
			"title": p.title or p.name,
			"route": p.route or "",
			"published": bool(p.published),
			"content_type": p.content_type or "Page Builder",
			"blocks_count": block_counts.get(p.name, 0),
			"has_seo": bool(p.meta_title and p.meta_description),
			"is_home": (p.route or "").strip("/") in PROTECTED_HOME_ROUTES,
			"modified": str(p.modified),
			"modified_by": p.modified_by or "",
		}
		for p in paged
	]

	return {"ok": True, "data": {"rows": rows, "total": total, "page": page_num, "page_size": ps}}


def _serialize_page_doc(doc) -> dict:
	blocks = []
	for idx, b in enumerate(doc.page_blocks or [], start=1):
		blocks.append(
			{
				"idx": idx,
				"name": b.name,
				"web_template": b.web_template or "",
				"values": _parse_block_values(b.web_template_values),
				"css_class": b.css_class or "",
				"section_id": b.section_id or "",
				"add_container": bool(b.add_container),
				"add_top_padding": bool(b.add_top_padding),
				"add_bottom_padding": bool(b.add_bottom_padding),
				"add_border_at_top": bool(b.add_border_at_top),
				"add_border_at_bottom": bool(b.add_border_at_bottom),
				"add_shade": bool(b.add_shade),
				"hide_block": bool(b.hide_block),
				"add_background_image": bool(b.add_background_image),
				"background_image": b.background_image or "",
			}
		)

	return {
		"name": doc.name,
		"title": doc.title or "",
		"route": doc.route or "",
		"published": bool(doc.published),
		"content_type": doc.content_type or "Page Builder",
		"meta_title": doc.meta_title or "",
		"meta_description": doc.meta_description or "",
		"meta_image": doc.meta_image or "",
		"is_home": (doc.route or "").strip("/") in PROTECTED_HOME_ROUTES,
		"blocks": blocks,
		"modified": str(doc.modified),
		"modified_by": doc.modified_by or "",
	}


def get_page(name: str):
	require_admin_access("pages", "read")
	doc = frappe.get_doc("Web Page", name)
	require_doc_permission(doc, "read")
	return {"ok": True, "data": _serialize_page_doc(doc)}


def _apply_blocks(doc, blocks_payload: list):
	doc.set("page_blocks", [])
	for entry in blocks_payload:
		if not isinstance(entry, dict):
			continue
		wt = (entry.get("web_template") or "").strip()
		if not wt or not frappe.db.exists("Web Template", wt):
			raise AdminAPIError(
				"validation",
				_("Unknown Web Template: '{0}'.").format(wt or "(empty)"),
				status_code=422,
			)
		values = entry.get("values")
		if isinstance(values, str):
			values = parse_json_arg(values, {})
		if not isinstance(values, dict):
			values = {}

		bg_img = validate_safe_url(entry.get("background_image") or "", field="background_image")

		doc.append(
			"page_blocks",
			{
				"web_template": wt,
				"web_template_values": json.dumps(values, ensure_ascii=False),
				"css_class": str(entry.get("css_class") or "").strip()[:200],
				"section_id": str(entry.get("section_id") or "").strip()[:140],
				"add_container": int(bool(entry.get("add_container", False))),
				"add_top_padding": int(bool(entry.get("add_top_padding", False))),
				"add_bottom_padding": int(bool(entry.get("add_bottom_padding", False))),
				"add_border_at_top": int(bool(entry.get("add_border_at_top", False))),
				"add_border_at_bottom": int(bool(entry.get("add_border_at_bottom", False))),
				"add_shade": int(bool(entry.get("add_shade", False))),
				"hide_block": int(bool(entry.get("hide_block", False))),
				"add_background_image": int(bool(entry.get("add_background_image", False))),
				"background_image": bg_img,
			},
		)


def create_page(data=None):
	require_admin_access("pages", "create")
	require_doc_permission("Web Page", "create")
	payload = parse_json_arg(data, {})

	title = str(payload.get("title") or "").strip()
	if not title:
		raise AdminAPIError(
			"validation",
			_("Page title is required."),
			status_code=422,
			field_errors={"title": _("Enter a page title.")},
		)

	route = validate_route_slug(payload.get("route") or "")
	if frappe.db.exists("Web Page", {"route": route}):
		raise AdminAPIError(
			"validation",
			_("A page with route '/{0}' already exists.").format(route),
			status_code=422,
			field_errors={"route": _("Route '/{0}' is already taken.").format(route)},
		)

	doc = frappe.get_doc(
		{
			"doctype": "Web Page",
			"title": title,
			"route": route,
			"published": int(bool(payload.get("published", False))),
			"content_type": "Page Builder",
			"module": "Erpextra Website",
			"meta_title": str(payload.get("meta_title") or "").strip()[:140],
			"meta_description": str(payload.get("meta_description") or "").strip()[:300],
			"meta_image": validate_safe_url(payload.get("meta_image") or "", field="meta_image"),
		}
	)
	if isinstance(payload.get("blocks"), list):
		_apply_blocks(doc, payload["blocks"])

	doc.insert()
	clear_spa_routes_cache()
	frappe.clear_document_cache("Web Page", doc.name)
	frappe.db.commit()
	return {"ok": True, "data": _serialize_page_doc(doc)}


def save_page(name: str, data=None, modified: str | None = None):
	require_admin_access("pages", "write")
	payload = parse_json_arg(data, {})
	doc = frappe.get_doc("Web Page", name)
	require_doc_permission(doc, "write")
	check_optimistic_concurrency(doc, modified)

	if "title" in payload:
		title = str(payload["title"] or "").strip()
		if not title:
			raise AdminAPIError("validation", _("Page title is required."), status_code=422, field_errors={"title": _("Required.")})
		doc.title = title

	if "route" in payload:
		new_route = validate_route_slug(payload["route"], allow_existing_protected=True)
		if (doc.route or "").strip("/") in PROTECTED_HOME_ROUTES and new_route not in PROTECTED_HOME_ROUTES:
			raise AdminAPIError(
				"validation",
				_("The home page route ('erpextra') cannot be changed."),
				status_code=422,
				field_errors={"route": _("Home page route is fixed to 'erpextra'.")},
			)
		existing = frappe.db.get_value("Web Page", {"route": new_route, "name": ["!=", doc.name]}, "name")
		if existing:
			raise AdminAPIError(
				"validation",
				_("Route '/{0}' is already used by page '{1}'.").format(new_route, existing),
				status_code=422,
				field_errors={"route": _("Already used by '{0}'.").format(existing)},
			)
		doc.route = new_route

	if "published" in payload:
		doc.published = int(bool(payload["published"]))

	if "meta_title" in payload:
		doc.meta_title = str(payload["meta_title"] or "").strip()[:140]
	if "meta_description" in payload:
		doc.meta_description = str(payload["meta_description"] or "").strip()[:300]
	if "meta_image" in payload:
		doc.meta_image = validate_safe_url(payload["meta_image"] or "", field="meta_image")

	if "blocks" in payload and isinstance(payload["blocks"], list):
		doc.content_type = "Page Builder"
		_apply_blocks(doc, payload["blocks"])

	doc.save(ignore_version=False)
	clear_spa_routes_cache()
	frappe.clear_document_cache("Web Page", doc.name)
	frappe.db.commit()
	return {"ok": True, "data": _serialize_page_doc(doc)}


def duplicate_page(name: str, new_title: str = "", new_route: str = ""):
	require_admin_access("pages", "create")
	require_doc_permission("Web Page", "create")
	src = frappe.get_doc("Web Page", name)
	require_doc_permission(src, "read")

	title = (new_title or f"{src.title} (Copy)").strip()
	route = validate_route_slug(new_route or f"{src.route}-copy")
	if frappe.db.exists("Web Page", {"route": route}):
		raise AdminAPIError(
			"validation",
			_("Route '/{0}' already exists.").format(route),
			status_code=422,
			field_errors={"route": _("Choose a unique route.")},
		)

	clone = frappe.copy_doc(src)
	clone.title = title
	clone.route = route
	clone.published = 0
	clone.module = "Erpextra Website"
	clone.insert()
	clear_spa_routes_cache()
	frappe.db.commit()
	return {"ok": True, "data": _serialize_page_doc(clone)}


def delete_page(name: str):
	require_admin_access("pages", "delete")
	doc = frappe.get_doc("Web Page", name)
	require_doc_permission(doc, "delete")
	if (doc.route or "").strip("/") in PROTECTED_HOME_ROUTES:
		raise AdminAPIError("validation", _("The home page cannot be deleted."), status_code=422)
	doc.delete()
	clear_spa_routes_cache()
	frappe.clear_document_cache("Web Page", name)
	frappe.db.commit()
	return {"ok": True, "data": {"deleted": name}}


def create_preview_token(name: str):
	require_admin_access("pages", "read")
	doc = frappe.get_doc("Web Page", name)
	require_doc_permission(doc, "read")
	route = (doc.route or doc.name).strip("/")
	token = sign_preview_token(route)
	return {
		"ok": True,
		"data": {
			"route": route,
			"token": token,
			"preview_url": f"/preview/{route}?token={token}",
			"expires_in": 1800,
		},
	}
