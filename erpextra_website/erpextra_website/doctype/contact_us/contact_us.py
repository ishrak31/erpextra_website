import frappe
from frappe import _
from frappe.model.document import Document


class ContactUs(Document):
	pass


@frappe.whitelist(allow_guest=True)
def create_contact_record(data):
	if isinstance(data, str):
		data = frappe.parse_json(data)

	if not isinstance(data, dict):
		frappe.throw(_("Invalid contact payload."), frappe.ValidationError)

	query_type_map = {
		"general": "General Inquiry",
		"demo": "Request Demo",
		"support": "Support",
	}

	query_type = data.get("query_type")
	if query_type in query_type_map:
		query_type = query_type_map[query_type]

	work_email = (data.get("work_email") or "").strip()
	if work_email:
		frappe.utils.validate_email_address(work_email, throw=True)

	source_page = str(data.get("source_page") or "").strip()[:240]

	doc = frappe.get_doc(
		{
			"doctype": "Contact Us",
			"query_type": query_type,
			"first_name": str(data.get("first_name") or "").strip()[:140],
			"last_name": str(data.get("last_name") or "").strip()[:140],
			"work_email": work_email,
			"company": str(data.get("company") or "").strip()[:140],
			"subject": str(data.get("subject") or "").strip()[:500],
			"message": str(data.get("message") or "").strip()[:5000],
			"status": "New",
			"source_page": source_page,
		}
	)
	doc.insert(ignore_permissions=True)
	return {"status": "success", "message": "Thank you for contacting us!"}
