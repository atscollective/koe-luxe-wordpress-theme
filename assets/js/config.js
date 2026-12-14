/* KOE LUXE site settings — edit before launch.
 * (On WordPress these values come from Appearance → Customize → KOE LUXE details instead.)
 *
 * whatsapp: number enquiries go to, international format, digits only (447777635978).
 *   When set, submitting a form opens WhatsApp with the enquiry typed out to this number;
 *   the visitor presses send. Leave empty to fall back to email.
 * formEndpoint: optional URL that also receives a copy of each enquiry (WordPress sets this
 *   to its own endpoint, which saves the enquiry and emails it). Any service that accepts a
 *   standard form POST and replies with JSON works, e.g. Formspree.
 */
window.KOE_CONFIG = {
  whatsapp: "447777635978",
  formEndpoint: "",
  enquiryEmail: "info@koeluxe.co.uk",
  phoneDisplay: "+44 7777 635978",
  phoneHref: "tel:+447777635978"
};
