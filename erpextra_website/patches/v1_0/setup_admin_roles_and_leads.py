"""Create admin panel roles, configure Web Page permissions, and backfill lead statuses."""

import frappe
from frappe.permissions import add_permission, update_permission_property


ADMIN_CUSTOM_ROLES = (
	{"role_name": "Website Editor", "desk_access": 1},
	{"role_name": "Sales Rep", "desk_access": 1},
)


def ensure_roles():
	for spec in ADMIN_CUSTOM_ROLES:
		if not frappe.db.exists("Role", spec["role_name"]):
			doc = frappe.get_doc(
				{
					"doctype": "Role",
					"role_name": spec["role_name"],
					"desk_access": spec["desk_access"],
				}
			)
			doc.insert(ignore_permissions=True)


def ensure_web_page_permissions():
	"""Grant Website Editor read/write/create (no delete) on Web Page, and read on Web Template & File."""
	# Web Page: Website Editor can read, write, create, but not delete
	add_permission("Web Page", "Website Editor", permlevel=0, ptype="read")
	for ptype, val in (("read", 1), ("write", 1), ("create", 1), ("delete", 0)):
		update_permission_property("Web Page", "Website Editor", 0, ptype, val, validate=False)

	# Web Template: Website Editor & Website Manager can read
	for role in ("Website Editor", "Website Manager"):
		add_permission("Web Template", role, permlevel=0, ptype="read")
		update_permission_property("Web Template", role, 0, "read", 1, validate=False)

	# File: Website Editor can read/create/write (for uploads), Website Manager can also delete
	add_permission("File", "Website Editor", permlevel=0, ptype="read")
	for ptype, val in (("read", 1), ("write", 1), ("create", 1), ("delete", 0)):
		update_permission_property("File", "Website Editor", 0, ptype, val, validate=False)

	add_permission("File", "Website Manager", permlevel=0, ptype="read")
	for ptype, val in (("read", 1), ("write", 1), ("create", 1), ("delete", 1)):
		update_permission_property("File", "Website Manager", 0, ptype, val, validate=False)

	# Tailored Demo: Sales Rep can read, write, export, report (matching Contact Us)
	add_permission("Tailored Demo", "Sales Rep", permlevel=0, ptype="read")
	for ptype, val in (("read", 1), ("write", 1), ("create", 0), ("delete", 0), ("export", 1), ("report", 1)):
		update_permission_property("Tailored Demo", "Sales Rep", 0, ptype, val, validate=False)


def backfill_lead_status():
	for dt in ("Contact Us", "Tailored Demo"):
		if frappe.db.table_exists(dt) and frappe.db.has_column(dt, "status"):
			frappe.db.sql(
				f"UPDATE `tab{dt}` SET `status` = 'New' WHERE `status` IS NULL OR `status` = ''"
			)


def execute():
	ensure_roles()
	ensure_web_page_permissions()
	backfill_lead_status()
	frappe.db.commit()
