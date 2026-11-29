// Copyright (c) 2026, Akash and contributors
// For license information, please see license.txt

frappe.listview_settings["Tailored Demo"] = {
	add_fields: ["status", "company_name", "industry_label", "total"],
	get_indicator(doc) {
		const status = doc.status || "Pending Review";
		if (status === "Accepted") {
			return [__("Accepted"), "green", "status,=,Accepted"];
		}
		if (status === "Rejected") {
			return [__("Rejected"), "red", "status,=,Rejected"];
		}
		return [__("Pending Review"), "orange", "status,=,Pending Review"];
	},
};
