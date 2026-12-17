$(document).ready(function () {

    const PAGE_URL = "/accounts-voucher-report";   // Razor page route; callPageHandler appends ?handler=...
    let currentVouno = "";                          // Voucher that is currently shown (used by the export form)
    let selectedExportFormat = "PDF";               // Last clicked export button value

    // Escape text before putting it into HTML (prevents broken markup / XSS from data)
    function esc(v) {
        return String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    }

    // Read ?vouno=... from the URL so other pages can link straight to a voucher
    const queryVouno = new URLSearchParams(location.search).get("vouno");
    if (queryVouno) {
        $("#vouno").val(queryVouno);                // Put it in the textbox
        loadVoucher();                              // And search immediately
    }

    // ── Search ──
    function loadVoucher() {
        const vouno = ($("#vouno").val() || "").trim();     // Read the voucher number

        if (!vouno) {                                       
           //clearView();
            showFallbackAlert('warning', 'Please enter a voucher number.', 'Warning');
            return;
        }

        callPageHandler({                                   // The ONLY server call mechanism allowed
            pageUrl: PAGE_URL,                              // Page that owns the handler
            handler: "Voucher",                             // Maps to OnGetVoucherAsync in the page model
            callType: "GET",                                // GET: data is sent in the query string
            data: { vouno: vouno },                         // Becomes ?vouno=...
            showLoader: true,                               // Show the shared loader overlay
            successCallback: function (response) {
                // callPageHandler also routes HTTP errors here as { Success:false, Message }, so check both casings
                const ok = response && (response.success === true || response.Success === true);
                if (!ok) {
                    showFallbackAlert('warning', response?.message || response?.Message || 'Voucher not found.', 'No Data');
                    clearView();
                    return;
                }

                const rows = response.data || [];           // Voucher lines
                if (rows.length === 0) {
                    showFallbackAlert('info', 'No voucher found for this number.', 'No Data');
                    clearView();
                    return;
                }

                currentVouno = vouno;                       // Remember it for export
                renderHeader(rows[0]);                      // Header fields come from the first row
                renderLines(rows);                          // Table body + totals
            }
        });
    }


    // ── Dropdown: fill it once when the page opens ──
    function loadVoucherList() {
        callPageHandler({
            pageUrl: PAGE_URL,
            handler: "VoucherList",                         // Maps to OnGetVoucherListAsync in the page model
            callType: "GET",
            showLoader: true,
            successCallback: function (response) {
                const ok = response && (response.success === true || response.Success === true);
                if (!ok) {
                    showFallbackAlert('error', response?.message || response?.Message || 'Failed to load vouchers.', 'Error');
                    return;
                }

                let html = '<option value="">-- Select voucher --</option>';
                (response.data || []).forEach(function (v) {
                    // Text: BC202612000001 | 01-Dec-2026 | Bank Deposit | 01F APRT. E-1
                    const text = [v.voucher_number, Utils.formatDateToDDMMMYYYY(v.voucher_date), v.voucher_type_desc, v.received_from]
                        .filter(Boolean).join(" | ");
                    html += `<option value="${esc(v.voucher_number)}">${esc(text)}</option>`;
                });
                $("#vouno").html(html);                     // Replace the options
            }
        });
    }

    loadVoucherList(); 
    // Show the header block using values of the first line
    function renderHeader(h) {
        $("#hType").text(h.voucher_type_desc || "");
        $("#hParty").text(h.received_from || "");
        $("#hCheque").text(h.chequeno || "");
        $("#hChequeDate").text(Utils.formatDateToDDMMMYYYY(h.cheque_date));   // '' for null / 1900 sentinel
        $("#hRecBank").text(h.received_bank || "");
        $("#hDepBank").text(h.deposit_bank_cash || "");
        $("#hVouNo").text(h.voucher_number || "");
        $("#hVouDate").text(Utils.formatDateToDDMMMYYYY(h.voucher_date));
        $("#hProject").text(h.project_name || "");
        $("#hRef").text(h.ref_no || "");
        $("#hNarr").text(h.narration || "");
        $("#voucherHeader").removeClass("d-none");          // Reveal the block (Bootstrap utility class)
    }

    // Build the lines table and the totals row
    function renderLines(rows) {
        let html = "";                                      // Accumulates <tr> markup
        let totDr = 0, totCr = 0;                           // Running totals

        rows.forEach(function (r, i) {
            const dr = parseFloat(r.dramt) || 0;            // Safe numbers
            const cr = parseFloat(r.cramt) || 0;
            totDr += dr;
            totCr += cr;

            html += `
            <tr>
                <td>${i + 1}</td>
                <td class="text-nowrap">
                    <div class="fw-bold">${esc(r.acccode)}</div>
                    <div class="text-muted">${esc(r.rescode)}</div>
                </td>
                <td>
                    <div class="fw-bold">${esc(r.accdesc)}</div>
                    <div>${esc(r.resdesc)}</div>
                </td>
                <td>${esc(r.unit)}</td>
                <td class="text-end">${r.qty ? esc(r.qty) : ''}</td>
                <td class="text-end">${r.rate ? Utils.formatNumber(r.rate) : ''}</td>
                <td class="text-end">${dr !== 0 ? Utils.formatNumber(dr) : ''}</td>
                <td class="text-end">${cr !== 0 ? Utils.formatNumber(cr) : ''}</td>
            </tr>`;
        });

        $("#AccVoucher-table tbody").html(html);            // Inject rows
        $("#totDr").text(Utils.formatNumber(totDr));        // Footer totals
        $("#totCr").text(Utils.formatNumber(totCr));
    }

    // Reset the page when nothing is found
    function clearView() {
        currentVouno = "";
        $("#voucherHeader").addClass("d-none");
        $("#AccVoucher-table tbody").empty();
        $("#totDr, #totCr").text("");
    }

    // ── Events ──
    $("#searchbtn").on("click", function (e) {
        e.preventDefault();
        loadVoucher();
    });

    

    $("#vouno").on("keydown", function (e) {                // Enter key = search
        if (e.key === "Enter") { e.preventDefault(); loadVoucher(); }
    });

    // ── Export (same pattern as AccLedger) ──
    $(document).on("click", "#AccVoucherActionForm button[name='format']", function () {
        selectedExportFormat = $(this).val() || "PDF";      // Remember which button was clicked
    });

    $("#AccVoucherActionForm").on("submit", function (e) {
        e.preventDefault();                                 // We submit manually after preparing hidden fields

        if (!currentVouno) {                                // Must search first
            showFallbackAlert('warning', 'Please search a voucher first.', 'Warning');
            return;
        }

        const $form = $(this);
        const submitter = e.originalEvent?.submitter;
        const format = (submitter?.value || selectedExportFormat || "PDF").trim();

        $form.attr("action", PAGE_URL + "?handler=DownloadAccVoucher");   // Target handler

        if (format.toUpperCase() === "PREVIEW") $form.attr("target", "_blank");   // Preview opens a new tab
        else $form.removeAttr("target");                                          // Downloads stay on page

        // Remove old hidden inputs but keep the antiforgery token
        $form.find("input[type='hidden']").not("[name='__RequestVerificationToken']").remove();

        addHidden($form, "vouno", currentVouno);            // Voucher to print
        addHidden($form, "format", format);                 // PDF / Excel / Word / Preview

        this.submit();                                      // Native submit (not ajax)
    });

    function addHidden($form, name, value) {
        $("<input>", { type: "hidden", name: name, value: value ?? "" }).appendTo($form);
    }
});
