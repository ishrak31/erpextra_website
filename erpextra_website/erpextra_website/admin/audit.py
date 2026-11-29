"""Activity Log (Frappe Version diffs) and 1-click Version Restore for Web Page & ERPEXTRA Industry."""

import frappe
from frappe import _

from erpextra_website.erpextra_website.industry_api import clear_industry_cache
from erpextra_website.utils.spa_resolver import clear_spa_routes_cache

from .common import (
	AdminAPIError,
	paginate_params,
	require_admin_access,
	require_doc_permission,
)

AUDITED_DOCTYPES = (
	"Web Page",
	"ERPEXTRA Industry",
	"ERPEXTRA Industry Group",
	"EPPEXTRA Modules for Demo",
	"Contact Us",
	"Tailored Demo",
	"Website Settings",
	"ERPEXTRA Site Setting",
)

RESTORABLE_DOCTYPES = frozenset({"Web Page", "ERPEXTRA Industry"})


def _parse_version_data(raw: str | None) -> dict:
	if not raw:
		return {}
	try:
		parsed = frappe.parse_json(raw)
		return parsed if isinstance(parsed, dict) else {}
	except Exception:
		return {}


def list_versions(doctype="", docname="", user="", page=1, page_size=25):
	require_admin_access("audit", "read")
	page_num, ps, offset = paginate_params(page, page_size)

	filters = {"ref_doctype": ["in", list(AUDITED_DOCTYPES)]}
	if doctype and doctype in AUDITED_DOCTYPES:
		filters["ref_doctype"] = doctype
	if docname:
		filters["docname"] = docname
	if user:
		filters["owner"] = user

	versions = frappe.get_all(
		"Version",
		filters=filters,
		fields=["name", "ref_doctype", "docname", "owner", "creation", "data"],
		order_by="creation desc",
		limit_page_length=500,
	)

	total = len(versions)
	paged = versions[offset : offset + ps]

	rows = []
	for v in paged:
		parsed = _parse_version_data(v.data)
		changed = [
			{"field": row[0], "old": row[1], "new": row[2]}
			for row in (parsed.get("changed") or [])
			if isinstance(row, list) and len(row) >= 3
		]
		added = parsed.get("added") or []
		removed = parsed.get("removed") or []
		row_changed = parsed.get("row_changed") or []

		rows.append(
			{
				"name": v.name,
				"doctype": v.ref_doctype,
				"docname": v.docname,
				"user": v.owner,
				"creation": str(v.creation),
				"changed": changed,
				"added_count": len(added),
				"removed_count": len(removed),
				"row_changed_count": len(row_changed),
				"can_restore": bool(v.ref_doctype in RESTORABLE_DOCTYPES and frappe.db.exists(v.ref_doctype, v.docname)),
			}
		)

	return {
		"ok": True,
		"data": {
			"rows": rows,
			"total": total,
			"page": page_num,
			"page_size": ps,
			"doctypes": list(AUDITED_DOCTYPES),
		},
	}


def restore_version(version_name: str):
	"""Rewind a Web Page or ERPEXTRA Industry to the exact state prior to a given Version record.

	Applies inverse diffs backwards from the newest Version down to and including `version_name`,
	then saves normally so the restore itself creates an audited Version entry.
	"""
	require_admin_access("audit", "restore")
	target = frappe.get_doc("Version", version_name)
	if target.ref_doctype not in RESTORABLE_DOCTYPES:
		raise AdminAPIError(
			"validation",
			_("Version restore is only supported for Web Page and ERPEXTRA Industry."),
			status_code=422,
		)

	if not frappe.db.exists(target.ref_doctype, target.docname):
		raise AdminAPIError("not_found", _("Target document '{0}' no longer exists.").format(target.docname), status_code=404)

	doc = frappe.get_doc(target.ref_doctype, target.docname)
	require_doc_permission(doc, "write")

	# Fetch all versions from newest down to target (inclusive)
	chain = frappe.get_all(
		"Version",
		filters={
			"ref_doctype": target.ref_doctype,
			"docname": target.docname,
			"creation": [">=", target.creation],
		},
		fields=["name", "creation", "data"],
		order_by="creation desc, name desc",
		limit_page_length=200,
	)

	applied = 0
	for entry in chain:
		diff = _parse_version_data(entry.data)

		# 1. Revert scalar field changes
		for item in diff.get("changed") or []:
			if isinstance(item, list) and len(item) >= 3:
				fieldname, old_val, _new_val = item[0], item[1], item[2]
				if doc.meta.has_field(fieldname) and fieldname not in ("name", "doctype"):
					doc.set(fieldname, old_val)

		# 2. Revert child row edits
		for row_diff in diff.get("row_changed") or []:
			if not (isinstance(row_diff, list) and len(row_diff) >= 4):
				continue
			table_field, row_idx, row_name, field_changes = row_diff[0], row_diff[1], row_diff[2], row_diff[3]
			rows = doc.get(table_field) or []
			match = next((r for r in rows if r.name == row_name), None)
			if not match and isinstance(row_idx, int) and 0 <= row_idx < len(rows):
				match = rows[row_idx]
			if match and isinstance(field_changes, list):
				for fc in field_changes:
					if isinstance(fc, list) and len(fc) >= 3:
						match.set(fc[0], fc[1])

		# 3. Remove rows that were added in this version
		for added_entry in diff.get("added") or []:
			if isinstance(added_entry, list) and len(added_entry) >= 2:
				table_field, row_dict = added_entry[0], added_entry[1]
				if isinstance(row_dict, dict) and row_dict.get("name"):
					remaining = [r for r in (doc.get(table_field) or []) if r.name != row_dict["name"]]
					doc.set(table_field, remaining)

		# 4. Re-add rows that were removed in this version
		for removed_entry in diff.get("removed") or []:
			if isinstance(removed_entry, list) and len(removed_entry) >= 2:
				table_field, row_dict = removed_entry[0], removed_entry[1]
				if isinstance(row_dict, dict):
					clean_row = {
						k: v
						for k, v in row_dict.items()
						if k not in ("name", "parent", "parenttype", "parentfield", "creation", "modified", "modified_by", "owner", "doctype")
					}
					doc.append(table_field, clean_row)

		applied += 1
		if entry.name == target.name:
			break

	doc.save()
	if target.ref_doctype == "Web Page":
		clear_spa_routes_cache()
		frappe.clear_document_cache("Web Page", doc.name)
	elif target.ref_doctype == "ERPEXTRA Industry":
		clear_industry_cache()
	frappe.db.commit()

	return {
		"ok": True,
		"data": {
			"restored_doctype": doc.doctype,
			"restored_docname": doc.name,
			"reverted_versions": applied,
			"modified": str(doc.modified),
		},
	}
