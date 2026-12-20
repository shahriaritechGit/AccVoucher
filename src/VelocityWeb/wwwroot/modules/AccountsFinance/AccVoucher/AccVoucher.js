$(document).ready(function () {

    const PAGE_URL = "/accounts-voucher-report";    
    let currentVouno = "";                          
    let selectedExportFormat = "PDF";               
    let allRows = [];
    function esc(v) {
        return String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    }

    // ── Page load: fill the dropdown (this call does NOT show any details) ──
    function loadVoucherOptions() {
        callPageHandler({                                   
            pageUrl: PAGE_URL,
            handler: "Voucher",                             
            callType: "GET",
            showLoader: true,
            successCallback: function (response) {
                const ok = response && (response.success === true || response.Success === true);
                if (!ok) {
                    showFallbackAlert('error', response?.message || response?.Message || 'Failed to load vouchers.', 'Error');
                    return;
                }

                let html = '<option value="">-- Select vouchers --</option>';
                const seen = new Set();                     
                allRows = response.data || [];
                allRows.forEach(function (r) {
                    if (seen.has(r.voucher_number)) return;
                    seen.add(r.voucher_number);

                    const text = [r.voucher_number, Utils.formatDateToDDMMMYYYY(r.voucher_date), r.voucher_type_desc, r.received_from]
                        .filter(Boolean).join(" | ");
                    html += `<option value="${esc(r.voucher_number)}">${esc(text)}</option>`;
                });
                $("#vouno").html(html);                     
            }
        });
    }

    loadVoucherOptions();                                   

    // ── Search  ──
    function searchVoucher() {
        const vouno = ($("#vouno").val() || "").trim();   
        const rows = vouno ? allRows.filter(r => r.voucher_number === vouno) : allRows;   

        if (rows.length === 0) {
            showFallbackAlert('info', 'No voucher found.', 'No Data');
            clearView();
            return;
        }

        if (vouno) {                                        
            currentVouno = vouno;                           
            renderHeader(rows[0]);                          
        } else {                                            
            currentVouno = "";
            $("#voucherHeader").addClass("d-none");
        }
        renderLines(rows);                                  
    }

    // Show the header block using values of the first line
    function renderHeader(h) {
        $("#hType").text(h.voucher_type_desc || "");
        $("#hParty").text(h.received_from || "");
        $("#hCheque").text(h.chequeno || "");
        $("#hChequeDate").text(Utils.formatDateToDDMMMYYYY(h.cheque_date));   
        $("#hRecBank").text(h.received_bank || "");
        $("#hDepBank").text(h.deposit_bank_cash || "");
        $("#hVouNo").text(h.voucher_number || "");
        $("#hVouDate").text(Utils.formatDateToDDMMMYYYY(h.voucher_date));
        $("#hProject").text(h.project_name || "");
        $("#hRef").text(h.ref_no || "");
        $("#hNarr").text(h.narration || "");
        $("#voucherHeader").removeClass("d-none");          
    }

    // Build the lines table and the totals row
    function renderLines(rows) {
        const multi = new Set(rows.map(r => r.voucher_number)).size > 1;   
        let html = "";                                      
        let totDr = 0, totCr = 0;                           
        let lastNo = null;                                  
        let n = 0;                                          

        rows.forEach(function (r) {
            if (multi && r.voucher_number !== lastNo) {     
                lastNo = r.voucher_number;
                n = 0;                                      
                const title = [r.voucher_number, Utils.formatDateToDDMMMYYYY(r.voucher_date), r.voucher_type_desc, r.received_from]
                    .filter(Boolean).join(" | ");
                html += `<tr class="table-light fw-bold"><td colspan="8">${esc(title)}</td></tr>`;
            }
            n++;

            const dr = parseFloat(r.dramt) || 0;            
            const cr = parseFloat(r.cramt) || 0;
            totDr += dr;
            totCr += cr;

            html += `
            <tr>
                <td>${n}</td>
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

        $("#AccVoucher-table tbody").html(html);            
        $("#totDr").text(Utils.formatNumber(totDr));        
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
    // The ONLY thing that loads details is this button. Typing in the dropdown or choosing an option does nothing.
    $("#searchbtn").on("click", function (e) {
        e.preventDefault();
        searchVoucher();
    });

    // ── Export (same pattern as AccLedger) ──
    $(document).on("click", "#AccVoucherActionForm button[name='format']", function () {
        selectedExportFormat = $(this).val() || "PDF";      // Remember which button was clicked
    });

    $("#AccVoucherActionForm").on("submit", function (e) {
        e.preventDefault();                                 // We submit manually after preparing hidden fields

        if (!currentVouno) {                                // A report is printed for ONE voucher
            showFallbackAlert('warning', 'Please choose a voucher and click Search first.', 'Warning');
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