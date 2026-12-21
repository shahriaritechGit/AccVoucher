using System;                                                   // Needed for DateTime

namespace VelocityLib.DTOs.AccountsFinance.AccVoucher           // Same namespace style as DtoAccLedger
{
    // One object = ONE voucher line. Header fields repeat on every line of the same voucher,
    // so the RDLC can use a single flat dataset ("DataSet1") exactly like RptAccLedger does.
    public class DtoAccVoucher
    {
        // ── Header fields (same value on every row of one voucher) ──
        public string comcod { get; set; } = string.Empty;            // Company code
        public int vouid { get; set; }                                // Voucher internal id
        public string voucher_number { get; set; } = string.Empty;    // e.g. BC202612000001
        public DateTime voucher_date { get; set; }                    // Voucher date
        public string voucher_type_desc { get; set; } = string.Empty; // Report title, e.g. "Bank Deposit"
        public string received_from { get; set; } = string.Empty;     // "Received From" party
        public string chequeno { get; set; } = string.Empty;          // Cheque number
        public DateTime? cheque_date { get; set; }                    // Cheque date (nullable: may be empty)
        public string received_bank { get; set; } = string.Empty;     // Received bank
        public string deposit_bank_cash { get; set; } = string.Empty; // Deposit bank / cash account
        public string project_name { get; set; } = string.Empty;      // Project name
        public string ref_no { get; set; } = string.Empty;            // Reference number
        public string narration { get; set; } = string.Empty;         // Voucher narration
        public string createdby { get; set; } = string.Empty;         // "Prepared By" user

        // ── Line fields (different on every row) ──
        public int line_no { get; set; }                              // Line order inside the voucher
        public string acccode { get; set; } = string.Empty;           // Account code (bold line)
        public string accdesc { get; set; } = string.Empty;           // Account description (bold line)
        public string rescode { get; set; } = string.Empty;           // Resource code (small line below)
        public string resdesc { get; set; } = string.Empty;           // Resource description (small line below)
        public string unit { get; set; } = string.Empty;              // Unit, e.g. SFT
        public decimal qty { get; set; }                              // Quantity
        public decimal rate { get; set; }                             // Rate
        public decimal dramt { get; set; }                            // Debit amount
        public decimal cramt { get; set; }                            // Credit amount
    }
    public class DtoAccVoucherList
    {
        public string voucher_number { get; set; } = string.Empty;      // Value of the dropdown option
        public DateTime voucher_date { get; set; }                      // Shown in the option text
        public string voucher_type_desc { get; set; } = string.Empty;   // e.g. Bank Deposit
        public string received_from { get; set; } = string.Empty;       // Party name
    }

}
