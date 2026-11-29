"""Public, read-only Industries API for the Vue SPA.

Endpoints (all guest, GET only):
- get_industry_catalog: groups -> industries; powers mega menu, hub, search, home teaser.
- get_industry: one published industry with child tables and resolved module pricing.
- get_industry_matrix: industry x module relevance grid.

Catalog and matrix are cached in Redis and invalidated whenever an industry, group,
or demo module changes (see doctype controllers and hooks.doc_events).
"""

import re

import frappe
from frappe import _

INDUSTRY = "ERPEXTRA Industry"
INDUSTRY_GROUP = "ERPEXTRA Industry Group"
INDUSTRY_MODULE = "ERPEXTRA Industry Module"
DEMO_MODULE = "EPPEXTRA Modules for Demo"

CATALOG_CACHE_KEY = "erpextra_website:industry_catalog"
MATRIX_CACHE_KEY = "erpextra_website:industry_matrix"
MODULES_CACHE_KEY = "erpextra_website:demo_modules"

SLUG_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
SLUG_MAX_LENGTH = 80
PAGE_COVERAGE = ("Flagship", "Configured")
RELEVANCE_RANK = {"Core": 0, "Recommended": 1, "Optional": 2}
MODULE_TYPE_RANK = {"Core Module": 0, "Operational": 1, "Industry": 2}
MAX_RELATED = 4


# ---------------------------------------------------------------------------
# Shared helpers (also used by doctype controllers)
# ---------------------------------------------------------------------------


def is_valid_slug(value) -> bool:
	return isinstance(value, str) and 0 < len(value) <= SLUG_MAX_LENGTH and bool(SLUG_RE.match(value))


def normalize_slug(value, label="Slug") -> str:
	slug = (value or "").strip().lower()
	if not is_valid_slug(slug):
		frappe.throw(
			_("{0} must use lowercase letters, numbers and single hyphens (max {1} characters).").format(
				label, SLUG_MAX_LENGTH
			),
			frappe.ValidationError,
		)
	return slug


def split_synonyms(value) -> list[str]:
	if not value:
		return []
	seen, result = set(), []
	for term in re.split(r"[,\n]", value):
		term = " ".join(term.split()).lower()
		if term and term not in seen:
			seen.add(term)
			result.append(term)
	return result


def normalize_synonyms(value) -> str:
	return ", ".join(split_synonyms(value))


def split_list(value) -> list[str]:
	return [part.strip() for part in (value or "").split(",") if part.strip()]


def clear_industry_cache(*args, **kwargs):
	"""Safe to use directly as a doc_events hook (accepts doc, method)."""
	frappe.cache.delete_value([CATALOG_CACHE_KEY, MATRIX_CACHE_KEY, MODULES_CACHE_KEY])


# ---------------------------------------------------------------------------
# Catalog
# ---------------------------------------------------------------------------


@frappe.whitelist(allow_guest=True, methods=["GET"])
def get_industry_catalog():
	return frappe.cache.get_value(CATALOG_CACHE_KEY, generator=_build_catalog)


def _build_catalog():
	groups = frappe.get_all(
		INDUSTRY_GROUP,
		fields=["name", "title", "slug", "tone", "description"],
		order_by="sort_order asc, title asc",
	)
	industries = frappe.get_all(
		INDUSTRY,
		filters={"published": 1},
		fields=["slug", "title", "tagline", "coverage", "synonyms", "industry_group"],
		order_by="sort_order asc, title asc",
	)

	by_group: dict[str, list] = {}
	for row in industries:
		by_group.setdefault(row.industry_group, []).append(_industry_card(row))

	result = []
	for group in groups:
		items = by_group.get(group.name)
		if not items:
			continue
		result.append(
			{
				"slug": group.slug,
				"title": group.title,
				"tone": group.tone or "forest",
				"description": group.description or "",
				"industries": items,
			}
		)

	return {"groups": result, "total": sum(len(g["industries"]) for g in result)}


def _industry_card(row) -> dict:
	return {
		"slug": row.slug,
		"title": row.title,
		"tagline": row.tagline or "",
		"coverage": row.coverage,
		"has_page": row.coverage in PAGE_COVERAGE,
		"synonyms": split_synonyms(row.synonyms),
	}


# ---------------------------------------------------------------------------
# Single industry
# ---------------------------------------------------------------------------


@frappe.whitelist(allow_guest=True, methods=["GET"])
def get_industry(slug=None):
	slug = (slug or "").strip().lower()
	if not is_valid_slug(slug) or not frappe.db.exists(INDUSTRY, {"name": slug, "published": 1}):
		frappe.throw(_("Industry not found"), frappe.DoesNotExistError)

	doc = frappe.get_doc(INDUSTRY, slug)
	group = frappe.db.get_value(INDUSTRY_GROUP, doc.industry_group, ["slug", "title", "tone"], as_dict=True) or {}

	first_step_with_video = next(
		(r for r in (doc.flow_steps or []) if (getattr(r, "video_url", None) or "").strip()),
		None,
	)
	top_video_url = (getattr(doc, "flow_video_url", None) or "").strip() or (
		(getattr(first_step_with_video, "video_url", None) or "").strip() if first_step_with_video else ""
	)
	top_video_duration = (getattr(doc, "flow_video_duration", None) or "").strip() or (
		(getattr(first_step_with_video, "video_duration", None) or "").strip() if first_step_with_video else ""
	)

	return {
		"industry": {
			"slug": doc.slug,
			"title": doc.title,
			"tagline": doc.tagline or "",
			"summary": doc.summary or "",
			"coverage": doc.coverage,
			"has_page": doc.coverage in PAGE_COVERAGE,
			"flow_video_url": top_video_url,
			"flow_video_duration": top_video_duration,
			"meta_title": doc.meta_title or f"{doc.title} ERP | ERPExtra",
			"meta_description": doc.meta_description or doc.tagline or "",
			"group": {
				"slug": group.get("slug", ""),
				"title": group.get("title", ""),
				"tone": group.get("tone") or "forest",
			},
		},
		"challenges": [{"challenge": r.challenge, "solution": r.solution} for r in doc.challenges],
		"modules": _resolve_modules(doc.modules),
		"flow_steps": [
			{
				"title": r.step_title,
				"module": r.module or "",
				"documents": split_list(r.documents),
				"detail": r.detail or "",
				"video_url": (getattr(r, "video_url", None) or "").strip(),
				"video_duration": (getattr(r, "video_duration", None) or "").strip(),
			}
			for r in doc.flow_steps
		],
		"kpis": [
			{
				"label": r.kpi_label,
				"sample_value": r.sample_value or "",
				"unit": r.unit or "",
				"description": r.description or "",
			}
			for r in doc.kpis
		],
		"faqs": [{"question": r.question, "answer": r.answer} for r in doc.faqs],
		"related": _related_industries(doc),
	}


def _resolve_modules(rows) -> list[dict]:
	names = [r.module for r in rows if r.module]
	if not names:
		return []

	details = {
		m.name: m
		for m in frappe.get_all(
			DEMO_MODULE,
			filters={"name": ["in", names]},
			fields=[
				"name",
				"module_name",
				"module_type",
				"module_price",
				"implementation_cost",
				"implementation_duration",
				"pricing_currency",
			],
		)
	}

	modules = []
	for r in rows:
		info = details.get(r.module)
		if not info:
			continue  # link target deleted; skip rather than render a broken card
		modules.append(
			{
				"module": info.name,
				"module_name": info.module_name or info.name,
				"module_type": info.module_type or "",
				"relevance": r.relevance,
				"why": r.why or "",
				"module_price": info.module_price or 0,
				"implementation_cost": info.implementation_cost or 0,
				"implementation_days": info.implementation_duration or 0,
				"currency": info.pricing_currency or "USD",
			}
		)

	modules.sort(key=lambda m: RELEVANCE_RANK.get(m["relevance"], 99))
	return modules


def _related_industries(doc) -> list[dict]:
	rows = frappe.get_all(
		INDUSTRY,
		filters={"published": 1, "industry_group": doc.industry_group, "name": ["!=", doc.name]},
		fields=["slug", "title", "tagline", "coverage", "synonyms"],
		order_by="sort_order asc, title asc",
	)
	cards = [_industry_card(r) for r in rows]
	cards.sort(key=lambda c: not c["has_page"])  # stable: pages first, original order kept
	return cards[:MAX_RELATED]


# ---------------------------------------------------------------------------
# Industry x Module matrix
# ---------------------------------------------------------------------------


@frappe.whitelist(allow_guest=True, methods=["GET"])
def get_industry_matrix():
	return frappe.cache.get_value(MATRIX_CACHE_KEY, generator=_build_matrix)


def _build_matrix():
	modules = frappe.get_all(DEMO_MODULE, fields=["name", "module_name", "module_type"])
	modules.sort(key=lambda m: (MODULE_TYPE_RANK.get(m.module_type, 99), (m.module_name or m.name).lower()))

	groups = {
		g.name: g
		for g in frappe.get_all(INDUSTRY_GROUP, fields=["name", "slug", "title", "sort_order"])
	}
	industries = frappe.get_all(
		INDUSTRY,
		filters={"published": 1},
		fields=["name", "slug", "title", "coverage", "industry_group", "sort_order"],
	)
	relevance_rows = frappe.get_all(
		INDUSTRY_MODULE,
		filters={"parenttype": INDUSTRY, "parentfield": "modules"},
		fields=["parent", "module", "relevance"],
	)

	cells: dict[str, dict[str, str]] = {}
	for row in relevance_rows:
		cells.setdefault(row.parent, {})[row.module] = row.relevance

	def group_order(ind):
		group = groups.get(ind.industry_group)
		return (group.sort_order if group else 999, ind.sort_order or 0, ind.title.lower())

	rows = []
	for ind in sorted(industries, key=group_order):
		if ind.name not in cells:
			continue
		group = groups.get(ind.industry_group)
		rows.append(
			{
				"slug": ind.slug,
				"title": ind.title,
				"coverage": ind.coverage,
				"has_page": ind.coverage in PAGE_COVERAGE,
				"group_slug": group.slug if group else "",
				"group_title": group.title if group else "",
				"cells": cells[ind.name],
			}
		)

	return {
		"modules": [
			{"module": m.name, "module_name": m.module_name or m.name, "module_type": m.module_type or ""}
			for m in modules
		],
		"rows": rows,
	}


# ---------------------------------------------------------------------------
# Guest-safe demo modules catalog (for Industry Blueprint & BuildYourERP)
# ---------------------------------------------------------------------------


@frappe.whitelist(allow_guest=True, methods=["GET"])
def get_demo_modules():
	return frappe.cache.get_value(MODULES_CACHE_KEY, generator=_build_demo_modules)


def _build_demo_modules():
	rows = frappe.get_all(
		DEMO_MODULE,
		fields=[
			"name",
			"module_name",
			"module_type",
			"module_price",
			"implementation_cost",
			"implementation_duration",
			"pricing_currency",
		],
		limit_page_length=100,
	)
	rows.sort(key=lambda m: (MODULE_TYPE_RANK.get(m.module_type, 99), (m.module_name or m.name).lower()))
	return [
		{
			"name": m.name,
			"module_name": m.module_name or m.name,
			"module_type": m.module_type or "",
			"module_price": m.module_price or 0,
			"implementation_cost": m.implementation_cost or 0,
			"implementation_duration": m.implementation_duration or 0,
			"pricing_currency": m.pricing_currency or "USD",
		}
		for m in rows
	]
