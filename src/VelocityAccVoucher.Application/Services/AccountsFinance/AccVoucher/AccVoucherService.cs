using VelocityAccVoucher.Application.Interfaces.AccountsFinance.AccVoucher;   
using VelocityLib.DTOs.AccountsFinance.AccVoucher;                           
using VelocityLib.DTOs.Common;                                                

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
        if (string.IsNullOrWhiteSpace(comcod))                  
            return ApiResponse<List<DtoAccVoucher>>.FailureResponse("Company code is required.");

        var voucherNo = vouno?.Trim();

        var lines = await _accVoucherRepository.GetAccVoucherAsync(comcod.Trim(), voucherNo, cancellationToken);

        if (lines.Count == 0 && !string.IsNullOrEmpty(voucherNo))   
            return ApiResponse<List<DtoAccVoucher>>.FailureResponse("Voucher not found for the given number.");

        var data = lines.Select(l => new DtoAccVoucher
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

    
}
