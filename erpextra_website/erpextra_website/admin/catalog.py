"""Catalog API: Industry Groups, Industries (with 5 child tables), and Demo Modules & Pricing."""

import frappe
from frappe import _

from erpextra_website.erpextra_website.industry_api import (
	DEMO_MODULE,
	INDUSTRY,
	INDUSTRY_GROUP,
	clear_industry_cache,
	get_industry_matrix,
	normalize_slug,
	normalize_synonyms,
)

from .common import (
	AdminAPIError,
	check_optimistic_concurrency,
	check_rate_limit,
	paginate_params,
	parse_json_arg,
	require_admin_access,
	require_doc_permission,
	validate_safe_url,
)

VALID_TONES = ("forest", "teal", "ocean", "plum", "clay", "amber", "slate", "olive")
VALID_COVERAGES = ("Directory", "Configured", "Flagship")
VALID_MODULE_TYPES = ("Core Module", "Operational", "Industry")
VALID_RELEVANCES = ("Core", "Recommended", "Optional")


# ---------------------------------------------------------------------------
# Industry Groups
# ---------------------------------------------------------------------------


def list_groups():
	require_admin_access("catalog", "read")
	require_doc_permission(INDUSTRY_GROUP, "read")

	groups = frappe.get_list(
		INDUSTRY_GROUP,
		fields=["name", "title", "slug", "sort_order", "tone", "description", "modified", "modified_by"],
		order_by="sort_order asc, title asc",
		limit_page_length=200,
	)

	counts = frappe.get_all(
		INDUSTRY,
		fields=["industry_group", {"COUNT": "name", "as": "cnt"}],
		group_by="industry_group",
	)
	count_map = {c.industry_group: int(c.cnt or 0) for c in counts}

	rows = [
		{
			"name": g.name,
			"title": g.title,
			"slug": g.slug,
			"sort_order": int(g.sort_order or 0),
			"tone": g.tone or "forest",
			"description": g.description or "",
			"industries_count": count_map.get(g.name, 0),
			"modified": str(g.modified),
			"modified_by": g.modified_by or "",
		}
		for g in groups
	]
	return {"ok": True, "data": {"rows": rows, "tones": list(VALID_TONES)}}


def save_group(name: str | None = None, data=None, modified: str | None = None):
	payload = parse_json_arg(data, {})
	is_new = not name

	if is_new:
		require_admin_access("catalog", "create")
		require_doc_permission(INDUSTRY_GROUP, "create")
		title = str(payload.get("title") or "").strip()
		if not title:
			raise AdminAPIError("validation", _("Group title is required."), status_code=422, field_errors={"title": _("Required.")})
		slug = normalize_slug(payload.get("slug") or "", label=_("Group slug"))
		if frappe.db.exists(INDUSTRY_GROUP, slug):
			raise AdminAPIError("validation", _("Group slug already exists."), status_code=422, field_errors={"slug": _("Already exists.")})
		tone = payload.get("tone") or "forest"
		if tone not in VALID_TONES:
			raise AdminAPIError("validation", _("Invalid tone."), status_code=422, field_errors={"tone": _("Invalid tone.")})
		doc = frappe.get_doc(
			{
				"doctype": INDUSTRY_GROUP,
				"title": title,
				"slug": slug,
				"sort_order": int(payload.get("sort_order") or 0),
				"tone": tone,
				"description": str(payload.get("description") or "").strip(),
			}
		)
		doc.insert()
	else:
		require_admin_access("catalog", "write")
		doc = frappe.get_doc(INDUSTRY_GROUP, name)
		require_doc_permission(doc, "write")
		check_optimistic_concurrency(doc, modified)
		if "title" in payload:
			title = str(payload["title"] or "").strip()
			if not title:
				raise AdminAPIError("validation", _("Group title is required."), status_code=422, field_errors={"title": _("Required.")})
			doc.title = title
		if "sort_order" in payload:
			doc.sort_order = int(payload["sort_order"] or 0)
		if "tone" in payload:
			if payload["tone"] not in VALID_TONES:
				raise AdminAPIError("validation", _("Invalid tone."), status_code=422, field_errors={"tone": _("Invalid tone.")})
			doc.tone = payload["tone"]
		if "description" in payload:
			doc.description = str(payload["description"] or "").strip()
		doc.save()

	clear_industry_cache()
	frappe.db.commit()
	return {
		"ok": True,
		"data": {
			"name": doc.name,
			"title": doc.title,
			"slug": doc.slug,
			"sort_order": int(doc.sort_order or 0),
			"tone": doc.tone or "forest",
			"description": doc.description or "",
			"modified": str(doc.modified),
		},
	}


def delete_group(name: str):
	require_admin_access("catalog", "delete")
	doc = frappe.get_doc(INDUSTRY_GROUP, name)
	require_doc_permission(doc, "delete")

	linked = frappe.db.count(INDUSTRY, {"industry_group": name})
	if linked > 0:
		raise AdminAPIError(
			"conflict",
			_("Cannot delete group '{0}' while {1} industries belong to it. Reassign them first.").format(doc.title, linked),
			status_code=409,
		)

	doc.delete()
	clear_industry_cache()
	frappe.db.commit()
	return {"ok": True, "data": {"deleted": name}}


# ---------------------------------------------------------------------------
# Industries
# ---------------------------------------------------------------------------


def list_industries(filters=None, search="", order_by="sort_order asc", page=1, page_size=50):
	require_admin_access("catalog", "read")
	require_doc_permission(INDUSTRY, "read")

	parsed_filters = parse_json_arg(filters, {})
	page_num, ps, offset = paginate_params(page, page_size)

	db_filters = {}
	if parsed_filters.get("industry_group"):
		db_filters["industry_group"] = parsed_filters["industry_group"]
	if parsed_filters.get("coverage") in VALID_COVERAGES:
		db_filters["coverage"] = parsed_filters["coverage"]
	if parsed_filters.get("published") in (0, 1, "0", "1", True, False):
		val = parsed_filters["published"]
		db_filters["published"] = int(bool(int(val))) if str(val) in ("0", "1") else int(bool(val))

	or_filters = None
	q = (search or "").strip()
	if q:
		like = f"%{q}%"
		or_filters = {"title": ["like", like], "slug": ["like", like], "synonyms": ["like", like]}

	allowed_orders = {
		"sort_order asc",
		"sort_order desc",
		"title asc",
		"title desc",
		"modified desc",
		"modified asc",
		"coverage asc",
		"coverage desc",
	}
	safe_order = order_by if order_by in allowed_orders else "sort_order asc, title asc"

	matches = frappe.get_list(
		INDUSTRY,
		filters=db_filters,
		or_filters=or_filters,
		fields=["name", "title", "slug", "industry_group", "coverage", "published", "sort_order", "tagline", "modified", "modified_by"],
		order_by=safe_order,
		limit_page_length=500,
	)
	total = len(matches)
	paged = matches[offset : offset + ps]

	group_titles = {
		g.name: g.title for g in frappe.get_all(INDUSTRY_GROUP, fields=["name", "title"], limit_page_length=200)
	}

	rows = [
		{
			"name": r.name,
			"title": r.title,
			"slug": r.slug,
			"industry_group": r.industry_group,
			"industry_group_title": group_titles.get(r.industry_group, r.industry_group),
			"coverage": r.coverage,
			"published": bool(r.published),
			"sort_order": int(r.sort_order or 0),
			"tagline": r.tagline or "",
			"modified": str(r.modified),
			"modified_by": r.modified_by or "",
		}
		for r in paged
	]

	return {
		"ok": True,
		"data": {
			"rows": rows,
			"total": total,
			"page": page_num,
			"page_size": ps,
			"coverages": list(VALID_COVERAGES),
		},
	}


def _serialize_industry(doc) -> dict:
	first_video_row = next((r for r in (doc.flow_steps or []) if getattr(r, "video_url", "")), None)
	flow_video_url = getattr(doc, "flow_video_url", "") or (
		getattr(first_video_row, "video_url", "") if first_video_row else ""
	)
	flow_video_duration = getattr(doc, "flow_video_duration", "") or (
		getattr(first_video_row, "video_duration", "") if first_video_row else ""
	)
	return {
		"name": doc.name,
		"title": doc.title,
		"slug": doc.slug,
		"industry_group": doc.industry_group,
		"coverage": doc.coverage,
		"published": bool(doc.published),
		"sort_order": int(doc.sort_order or 0),
		"tagline": doc.tagline or "",
		"summary": doc.summary or "",
		"synonyms": doc.synonyms or "",
		"flow_video_url": flow_video_url,
		"flow_video_duration": flow_video_duration,
		"meta_title": doc.meta_title or "",
		"meta_description": doc.meta_description or "",
		"challenges": [{"challenge": r.challenge or "", "solution": r.solution or ""} for r in doc.challenges or []],
		"modules": [
			{"module": r.module or "", "relevance": r.relevance or "Recommended", "why": r.why or ""}
			for r in doc.modules or []
		],
		"flow_steps": [
			{
				"step_title": r.step_title or "",
				"module": r.module or "",
				"documents": r.documents or "",
				"detail": r.detail or "",
				"video_url": getattr(r, "video_url", "") or "",
				"video_duration": getattr(r, "video_duration", "") or "",
			}
			for r in doc.flow_steps or []
		],
		"kpis": [
			{
				"kpi_label": r.kpi_label or "",
				"sample_value": r.sample_value or "",
				"unit": r.unit or "",
				"description": r.description or "",
			}
			for r in doc.kpis or []
		],
		"faqs": [{"question": r.question or "", "answer": r.answer or ""} for r in doc.faqs or []],
		"modified": str(doc.modified),
		"modified_by": doc.modified_by or "",
	}


def get_industry_detail(name: str):
	require_admin_access("catalog", "read")
	doc = frappe.get_doc(INDUSTRY, name)
	require_doc_permission(doc, "read")
	return {"ok": True, "data": _serialize_industry(doc)}


def save_industry(name: str | None = None, data=None, modified: str | None = None):
	payload = parse_json_arg(data, {})
	is_new = not name

	if is_new:
		require_admin_access("catalog", "create")
		require_doc_permission(INDUSTRY, "create")
		title = str(payload.get("title") or "").strip()
		if not title:
			raise AdminAPIError("validation", _("Industry title is required."), status_code=422, field_errors={"title": _("Required.")})
		slug = normalize_slug(payload.get("slug") or "", label=_("Industry slug"))
		if frappe.db.exists(INDUSTRY, slug):
			raise AdminAPIError("validation", _("Slug already exists."), status_code=422, field_errors={"slug": _("Already exists.")})
		doc = frappe.get_doc({"doctype": INDUSTRY, "title": title, "slug": slug})
	else:
		require_admin_access("catalog", "write")
		doc = frappe.get_doc(INDUSTRY, name)
		require_doc_permission(doc, "write")
		check_optimistic_concurrency(doc, modified)

	if "title" in payload:
		title = str(payload["title"] or "").strip()
		if not title:
			raise AdminAPIError("validation", _("Industry title is required."), status_code=422, field_errors={"title": _("Required.")})
		doc.title = title

	if "industry_group" in payload:
		grp = str(payload["industry_group"] or "").strip()
		if not grp or not frappe.db.exists(INDUSTRY_GROUP, grp):
			raise AdminAPIError("validation", _("Select a valid Industry Group."), status_code=422, field_errors={"industry_group": _("Required.")})
		doc.industry_group = grp

	if "coverage" in payload:
		if payload["coverage"] not in VALID_COVERAGES:
			raise AdminAPIError("validation", _("Invalid coverage level."), status_code=422, field_errors={"coverage": _("Invalid value.")})
		doc.coverage = payload["coverage"]

	if "published" in payload:
		doc.published = int(bool(payload["published"]))
	if "sort_order" in payload:
		doc.sort_order = int(payload["sort_order"] or 0)
	if "tagline" in payload:
		doc.tagline = str(payload["tagline"] or "").strip()[:160]
	if "summary" in payload:
		doc.summary = str(payload["summary"] or "").strip()
	clean_flow_video_url = (
		validate_safe_url(payload.get("flow_video_url") or "", field="flow_video_url")
		if "flow_video_url" in payload
		else None
	)
	clean_flow_video_dur = (
		str(payload.get("flow_video_duration") or "").strip()[:20]
		if "flow_video_duration" in payload
		else None
	)

	if "synonyms" in payload:
		doc.synonyms = normalize_synonyms(payload["synonyms"])
	if clean_flow_video_url is not None and frappe.get_meta(INDUSTRY).has_field("flow_video_url"):
		doc.flow_video_url = clean_flow_video_url
	if clean_flow_video_dur is not None and frappe.get_meta(INDUSTRY).has_field("flow_video_duration"):
		doc.flow_video_duration = clean_flow_video_dur
	if "meta_title" in payload:
		doc.meta_title = str(payload["meta_title"] or "").strip()[:70]
	if "meta_description" in payload:
		doc.meta_description = str(payload["meta_description"] or "").strip()

	if isinstance(payload.get("challenges"), list):
		doc.set("challenges", [])
		for r in payload["challenges"]:
			if not (r.get("challenge") or r.get("solution")):
				continue
			doc.append("challenges", {"challenge": str(r.get("challenge") or "").strip(), "solution": str(r.get("solution") or "").strip()})

	if isinstance(payload.get("modules"), list):
		doc.set("modules", [])
		for r in payload["modules"]:
			mod = str(r.get("module") or "").strip()
			if not mod:
				continue
			rel = r.get("relevance") or "Recommended"
			if rel not in VALID_RELEVANCES:
				rel = "Recommended"
			doc.append("modules", {"module": mod, "relevance": rel, "why": str(r.get("why") or "").strip()})

	if isinstance(payload.get("flow_steps"), list):
		doc.set("flow_steps", [])
		for idx, r in enumerate(payload["flow_steps"]):
			step_title = str(r.get("step_title") or "").strip()
			if not step_title:
				continue
			step_video = validate_safe_url(r.get("video_url") or "", field="video_url")
			step_dur = str(r.get("video_duration") or "").strip()[:30]
			if idx == 0 and clean_flow_video_url is not None:
				step_video = clean_flow_video_url
			if idx == 0 and clean_flow_video_dur is not None:
				step_dur = clean_flow_video_dur
			doc.append(
				"flow_steps",
				{
					"step_title": step_title,
					"module": str(r.get("module") or "").strip() or None,
					"documents": str(r.get("documents") or "").strip(),
					"detail": str(r.get("detail") or "").strip(),
					"video_url": step_video,
					"video_duration": step_dur,
				},
			)

	if isinstance(payload.get("kpis"), list):
		doc.set("kpis", [])
		for r in payload["kpis"]:
			lbl = str(r.get("kpi_label") or "").strip()
			if not lbl:
				continue
			doc.append(
				"kpis",
				{
					"kpi_label": lbl,
					"sample_value": str(r.get("sample_value") or "").strip(),
					"unit": str(r.get("unit") or "").strip(),
					"description": str(r.get("description") or "").strip(),
				},
			)

	if isinstance(payload.get("faqs"), list):
		doc.set("faqs", [])
		for r in payload["faqs"]:
			if not (r.get("question") or r.get("answer")):
				continue
			doc.append("faqs", {"question": str(r.get("question") or "").strip(), "answer": str(r.get("answer") or "").strip()})

	if is_new:
		doc.insert()
	else:
		doc.save(ignore_version=False)

	clear_industry_cache()
	frappe.db.commit()
	return {"ok": True, "data": _serialize_industry(doc)}


def delete_industry(name: str):
	require_admin_access("catalog", "delete")
	doc = frappe.get_doc(INDUSTRY, name)
	require_doc_permission(doc, "delete")
	doc.delete()
	clear_industry_cache()
	frappe.db.commit()
	return {"ok": True, "data": {"deleted": name}}


def get_coverage_matrix():
	require_admin_access("catalog", "read")
	return {"ok": True, "data": get_industry_matrix()}


# ---------------------------------------------------------------------------
# Demo Modules & Pricing
# ---------------------------------------------------------------------------


def list_modules():
	require_admin_access("catalog", "read")
	require_doc_permission(DEMO_MODULE, "read")

	rows = frappe.get_list(
		DEMO_MODULE,
		fields=[
			"name",
			"module_name",
			"module_type",
			"implementation_duration",
			"module_price",
			"implementation_cost",
			"pricing_currency",
			"modified",
			"modified_by",
		],
		order_by="module_type asc, module_name asc",
		limit_page_length=200,
	)

	# Usage count across industries
	usage = frappe.get_all(
		"ERPEXTRA Industry Module",
		fields=["module", {"COUNT": "name", "as": "cnt"}],
		group_by="module",
	)
	usage_map = {u.module: int(u.cnt or 0) for u in usage}

	currencies = frappe.get_all(
		"Currency",
		filters={"enabled": 1},
		fields=["name", "symbol"],
		order_by="name asc",
		limit_page_length=100,
	)

	return {
		"ok": True,
		"data": {
			"rows": [
				{
					"name": r.name,
					"module_name": r.module_name or r.name,
					"module_type": r.module_type or "Operational",
					"implementation_duration": int(r.implementation_duration or 0),
					"module_price": float(r.module_price or 0),
					"implementation_cost": float(r.implementation_cost or 0),
					"pricing_currency": r.pricing_currency or "USD",
					"industries_count": usage_map.get(r.name, 0),
					"modified": str(r.modified),
					"modified_by": r.modified_by or "",
				}
				for r in rows
			],
			"module_types": list(VALID_MODULE_TYPES),
			"currencies": currencies,
		},
	}


def save_module(name: str | None = None, data=None, modified: str | None = None):
	payload = parse_json_arg(data, {})
	is_new = not name

	def _parse_non_neg_float(val, field):
		try:
			num = float(val or 0)
		except (TypeError, ValueError):
			raise AdminAPIError("validation", _("Must be a valid number."), status_code=422, field_errors={field: _("Invalid number.")})
		if num < 0:
			raise AdminAPIError("validation", _("Value cannot be negative."), status_code=422, field_errors={field: _("Must be >= 0.")})
		return num

	def _parse_non_neg_int(val, field):
		try:
			num = int(val or 0)
		except (TypeError, ValueError):
			raise AdminAPIError("validation", _("Must be a whole number."), status_code=422, field_errors={field: _("Invalid integer.")})
		if num < 0:
			raise AdminAPIError("validation", _("Duration cannot be negative."), status_code=422, field_errors={field: _("Must be >= 0.")})
		return num

	if is_new:
		require_admin_access("catalog", "create")
		require_doc_permission(DEMO_MODULE, "create")
		mod_name = str(payload.get("module_name") or "").strip()
		if not mod_name:
			raise AdminAPIError("validation", _("Module name is required."), status_code=422, field_errors={"module_name": _("Required.")})
		if frappe.db.exists(DEMO_MODULE, mod_name):
			raise AdminAPIError("validation", _("Module already exists."), status_code=422, field_errors={"module_name": _("Already exists.")})
		mod_type = payload.get("module_type") or "Operational"
		if mod_type not in VALID_MODULE_TYPES:
			raise AdminAPIError("validation", _("Invalid module type."), status_code=422, field_errors={"module_type": _("Invalid value.")})
		doc = frappe.get_doc(
			{
				"doctype": DEMO_MODULE,
				"module_name": mod_name,
				"module_type": mod_type,
				"implementation_duration": _parse_non_neg_int(payload.get("implementation_duration"), "implementation_duration"),
				"module_price": _parse_non_neg_float(payload.get("module_price"), "module_price"),
				"implementation_cost": _parse_non_neg_float(payload.get("implementation_cost"), "implementation_cost"),
				"pricing_currency": str(payload.get("pricing_currency") or "USD").strip().upper(),
			}
		)
		doc.insert()
	else:
		require_admin_access("catalog", "write")
		doc = frappe.get_doc(DEMO_MODULE, name)
		require_doc_permission(doc, "write")
		check_optimistic_concurrency(doc, modified)
		if "module_type" in payload:
			if payload["module_type"] not in VALID_MODULE_TYPES:
				raise AdminAPIError("validation", _("Invalid module type."), status_code=422, field_errors={"module_type": _("Invalid value.")})
			doc.module_type = payload["module_type"]
		if "implementation_duration" in payload:
			doc.implementation_duration = _parse_non_neg_int(payload["implementation_duration"], "implementation_duration")
		if "module_price" in payload:
			doc.module_price = _parse_non_neg_float(payload["module_price"], "module_price")
		if "implementation_cost" in payload:
			doc.implementation_cost = _parse_non_neg_float(payload["implementation_cost"], "implementation_cost")
		if "pricing_currency" in payload:
			cur = str(payload["pricing_currency"] or "USD").strip().upper()
			if not frappe.db.exists("Currency", cur):
				raise AdminAPIError("validation", _("Unknown currency: {0}.").format(cur), status_code=422, field_errors={"pricing_currency": _("Unknown currency.")})
			doc.pricing_currency = cur
		doc.save()

	clear_industry_cache()
	frappe.db.commit()
	return {
		"ok": True,
		"data": {
			"name": doc.name,
			"module_name": doc.module_name,
			"module_type": doc.module_type,
			"implementation_duration": int(doc.implementation_duration or 0),
			"module_price": float(doc.module_price or 0),
			"implementation_cost": float(doc.implementation_cost or 0),
			"pricing_currency": doc.pricing_currency or "USD",
			"modified": str(doc.modified),
		},
	}


def bulk_update_modules(updates=None):
	require_admin_access("catalog", "write")
	check_rate_limit("modules_bulk", limit=20, window_seconds=60)
	parsed = parse_json_arg(updates, [])
	if not isinstance(parsed, list) or not parsed:
		raise AdminAPIError("validation", _("No module updates provided."), status_code=422)

	updated = 0
	for item in parsed:
		name = item.get("name")
		if not name or not frappe.db.exists(DEMO_MODULE, name):
			continue
		doc = frappe.get_doc(DEMO_MODULE, name)
		require_doc_permission(doc, "write")
		if "module_price" in item:
			val = float(item["module_price"] or 0)
			if val < 0:
				raise AdminAPIError("validation", _("Prices must be non-negative."), status_code=422)
			doc.module_price = val
		if "implementation_cost" in item:
			val = float(item["implementation_cost"] or 0)
			if val < 0:
				raise AdminAPIError("validation", _("Costs must be non-negative."), status_code=422)
			doc.implementation_cost = val
		if "implementation_duration" in item:
			val = int(item["implementation_duration"] or 0)
			if val < 0:
				raise AdminAPIError("validation", _("Durations must be non-negative."), status_code=422)
			doc.implementation_duration = val
		if "pricing_currency" in item and item["pricing_currency"]:
			cur = str(item["pricing_currency"]).strip().upper()
			if not frappe.db.exists("Currency", cur):
				raise AdminAPIError("validation", _("Unknown currency: {0}.").format(cur), status_code=422)
			doc.pricing_currency = cur
		doc.save()
		updated += 1

	clear_industry_cache()
	frappe.db.commit()
	return {"ok": True, "data": {"updated": updated}}


def delete_module(name: str):
	require_admin_access("catalog", "delete")
	doc = frappe.get_doc(DEMO_MODULE, name)
	require_doc_permission(doc, "delete")

	used = frappe.db.count("ERPEXTRA Industry Module", {"module": name})
	if used > 0:
		raise AdminAPIError(
			"conflict",
			_("Cannot delete '{0}' because {1} industries reference it.").format(doc.module_name or name, used),
			status_code=409,
		)

	doc.delete()
	clear_industry_cache()
	frappe.db.commit()
	return {"ok": True, "data": {"deleted": name}}
