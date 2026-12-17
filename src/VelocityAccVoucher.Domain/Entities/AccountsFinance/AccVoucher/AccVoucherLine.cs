namespace VelocityAccVoucher.Domain.Entities.AccountsFinance.AccVoucher;

// One printed line of a voucher. Voucher header values repeat on every line 
// Property names = SP column names without underscores, so Dapper maps them automatically 
public sealed class AccVoucherLine
{
    public string Comcod { get; set; } = string.Empty;          // Company code
    public int VouId { get; set; }                              // Voucher id
    public string VoucherNumber { get; set; } = string.Empty;   // e.g. BC202612000001
    public DateTime VoucherDate { get; set; }
    public string VoucherTypeDesc { get; set; } = string.Empty; // Report title, e.g. "Bank Deposit"
    public string ReceivedFrom { get; set; } = string.Empty;
    public string ChequeNo { get; set; } = string.Empty;
    public DateTime? ChequeDate { get; set; }                   
    public string ReceivedBank { get; set; } = string.Empty;
    public string DepositBankCash { get; set; } = string.Empty;
    public string ProjectName { get; set; } = string.Empty;
    public string RefNo { get; set; } = string.Empty;
    public string Narration { get; set; } = string.Empty;
    public string CreatedBy { get; set; } = string.Empty;       // "Prepared By"
    public int LineNo { get; set; }                             // Print order
    public string AccCode { get; set; } = string.Empty;
    public string AccDesc { get; set; } = string.Empty;
    public string ResCode { get; set; } = string.Empty;
    public string ResDesc { get; set; } = string.Empty;
    public string Unit { get; set; } = string.Empty;
    public decimal Qty { get; set; }
    public decimal Rate { get; set; }
    public decimal DrAmt { get; set; }                          // Debit amount
    public decimal CrAmt { get; set; }                          // Credit amount
}
