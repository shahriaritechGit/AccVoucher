using VelocityAccVoucher.Application.Interfaces.AccountsFinance.AccVoucher;   // IAccVoucherRepository
using VelocityLib.DTOs.AccountsFinance.AccVoucher;                            // DtoAccVoucher
using VelocityLib.DTOs.Common;                                                // ApiResponse<T>

namespace VelocityAccVoucher.Application.Services.AccountsFinance.AccVoucher;

public sealed class AccVoucherService
{
    private readonly IAccVoucherRepository _accVoucherRepository;   

    public AccVoucherService(IAccVoucherRepository accVoucherRepository)
    {
        _accVoucherRepository = accVoucherRepository;           
    }

    public async Task<ApiResponse<List<DtoAccVoucher>>> GetAccVoucherInfoAsync(string? comcod, string? vouno, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(comcod))                  // Validation messages travel to the UI inside the response
            return ApiResponse<List<DtoAccVoucher>>.FailureResponse("Company code is required.");
        if (string.IsNullOrWhiteSpace(vouno))
            return ApiResponse<List<DtoAccVoucher>>.FailureResponse("Voucher number is required.");

        var lines = await _accVoucherRepository.GetAccVoucherAsync(comcod.Trim(), vouno.Trim(), cancellationToken);

        if (lines.Count == 0)                                   // Nothing came back from the database
            return ApiResponse<List<DtoAccVoucher>>.FailureResponse("Voucher not found for the given number.");

        // Entity -> DTO (snake_case names are the contract with the Web page and the RDLC report)
        var data = lines.OrderBy(l => l.LineNo).Select(l => new DtoAccVoucher
        {
            comcod = l.Comcod,
            vouid = l.VouId,
            voucher_number = l.VoucherNumber,
            voucher_date = l.VoucherDate,
            voucher_type_desc = l.VoucherTypeDesc,
            received_from = l.ReceivedFrom,
            chequeno = l.ChequeNo,
            cheque_date = l.ChequeDate,
            received_bank = l.ReceivedBank,
            deposit_bank_cash = l.DepositBankCash,
            project_name = l.ProjectName,
            ref_no = l.RefNo,
            narration = l.Narration,
            createdby = l.CreatedBy,
            line_no = l.LineNo,
            acccode = l.AccCode,
            accdesc = l.AccDesc,
            rescode = l.ResCode,
            resdesc = l.ResDesc,
            unit = l.Unit,
            qty = l.Qty,
            rate = l.Rate,
            dramt = l.DrAmt,
            cramt = l.CrAmt
        }).ToList();

        return ApiResponse<List<DtoAccVoucher>>.SuccessResponse(data);
    }

    // Vouchers for the dropdown
    public async Task<ApiResponse<List<DtoAccVoucherList>>> GetAccVoucherListAsync(string? comcod, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(comcod))                  
            return ApiResponse<List<DtoAccVoucherList>>.FailureResponse("Company code is required.");

        var list = await _accVoucherRepository.GetAccVoucherListAsync(comcod.Trim(), cancellationToken);   

        return ApiResponse<List<DtoAccVoucherList>>.SuccessResponse(list);   
    }
}
