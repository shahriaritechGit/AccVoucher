// Global alert helper. AjaxService.js and AccVoucher.js call showFallbackAlert(type, message, title)
// type: 'success' | 'error' | 'warning' | 'info' | 'question'  (same names SweetAlert2 uses for icons)
function showFallbackAlert(type, message, title) {
    if (typeof Swal !== 'undefined') {                       // Preferred: SweetAlert2 popup
        Swal.fire({ icon: type, title: title || '', text: message });
    } else {                                                 // Fallback if the CDN script did not load
        alert((title ? title + ': ' : '') + message);
    }
}
