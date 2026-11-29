# Copyright (c) 2026, Akash and contributors
# For license information, please see license.txt

from decimal import Decimal, ROUND_HALF_UP
import json
import re

import frappe
from frappe import _
from frappe.model.document import Document
from frappe.utils import escape_html, now_datetime

DEMO_MODULE = "EPPEXTRA Modules for Demo"
INDUSTRY_DOCTYPE = "ERPEXTRA Industry"
VALID_COMPANY_SIZES = {"", "1-25", "26-100", "101-500", "500+"}
VALID_REVIEW_STATUSES = {"Pending Review", "Accepted", "Rejected"}
ADMIN_REVIEW_ROLES = {"System Manager", "Website Manager"}
DIAL_CODE_RE = re.compile(r"^\+\d{1,4}$")


class TailoredDemo(Document):
	def before_insert(self):
		if not self.status:
			self.status = "Pending Review"


def _clean_text(raw, max_len: int = 140) -> str:
	text = " ".join(str(raw or "").split()).strip()
	return text[:max_len]


def _normalize_whatsapp(country_code: str, whatsapp_number: str) -> str:
	raw_num = str(whatsapp_number or "").strip()
	if not raw_num:
		return ""

	raw_code = str(country_code or "").strip()
	if raw_code and not raw_code.startswith("+"):
		raw_code = f"+{re.sub(r'[^0-9]', '', raw_code)}"
	if raw_code and not DIAL_CODE_RE.match(raw_code):
		frappe.throw(_("Select a valid country dial code (e.g. +880)."), frappe.ValidationError)

	if raw_num.startswith("+"):
		digits_all = re.sub(r"[^0-9]", "", raw_num)
		code_digits = raw_code.lstrip("+")
		if code_digits and digits_all.startswith(code_digits) and len(digits_all) > len(code_digits) + 5:
			subscriber = digits_all[len(code_digits):].lstrip("0")
		else:
			if not (7 <= len(digits_all) <= 15):
				frappe.throw(_("Enter a valid WhatsApp number (7 to 15 digits)."), frappe.ValidationError)
			return f"+{digits_all}"
	else:
		subscriber = re.sub(r"[^0-9]", "", raw_num)
		if raw_code and subscriber.startswith("0") and len(subscriber) >= 7:
			subscriber = subscriber.lstrip("0")

	if not (6 <= len(subscriber) <= 14):
		frappe.throw(_("Enter a valid WhatsApp number (6 to 14 digits)."), frappe.ValidationError)

	prefix = raw_code or "+880"
	total_digits = len(prefix.lstrip("+")) + len(subscriber)
	if total_digits > 15:
		frappe.throw(_("WhatsApp number exceeds international E.164 length."), frappe.ValidationError)

	return f"{prefix} {subscriber}"


def _parse_string_list(raw) -> list[str]:
	if not raw:
		return []
	if isinstance(raw, list):
		parts = [str(item).strip() for item in raw]
	elif isinstance(raw, str):
		stripped = raw.strip()
		if stripped.startswith("["):
			try:
				parsed = json.loads(stripped)
				if isinstance(parsed, list):
					parts = [str(item).strip() for item in parsed]
				else:
					parts = [p.strip() for p in stripped.split(",")]
			except Exception:
				parts = [p.strip() for p in stripped.split(",")]
		else:
			parts = [p.strip() for p in stripped.split(",")]
	else:
		parts = []

	seen, unique = set(), []
	for p in parts:
		if p and p not in seen:
			seen.add(p)
			unique.append(p)
	return unique


def _format_duration(total_days: int) -> str:
	if total_days <= 0:
		return "0 days"
	weeks, days = divmod(total_days, 7)
	parts = []
	if weeks:
		parts.append(f"{weeks} week{'s' if weeks != 1 else ''}")
	if days:
		parts.append(f"{days} day{'s' if days != 1 else ''}")
	return " ".join(parts)


def _format_money(amount: Decimal, symbol: str, currency: str = "USD") -> str:
	if (currency or "").upper() in {"JPY", "KRW", "BDT"}:
		quantized = amount.quantize(Decimal("1"), rounding=ROUND_HALF_UP)
		return f"{symbol} {int(quantized):,}"
	quantized = amount.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
	if quantized == quantized.to_integral_value():
		return f"{symbol} {int(quantized):,}"
	return f"{symbol} {quantized:,.2f}"


def _resolve_currency(requested_currency: str, base_currency: str) -> tuple[str, str, Decimal]:
	"""Return (effective_currency, symbol, exchange_rate_from_base).

	Uses Currency Exchange (if installed) or server-cached USD FX rates so
	multi-currency estimates are always computed authoritatively on the server.
	"""
	from erpextra_website.erpextra_website.api import CURRENCY_SYMBOL_FALLBACKS, get_usd_fx_snapshot

	base = (base_currency or "USD").strip().upper()
	target = (requested_currency or base).strip().upper()

	def _symbol(code: str) -> str:
		sym = frappe.db.get_value("Currency", code, "symbol")
		return sym or CURRENCY_SYMBOL_FALLBACKS.get(code, code)

	if target == base:
		return base, _symbol(base), Decimal("1")

	is_allowed = target in {"USD", "BDT"} or bool(
		frappe.db.exists("Currency", {"name": target, "enabled": 1})
	)
	if not is_allowed:
		return base, _symbol(base), Decimal("1")

	if frappe.db.exists("DocType", "Currency Exchange"):
		rate = frappe.db.get_value(
			"Currency Exchange",
			{"from_currency": base, "to_currency": target},
			"exchange_rate",
			order_by="date desc",
		)
		if rate and Decimal(str(rate)) > 0:
			return target, _symbol(target), Decimal(str(rate))

	rates = get_usd_fx_snapshot().get("rates") or {}
	from_usd = rates.get(base)
	to_usd = rates.get(target)
	if from_usd and to_usd and float(from_usd) > 0 and float(to_usd) > 0:
		computed_rate = Decimal(str(to_usd)) / Decimal(str(from_usd))
		return target, _symbol(target), computed_rate

	return base, _symbol(base), Decimal("1")


def _get_admin_recipients() -> list[str]:
	"""Return enabled System User IDs with System Manager or Website Manager role."""
	role_users = frappe.get_all(
		"Has Role",
		filters={"role": ["in", list(ADMIN_REVIEW_ROLES)], "parenttype": "User"},
		pluck="parent",
	)
	candidates = set(role_users)
	candidates.add("Administrator")

	enabled = frappe.get_all(
		"User",
		filters={"name": ["in", list(candidates)], "enabled": 1, "user_type": "System User"},
		pluck="name",
	)
	return sorted(set(enabled))


def _notify_admins_of_blueprint(doc: TailoredDemo) -> None:
	"""Create persistent Desk Notification Log entries and broadcast real-time alerts."""
	recipients = _get_admin_recipients()
	if not recipients:
		return

	who = doc.company_name or doc.full_name or doc.email
	sector = doc.industry_label or doc.industry or "Custom ERP"
	subject = f"Blueprint Request: {escape_html(who)} ({escape_html(sector)}) — {escape_html(doc.total or '')}"

	details = [
		f"<b>Status:</b> Pending Review",
		f"<b>Company:</b> {escape_html(doc.company_name or '—')}",
		f"<b>Contact:</b> {escape_html(doc.full_name or '—')} ({escape_html(doc.email)})",
		f"<b>WhatsApp:</b> {escape_html(doc.whatsapp_number or '—')}",
		f"<b>Industry:</b> {escape_html(sector)}",
		f"<b>Company Size:</b> {escape_html(doc.company_size or '—')}",
		f"<b>Modules ({int(doc.total_items or 0)}):</b> {escape_html(doc.items or '')}",
		f"<b>Indicative Total:</b> {escape_html(doc.total or '')} · {escape_html(doc.estimated_week or '')}",
	]
	html_body = "<p>" + "<br>".join(details) + "</p>"
	alert_type = "Alert" if frappe.db.exists("Notification Type", "Alert") else None

	for user in recipients:
		try:
			log = frappe.get_doc(
				{
					"doctype": "Notification Log",
					"subject": subject,
					"title": subject,
					"description": html_body,
					"email_content": html_body,
					"for_user": user,
					"from_user": "Guest",
					"type": alert_type,
					"document_type": "Tailored Demo",
					"document_name": doc.name,
				}
			)
			log.insert(ignore_permissions=True)

			frappe.publish_realtime(
				"tailored_demo_new",
				{
					"name": doc.name,
					"company_name": doc.company_name or "",
					"full_name": doc.full_name or "",
					"email": doc.email,
					"whatsapp_number": doc.whatsapp_number or "",
					"industry_label": sector,
					"total": doc.total or "",
					"total_items": doc.total_items or 0,
				},
				user=user,
				after_commit=True,
			)
		except Exception:
			frappe.log_error(
				title="Tailored Demo Admin Notification Failed",
				message=frappe.get_traceback(),
			)


def _maybe_email_requester_decision(doc: TailoredDemo) -> None:
	"""Notify requester by email only when a default outgoing Email Account exists."""
	if doc.status not in {"Accepted", "Rejected"} or not doc.email:
		return
	if not frappe.db.exists("Email Account", {"default_outgoing": 1, "enable_outgoing": 1}):
		return

	name = escape_html(doc.full_name or "there")
	sector = escape_html(doc.industry_label or doc.industry or "your ERP")
	if doc.status == "Accepted":
		subject = f"Your ERPExtra Blueprint Request ({doc.name}) has been Accepted"
		body = (
			f"<p>Hi {name},</p>"
			f"<p>Your tailored ERPExtra blueprint request for <b>{sector}</b> ({escape_html(doc.name)}) "
			f"has been <b>accepted</b> by our solution architecture team.</p>"
			f"<p><b>Selected modules ({int(doc.total_items or 0)}):</b> {escape_html(doc.items or '')}<br>"
			f"<b>Estimated timeline:</b> {escape_html(doc.estimated_week or '')}</p>"
		)
	else:
		subject = f"Update on your ERPExtra Blueprint Request ({doc.name})"
		body = (
			f"<p>Hi {name},</p>"
			f"<p>Thank you for submitting your ERPExtra blueprint request ({escape_html(doc.name)}). "
			f"Our team reviewed your request and could not approve it as submitted.</p>"
		)

	if doc.review_notes:
		body += f"<p><b>Note from our team:</b> {escape_html(doc.review_notes)}</p>"

	try:
		frappe.sendmail(
			recipients=[doc.email],
			subject=subject,
			message=body,
			reference_doctype="Tailored Demo",
			reference_name=doc.name,
			delayed=True,
		)
	except Exception:
		frappe.log_error(
			title="Tailored Demo Requester Email Failed",
			message=frappe.get_traceback(),
		)


@frappe.whitelist(allow_guest=True, methods=["POST"])
def create_tailored_demo(
	email,
	items,
	total_items=0,
	estimated_week="",
	estimated_module_price="",
	estimated_implementation_cost="",
	currency="USD",
	total="",
	industry="",
	company_size="",
	focus_areas="",
	full_name="",
	company_name="",
	country_code="",
	whatsapp_number="",
):
	"""Create a Tailored Demo lead with server-verified module lookup, pricing, and Desk alerts."""
	clean_email = (email or "").strip()
	if not clean_email:
		frappe.throw(_("A valid work email address is required."), frappe.ValidationError)
	frappe.utils.validate_email_address(clean_email, throw=True)

	clean_full_name = _clean_text(full_name, 140)
	clean_company = _clean_text(company_name, 140)
	clean_whatsapp = _normalize_whatsapp(country_code, whatsapp_number)

	requested_names = _parse_string_list(items)
	if not requested_names:
		frappe.throw(_("Select at least one module to configure a tailored demo."), frappe.ValidationError)

	all_modules = frappe.get_all(
		DEMO_MODULE,
		fields=[
			"name",
			"module_name",
			"module_price",
			"implementation_cost",
			"implementation_duration",
			"pricing_currency",
		],
		limit_page_length=200,
	)
	lookup = {}
	for mod in all_modules:
		lookup[mod.name.lower()] = mod
		if mod.module_name:
			lookup[mod.module_name.lower()] = mod

	matched_modules = []
	seen_ids = set()
	for req_name in requested_names:
		mod = lookup.get(req_name.lower())
		if mod and mod.name not in seen_ids:
			seen_ids.add(mod.name)
			matched_modules.append(mod)

	if not matched_modules:
		frappe.throw(_("None of the selected modules could be verified."), frappe.ValidationError)

	base_currency = (matched_modules[0].pricing_currency or "USD").upper()
	eff_currency, symbol, rate = _resolve_currency(currency, base_currency)

	total_days = sum(int(m.implementation_duration or 0) for m in matched_modules)
	base_mod_price = sum((Decimal(str(m.module_price or 0)) for m in matched_modules), Decimal("0"))
	base_impl_cost = sum((Decimal(str(m.implementation_cost or 0)) for m in matched_modules), Decimal("0"))

	mod_price_converted = base_mod_price * rate
	impl_cost_converted = base_impl_cost * rate
	grand_total = mod_price_converted + impl_cost_converted

	resolved_industry_slug = ""
	resolved_industry_label = ""
	raw_industry = (industry or "").strip()
	if raw_industry:
		slug_candidate = raw_industry.lower()
		existing_title = frappe.db.get_value(INDUSTRY_DOCTYPE, slug_candidate, "title")
		if existing_title:
			resolved_industry_slug = slug_candidate
			resolved_industry_label = existing_title
		else:
			resolved_industry_label = raw_industry[:140]

	clean_size = (company_size or "").strip()
	if clean_size not in VALID_COMPANY_SIZES:
		clean_size = ""

	clean_focus = ", ".join(_parse_string_list(focus_areas))[:500]
	canonical_items = ", ".join(m.module_name or m.name for m in matched_modules)
	computed_duration = _format_duration(total_days)
	fmt_mod_price = _format_money(mod_price_converted, symbol, eff_currency)
	fmt_impl_cost = _format_money(impl_cost_converted, symbol, eff_currency)
	fmt_total = _format_money(grand_total, symbol, eff_currency)

	doc = frappe.get_doc(
		{
			"doctype": "Tailored Demo",
			"status": "Pending Review",
			"full_name": clean_full_name,
			"company_name": clean_company,
			"email": clean_email,
			"whatsapp_number": clean_whatsapp,
			"industry": resolved_industry_slug or None,
			"industry_label": resolved_industry_label,
			"company_size": clean_size,
			"focus_areas": clean_focus,
			"items": canonical_items,
			"total_items": len(matched_modules),
			"estimated_week": computed_duration,
			"estimated_module_price": fmt_mod_price,
			"estimated_implementation_cost": fmt_impl_cost,
			"currency": eff_currency,
			"total": fmt_total,
		}
	)
	doc.insert(ignore_permissions=True)
	_notify_admins_of_blueprint(doc)
	frappe.db.commit()

	return {
		"name": doc.name,
		"status": doc.status,
		"full_name": doc.full_name or "",
		"company_name": doc.company_name or "",
		"whatsapp_number": doc.whatsapp_number or "",
		"industry": doc.industry or "",
		"industry_label": doc.industry_label or "",
		"company_size": doc.company_size or "",
		"items": doc.items,
		"total_items": doc.total_items,
		"estimated_week": doc.estimated_week,
		"estimated_module_price": doc.estimated_module_price,
		"estimated_implementation_cost": doc.estimated_implementation_cost,
		"currency": doc.currency,
		"total": doc.total,
	}


@frappe.whitelist(methods=["POST"])
def review_tailored_demo(name: str, decision: str, review_notes: str = ""):
	"""Authenticated admin action to Accept, Reject, or Reopen a Tailored Demo request."""
	user = frappe.session.user
	if not user or user == "Guest":
		frappe.throw(_("You must be signed in as an administrator to review requests."), frappe.PermissionError)

	user_roles = set(frappe.get_roles(user))
	if user != "Administrator" and not (user_roles & ADMIN_REVIEW_ROLES):
		frappe.throw(_("Only System Manager or Website Manager can review blueprint requests."), frappe.PermissionError)

	clean_decision = str(decision or "").strip()
	if clean_decision not in VALID_REVIEW_STATUSES:
		frappe.throw(
			_("Decision must be Accepted, Rejected, or Pending Review."),
			frappe.ValidationError,
		)

	clean_notes = _clean_text(review_notes, 500)
	if clean_decision == "Rejected" and not clean_notes:
		frappe.throw(_("Please provide a brief reason when rejecting a request."), frappe.ValidationError)

	if not name or not frappe.db.exists("Tailored Demo", name):
		frappe.throw(_("Tailored Demo request not found."), frappe.DoesNotExistError)

	doc = frappe.get_doc("Tailored Demo", name)
	doc.check_permission("write")

	if doc.status == clean_decision:
		frappe.throw(
			_("This request is already marked as {0}.").format(clean_decision),
			frappe.ValidationError,
		)

	doc.status = clean_decision
	if clean_decision == "Pending Review":
		doc.reviewed_by = None
		doc.reviewed_on = None
		doc.review_notes = clean_notes
	else:
		doc.reviewed_by = user
		doc.reviewed_on = now_datetime()
		doc.review_notes = clean_notes

	doc.save()

	comment_text = f"Status changed to <b>{escape_html(clean_decision)}</b> by {escape_html(user)}"
	if clean_notes:
		comment_text += f"<br>Note: {escape_html(clean_notes)}"
	doc.add_comment("Info", comment_text)

	# Mark this admin's bell notification for this request as read
	unread_logs = frappe.get_all(
		"Notification Log",
		filters={
			"document_type": "Tailored Demo",
			"document_name": doc.name,
			"for_user": user,
			"read": 0,
		},
		pluck="name",
	)
	for log_name in unread_logs:
		frappe.db.set_value("Notification Log", log_name, "read", 1, update_modified=False)

	_maybe_email_requester_decision(doc)
	frappe.db.commit()

	return {
		"name": doc.name,
		"status": doc.status,
		"reviewed_by": doc.reviewed_by or "",
		"reviewed_on": str(doc.reviewed_on) if doc.reviewed_on else "",
		"review_notes": doc.review_notes or "",
	}
