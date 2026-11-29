"""Users, Roles, and 2FA Security Management (System Manager only)."""

import frappe
from frappe import _

from .common import (
	MANAGED_ADMIN_ROLES,
	AdminAPIError,
	check_optimistic_concurrency,
	paginate_params,
	parse_json_arg,
	require_admin_access,
	require_doc_permission,
)


def list_users(search="", role="", page=1, page_size=50):
	require_admin_access("users", "read")
	require_doc_permission("User", "read")
	page_num, ps, offset = paginate_params(page, page_size)

	or_filters = None
	q = (search or "").strip()
	if q:
		like = f"%{q}%"
		or_filters = {"full_name": ["like", like], "email": ["like", like], "name": ["like", like]}

	users = frappe.get_list(
		"User",
		filters={"name": ["not in", ["Guest"]]},
		or_filters=or_filters,
		fields=["name", "email", "full_name", "enabled", "user_type", "last_login", "modified"],
		order_by="enabled desc, full_name asc",
		limit_page_length=500,
	)

	user_names = [u.name for u in users]
	role_map: dict[str, list[str]] = {n: [] for n in user_names}
	if user_names:
		has_roles = frappe.get_all(
			"Has Role",
			filters={"parent": ["in", user_names], "parenttype": "User", "role": ["in", list(MANAGED_ADMIN_ROLES)]},
			fields=["parent", "role"],
			limit_page_length=2000,
		)
		for hr in has_roles:
			role_map.setdefault(hr.parent, []).append(hr.role)

	rows = []
	for u in users:
		managed = sorted(set(role_map.get(u.name, [])))
		if u.name == "Administrator" and "System Manager" not in managed:
			managed.append("System Manager")
		if role and role not in managed:
			continue
		rows.append(
			{
				"name": u.name,
				"email": u.email or u.name,
				"full_name": u.full_name or u.name,
				"enabled": bool(u.enabled),
				"user_type": u.user_type or "System User",
				"roles": managed,
				"is_self": u.name == frappe.session.user,
				"is_administrator": u.name == "Administrator",
				"last_login": str(u.last_login) if u.last_login else "",
				"modified": str(u.modified),
			}
		)

	two_factor_enabled = bool(frappe.db.get_single_value("System Settings", "enable_two_factor_auth"))

	return {
		"ok": True,
		"data": {
			"rows": rows[offset : offset + ps],
			"total": len(rows),
			"page": page_num,
			"page_size": ps,
			"managed_roles": list(MANAGED_ADMIN_ROLES),
			"two_factor_enabled": two_factor_enabled,
		},
	}


def invite_user(data=None):
	require_admin_access("users", "create")
	require_doc_permission("User", "create")
	payload = parse_json_arg(data, {})

	email = str(payload.get("email") or "").strip().lower()
	first_name = str(payload.get("first_name") or "").strip()
	last_name = str(payload.get("last_name") or "").strip()
	roles = payload.get("roles") or []
	new_password = str(payload.get("new_password") or "").strip()
	send_welcome_email = bool(payload.get("send_welcome_email", False))

	if not email:
		raise AdminAPIError("validation", _("Email is required."), status_code=422, field_errors={"email": _("Required.")})
	frappe.utils.validate_email_address(email, throw=True)

	if not first_name:
		raise AdminAPIError("validation", _("First name is required."), status_code=422, field_errors={"first_name": _("Required.")})

	if frappe.db.exists("User", email):
		raise AdminAPIError("validation", _("A user with this email already exists."), status_code=422, field_errors={"email": _("Already exists.")})

	clean_roles = [r for r in roles if r in MANAGED_ADMIN_ROLES]
	if not clean_roles:
		raise AdminAPIError(
			"validation",
			_("Assign at least one admin panel role."),
			status_code=422,
			field_errors={"roles": _("Select at least one role.")},
		)

	if new_password and len(new_password) < 8:
		raise AdminAPIError(
			"validation",
			_("Initial password must be at least 8 characters."),
			status_code=422,
			field_errors={"new_password": _("Minimum 8 characters.")},
		)

	doc = frappe.get_doc(
		{
			"doctype": "User",
			"email": email,
			"first_name": first_name,
			"last_name": last_name,
			"enabled": 1,
			"user_type": "System User",
			"send_welcome_email": 1 if send_welcome_email else 0,
			"roles": [{"role": r} for r in clean_roles],
		}
	)
	if new_password:
		doc.new_password = new_password
	doc.insert()
	frappe.db.commit()

	return {
		"ok": True,
		"data": {
			"name": doc.name,
			"email": doc.email,
			"full_name": doc.full_name,
			"enabled": bool(doc.enabled),
			"roles": sorted(clean_roles),
			"modified": str(doc.modified),
		},
	}


def update_user_access(name: str, roles=None, enabled=None, modified: str | None = None):
	require_admin_access("users", "write")
	doc = frappe.get_doc("User", name)
	require_doc_permission(doc, "write")
	check_optimistic_concurrency(doc, modified)

	if name == "Administrator":
		raise AdminAPIError("validation", _("The built-in Administrator account cannot be modified here."), status_code=422)

	is_self = name == frappe.session.user

	if enabled is not None:
		next_enabled = int(bool(enabled))
		if is_self and not next_enabled:
			raise AdminAPIError("validation", _("You cannot disable your own account."), status_code=422)
		doc.enabled = next_enabled

	if roles is not None:
		parsed_roles = parse_json_arg(roles, [])
		if not isinstance(parsed_roles, list):
			raise AdminAPIError("validation", _("Roles must be a list."), status_code=422)
		selected_managed = set(r for r in parsed_roles if r in MANAGED_ADMIN_ROLES)

		if is_self and "System Manager" not in selected_managed:
			raise AdminAPIError("validation", _("You cannot remove System Manager from your own account."), status_code=422)

		# Keep any non-managed Frappe roles intact while replacing the 4 managed roles cleanly
		preserved = [r.role for r in doc.roles or [] if r.role not in MANAGED_ADMIN_ROLES]
		doc.set("roles", [{"role": r} for r in preserved] + [{"role": r} for r in sorted(selected_managed)])

	doc.save()
	frappe.db.commit()

	current_managed = sorted(set(r.role for r in doc.roles or [] if r.role in MANAGED_ADMIN_ROLES))
	return {
		"ok": True,
		"data": {
			"name": doc.name,
			"email": doc.email,
			"full_name": doc.full_name,
			"enabled": bool(doc.enabled),
			"roles": current_managed,
			"modified": str(doc.modified),
		},
	}


def update_security_settings(enable_two_factor_auth=None):
	require_admin_access("users", "write")
	ss = frappe.get_doc("System Settings")
	require_doc_permission(ss, "write")
	if enable_two_factor_auth is not None:
		ss.enable_two_factor_auth = int(bool(enable_two_factor_auth))
		if ss.enable_two_factor_auth and not ss.two_factor_method:
			ss.two_factor_method = "OTP App"
	ss.save()
	frappe.db.commit()
	return {
		"ok": True,
		"data": {
			"two_factor_enabled": bool(ss.enable_two_factor_auth),
			"two_factor_method": ss.two_factor_method or "OTP App",
		},
	}
